import React from 'react';
import renderer, { act } from 'react-test-renderer';
import Header from '../Header';
import FallbackImage from '../FallbackImage';
import { useProfileLoginSheetStore } from '../../../store/useProfileLoginSheetStore';
import { Modal, StyleSheet } from 'react-native';
import { normalize } from '../../../utils/normalize';

const mockLogout = jest.fn();
const mockDisconnect = jest.fn();
let mockUser: { userId: string; profileImageUrl?: string } | null = { userId: 'u1' };

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: jest.fn(),
    popTo: jest.fn(),
  }),
}));

jest.mock('../../../store/useAuthStore', () => ({
  useAuthStore: (selector: any) =>
    selector({
      logout: mockLogout,
      user: mockUser,
    }),
}));


let mockUnread = 0;
jest.mock('../../../features/social', () => ({
  useUnreadMessageCount: () => ({ data: mockUnread }),
}));

jest.mock('../../../contexts/WebSocketContext', () => ({
  useWebSocket: () => ({ disconnect: mockDisconnect }),
}));

jest.mock('../../../utils/gravatarUrl', () => () => 'mock-avatar-url');

jest.mock('@fortawesome/react-native-fontawesome', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    FontAwesomeIcon: () => React.createElement(View),
  };
});

jest.mock('lucide-react-native', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    User: () => React.createElement(View),
    Users: () => React.createElement(View),
    LogOut: () => React.createElement(View),
  };
});

describe('Header Component', () => {
  beforeEach(() => {
    mockUnread = 0;
    mockUser = { userId: 'u1' };
    useProfileLoginSheetStore.getState().close();
  });

  it('비회원이면 알림·아바타 대신 로그인 버튼을 보이고 누르면 시트를 연다', async () => {
    mockUser = null;
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <Header onNotificationPress={jest.fn()} onNavigateProfile={jest.fn()} />,
      );
    });
    expect(tree.root.findAllByProps({ accessibilityLabel: '알림' })).toHaveLength(
      0,
    );
    expect(useProfileLoginSheetStore.getState().visible).toBe(false);
    act(() =>
      tree.root.findByProps({ accessibilityLabel: '로그인' }).props.onPress(),
    );
    expect(useProfileLoginSheetStore.getState().visible).toBe(true);
    act(() => tree.unmount());
  });

  it.each([
    ['https://img.test/me.jpg', 'https://img.test/me.jpg'],
    ['', 'mock-avatar-url'],
  ])('올린 사진이 %p이면 위쪽 그림으로 %s를 쓴다', async (saved, shown) => {
    mockUser = { userId: 'u1', profileImageUrl: saved };
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <Header
          email="a@b.c"
          onNotificationPress={jest.fn()}
          onNavigateProfile={jest.fn()}
        />,
      );
    });
    expect(tree.root.findByType(FallbackImage).props.uri).toBe(shown);
    act(() => tree.unmount());
  });

  it.each(['마이페이지', '로그아웃', '프로필 메뉴 닫기'])(
    '%s 선택 시 메뉴를 닫고 해당 동작만 실행한다',
    async label => {
      jest.useFakeTimers();
      jest.clearAllMocks();
      const onNavigateProfile = jest.fn();
      let tree: renderer.ReactTestRenderer;
      await act(async () => {
        tree = renderer.create(
          <Header
            nickname="홍길동"
            email="test@test.com"
            onNotificationPress={jest.fn()}
            onNavigateProfile={onNavigateProfile}
          />,
        );
      });
      try {
        tree!.root
          .findAll(node => jest.isMockFunction(node.instance?.measureInWindow))
          .forEach(node => {
            node.instance.measureInWindow = jest.fn(
              (callback: (...values: number[]) => void) =>
                callback(300, 40, 28, 28),
            );
          });
        act(() =>
          tree!.root
            .findByProps({ accessibilityLabel: '홍길동님 메뉴 열기' })
            .props.onPress(),
        );
        expect(tree!.root.findByType(Modal).props.visible).toBe(true);
        tree!.root
          .findAll(
            node =>
              node.props.testID === 'profile-menu-overlay' &&
              jest.isMockFunction(node.instance?.measureInWindow),
          )
          .forEach(node => {
            node.instance.measureInWindow = jest.fn(
              (callback: (...values: number[]) => void) =>
                callback(0, 24, 360, 720),
            );
          });
        act(() => tree!.root.findByType(Modal).props.onShow());
        const menuStyle = StyleSheet.flatten(
          tree!.root.findByProps({ testID: 'profile-menu' }).props.style,
        );
        expect(menuStyle.top).toBe(40 - 24 + 28 + normalize(4));
        expect(menuStyle.right).toBe(Math.max(normalize(16), 32));
        expect(
          tree!.root.findAllByProps({ children: 'test@test.com' }).length,
        ).toBeGreaterThan(0);
        act(() =>
          tree!.root.findByProps({ accessibilityLabel: label }).props.onPress(),
        );
        expect(tree!.root.findByType(Modal).props.visible).toBe(false);
        act(() => jest.runAllTimers());
        expect(onNavigateProfile).toHaveBeenCalledTimes(
          label === '마이페이지' ? 1 : 0,
        );
        expect(mockLogout).toHaveBeenCalledTimes(label === '로그아웃' ? 1 : 0);
        expect(mockDisconnect).toHaveBeenCalledTimes(
          label === '로그아웃' ? 1 : 0,
        );
      } finally {
        act(() => tree!.unmount());
        jest.useRealTimers();
      }
    },
  );

  it('renders correctly with nickname', async () => {
    let component: any;
    await act(async () => {
      component = renderer.create(
        <Header
          nickname="홍길동"
          email="test@test.com"
          onNotificationPress={jest.fn()}
          onNavigateProfile={jest.fn()}
        />,
      );
    });
    expect(component.toJSON()).toBeDefined();
  });
  it('쪽지 아이콘은 안 읽은 쪽지가 있으면 개수를, 없으면 배지 없이 보인다', async () => {
    mockUnread = 3;
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <Header onNotificationPress={jest.fn()} onNavigateProfile={jest.fn()} />,
      );
    });
    expect(
      tree.root.findAllByProps({
        accessibilityLabel: '친구·쪽지, 안 읽은 쪽지 3개',
      }).length,
    ).toBeGreaterThan(0);

    mockUnread = 0;
    await act(async () => {
      tree.update(
        <Header onNotificationPress={jest.fn()} onNavigateProfile={jest.fn()} />,
      );
    });
    expect(
      tree.root.findAllByProps({ accessibilityLabel: '친구·쪽지' }).length,
    ).toBeGreaterThan(0);
    act(() => tree.unmount());
  });

  it('비회원이면 쪽지 아이콘을 보이지 않는다', async () => {
    mockUser = null;
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <Header onNotificationPress={jest.fn()} onNavigateProfile={jest.fn()} />,
      );
    });
    expect(
      tree.root.findAllByProps({ accessibilityLabel: '친구·쪽지' }),
    ).toHaveLength(0);
    act(() => tree.unmount());
  });
});
