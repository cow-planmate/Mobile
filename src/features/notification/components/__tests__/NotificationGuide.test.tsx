import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Linking, PermissionsAndroid, Platform, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Toast from 'react-native-toast-message';
import NotificationGuide from '../NotificationGuide';
import { FCM_PERMISSION_NOTICE_KEY } from '../../../../constants/storageKeys';
import { resetNotificationPermission } from '../../../../hooks/useNotificationPermission';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (effect: () => void) =>
    require('react').useEffect(effect, [effect]),
}));
jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: { show: jest.fn() },
}));
const mockHasPermission = jest.fn();
jest.mock('@react-native-firebase/messaging', () => ({
  __esModule: true,
  default: () => ({ hasPermission: mockHasPermission }),
}));
const mockLoadGuestDraft = jest.fn();
jest.mock('../../../itinerary', () => ({
  loadGuestDraft: () => mockLoadGuestDraft(),
  countDraftPlaces: (draft: { places: number }) => draft.places,
}));
jest.mock('../../../../components/modals/PopupModal', () => {
  const { View } = require('react-native');
  return ({ visible, leading, children, footer }: any) =>
    visible ? (
      <View>
        {leading}
        {children}
        {footer}
      </View>
    ) : null;
});

const TITLE = '일정 소식을 알림으로 받을까요?';
const originalOS = Platform.OS;
const originalVersion = Platform.Version;
const setPlatform = (OS: string, Version: unknown) => {
  Object.defineProperty(Platform, 'OS', { value: OS, configurable: true });
  Object.defineProperty(Platform, 'Version', {
    value: Version,
    configurable: true,
  });
};

let tree: renderer.ReactTestRenderer;
let request: jest.SpyInstance;
let openSettings: jest.SpyInstance;

const wait = (ms: number) =>
  act(async () => {
    await new Promise<void>(resolve => setTimeout(resolve, ms));
  });
const render = async (enabled = true) => {
  await act(async () => {
    tree = renderer.create(<NotificationGuide enabled={enabled} />);
  });
  await wait(20);
};
const isOpen = () =>
  tree.root.findAllByType(Text).some(node => node.props.children === TITLE);
const press = async (label: string) => {
  const button = tree.root.findAll(
    node =>
      node.props.accessibilityRole === 'button' &&
      !!node.props.onPress &&
      node.findAllByType(Text).some(text => text.props.children === label),
  )[0];
  await act(async () => {
    button.props.onPress();
  });
  await wait(260);
};

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  resetNotificationPermission();
  setPlatform('android', 34);
  mockHasPermission.mockResolvedValue(0);
  mockLoadGuestDraft.mockResolvedValue(null);
  request = jest
    .spyOn(PermissionsAndroid, 'request')
    .mockResolvedValue('denied');
  openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
});
afterEach(() => {
  act(() => tree.unmount());
  jest.restoreAllMocks();
});
afterAll(() => setPlatform(originalOS, originalVersion));

describe('NotificationGuide', () => {
  it('알림이 꺼져 있으면 휴대폰 허용 창보다 먼저 한 번만 안내한다', async () => {
    await render();
    expect(isOpen()).toBe(true);
    expect(request).not.toHaveBeenCalled();
    expect(await AsyncStorage.getItem(FCM_PERMISSION_NOTICE_KEY)).toBe('1');

    act(() => tree.unmount());
    await render();
    expect(isOpen()).toBe(false);
  });

  it('이미 켜져 있거나 로그인 전이거나 확인하지 못했으면 띄우지 않는다', async () => {
    await render(false);
    expect(isOpen()).toBe(false);
    act(() => tree.unmount());

    resetNotificationPermission();
    mockHasPermission.mockResolvedValue(1);
    await render();
    expect(isOpen()).toBe(false);
    act(() => tree.unmount());

    resetNotificationPermission();
    mockHasPermission.mockRejectedValue(new Error('no module'));
    await render();
    expect(isOpen()).toBe(false);
  });

  it('작성하던 일정을 묻는 창이 뜰 때는 다음으로 미룬다', async () => {
    mockLoadGuestDraft.mockResolvedValue({ places: 2 });
    await render();
    expect(isOpen()).toBe(false);
    expect(await AsyncStorage.getItem(FCM_PERMISSION_NOTICE_KEY)).toBeNull();
  });

  it('나중에를 누르면 묻지 않고 닫기만 한다', async () => {
    await render();
    await press('나중에');
    expect(isOpen()).toBe(false);
    expect(request).not.toHaveBeenCalled();
    expect(Toast.show).not.toHaveBeenCalled();
  });

  it('허용하면 조용히 닫고, 거부하면 다시 켤 곳을 알린다', async () => {
    await render();
    request.mockImplementation(async () => {
      mockHasPermission.mockResolvedValue(1);
      return 'granted';
    });
    await press('알림 받기');
    expect(isOpen()).toBe(false);
    expect(Toast.show).not.toHaveBeenCalled();
    act(() => tree.unmount());

    await AsyncStorage.clear();
    resetNotificationPermission();
    mockHasPermission.mockResolvedValue(0);
    request.mockResolvedValue('denied');
    await render();
    await press('알림 받기');
    expect(Toast.show).toHaveBeenCalledWith(
      expect.objectContaining({
        text1: '알림이 꺼져 있어요',
        text2: '알림 화면에서 다시 켤 수 있어요',
      }),
    );
    expect(openSettings).not.toHaveBeenCalled();
  });

  it('허용 창이 없는 안드로이드 12 이하는 휴대폰 설정을 연다', async () => {
    setPlatform('android', 31);
    await render();
    await press('알림 받기');
    expect(request).not.toHaveBeenCalled();
    expect(openSettings).toHaveBeenCalledTimes(1);
    expect(Toast.show).not.toHaveBeenCalled();
  });
});
