import React from 'react';
import renderer, { act } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  FIRST_LAUNCH_SPLASH_MS,
  RELAUNCH_SPLASH_MS,
  getSplashMinDurationMs,
  readIsFirstLaunch,
  useSplashGate,
} from '../useSplashGate';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(() => Promise.resolve()),
}));

const mockedStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;

describe('시작 화면 표시 시간', () => {
  beforeEach(() => jest.clearAllMocks());

  it('첫 실행은 1800ms, 이후는 900ms', () => {
    expect(FIRST_LAUNCH_SPLASH_MS).toBe(1800);
    expect(getSplashMinDurationMs(true)).toBe(1800);
    expect(RELAUNCH_SPLASH_MS).toBe(900);
    expect(getSplashMinDurationMs(false)).toBe(900);
  });

  it('기록이 없으면 첫 실행이고 기록을 남긴다', async () => {
    mockedStorage.getItem.mockResolvedValueOnce(null);
    await expect(readIsFirstLaunch()).resolves.toBe(true);
    expect(mockedStorage.setItem).toHaveBeenCalledWith('hasLaunchedBefore', '1');
  });

  it('기록이 있으면 첫 실행이 아니다', async () => {
    mockedStorage.getItem.mockResolvedValueOnce('1');
    await expect(readIsFirstLaunch()).resolves.toBe(false);
    expect(mockedStorage.setItem).not.toHaveBeenCalled();
  });

  it('저장소를 못 읽으면 기다리지 않는다', async () => {
    mockedStorage.getItem.mockRejectedValueOnce(new Error('io'));
    await expect(readIsFirstLaunch()).resolves.toBe(false);
  });

  it('기록을 남기지 못해도 첫 실행으로 본다', async () => {
    mockedStorage.getItem.mockResolvedValueOnce(null);
    mockedStorage.setItem.mockRejectedValueOnce(new Error('io'));
    await expect(readIsFirstLaunch()).resolves.toBe(true);
  });
});

describe('useSplashGate', () => {
  let latest: { visible: boolean };
  const Probe = ({ initializing }: { initializing: boolean }) => {
    latest = useSplashGate(initializing);
    return null;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });
  afterEach(() => jest.useRealTimers());

  it('첫 실행이면 로그인 정보 읽기가 끝나도 1800ms까지 보인다', async () => {
    mockedStorage.getItem.mockResolvedValue(null);
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<Probe initializing />);
    });
    await act(async () => {
      tree.update(<Probe initializing={false} />);
    });
    expect(latest.visible).toBe(true);
    await act(async () => {
      jest.advanceTimersByTime(1799);
    });
    expect(latest.visible).toBe(true);
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(latest.visible).toBe(false);
  });

  it('이후 실행도 로그인 정보 읽기가 끝나도 900ms까지 보인다', async () => {
    mockedStorage.getItem.mockResolvedValue('1');
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<Probe initializing />);
    });
    await act(async () => {
      tree.update(<Probe initializing={false} />);
    });
    await act(async () => {
      jest.advanceTimersByTime(899);
    });
    expect(latest.visible).toBe(true);
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(latest.visible).toBe(false);
  });
});
