import { Linking, PermissionsAndroid, Platform } from 'react-native';
import {
  resetNotificationPermission,
  turnOnNotifications,
} from '../useNotificationPermission';

const mockHasPermission = jest.fn();
jest.mock('@react-native-firebase/messaging', () => ({
  __esModule: true,
  default: () => ({ hasPermission: mockHasPermission }),
}));

const originalOS = Platform.OS;
const originalVersion = Platform.Version;
let request: jest.SpyInstance;
let openSettings: jest.SpyInstance;
let now: number;

beforeEach(() => {
  jest.clearAllMocks();
  resetNotificationPermission();
  Object.defineProperty(Platform, 'OS', {
    value: 'android',
    configurable: true,
  });
  Object.defineProperty(Platform, 'Version', { value: 34, configurable: true });
  mockHasPermission.mockResolvedValue(0);
  now = 1000;
  jest.spyOn(Date, 'now').mockImplementation(() => now);
  request = jest.spyOn(PermissionsAndroid, 'request');
  openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
});
afterEach(() => jest.restoreAllMocks());
afterAll(() => {
  Object.defineProperty(Platform, 'OS', {
    value: originalOS,
    configurable: true,
  });
  Object.defineProperty(Platform, 'Version', {
    value: originalVersion,
    configurable: true,
  });
});

const answerAfter = (ms: number, result: string) =>
  request.mockImplementation(async () => {
    now += ms;
    return result;
  });

describe('turnOnNotifications', () => {
  it('허용 창이 뜨지 않고 거부로 돌아오면 휴대폰 설정을 연다', async () => {
    answerAfter(50, 'never_ask_again');
    await expect(turnOnNotifications()).resolves.toBe('settings');
    expect(openSettings).toHaveBeenCalledTimes(1);
  });

  it('창에서 방금 거부했으면 설정을 열지 않고, 다음에 누를 때 연다', async () => {
    answerAfter(3000, 'never_ask_again');
    await expect(turnOnNotifications()).resolves.toBe('off');
    expect(openSettings).not.toHaveBeenCalled();

    await expect(turnOnNotifications()).resolves.toBe('settings');
    expect(request).toHaveBeenCalledTimes(1);
    expect(openSettings).toHaveBeenCalledTimes(1);
  });
});
