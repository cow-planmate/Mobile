import React from 'react';
import { AppState } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { onlineManager } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { ConnectionNotice, useConnectionNotice } from '../useConnectionNotice';

jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: { show: jest.fn() },
}));

let notice: ConnectionNotice = null;
let changeAppState: (state: string) => void;
let tree: renderer.ReactTestRenderer;
function Probe({
  connected,
  enabled = true,
}: {
  connected: boolean;
  enabled?: boolean;
}) {
  notice = useConnectionNotice(connected, enabled);
  return null;
}
const render = (connected: boolean, enabled = true) =>
  act(() => {
    const probe = <Probe connected={connected} enabled={enabled} />;
    if (tree) tree.update(probe);
    else tree = renderer.create(probe);
  });
const wait = (ms: number) =>
  act(() => {
    jest.advanceTimersByTime(ms);
  });

beforeEach(() => {
  jest.useFakeTimers();
  (Toast.show as jest.Mock).mockClear();
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((
    _type: string,
    listener: any,
  ) => {
    changeAppState = listener;
    return { remove: jest.fn() };
  }) as any);
  tree = undefined as any;
});
afterEach(() => {
  act(() => tree.unmount());
  act(() => onlineManager.setOnline(true));
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('useConnectionNotice', () => {
  it('끊긴 채 이어지면 알리고, 다시 이어지면 토스트를 띄운다', () => {
    render(true);
    wait(3100);
    render(false);
    wait(2900);
    expect(notice).toBeNull();
    wait(200);
    expect(notice).toBe('lost');

    render(true);
    expect(notice).toBeNull();
    expect(Toast.show).toHaveBeenCalledWith(
      expect.objectContaining({ text1: '다시 연결됐어요' }),
    );
  });

  it('처음 연결이 오래 걸린 것은 다시 연결됐다고 알리지 않는다', () => {
    // 보기 화면에서 넘어올 때는 그 화면의 연결이 잠깐 남아 있다.
    render(true);
    wait(500);
    render(false);
    wait(3100);
    expect(notice).toBe('connecting');
    render(true);
    expect(notice).toBeNull();
    expect(Toast.show).not.toHaveBeenCalled();

    wait(3100);
    render(false);
    wait(3100);
    render(true);
    expect(Toast.show).toHaveBeenCalledTimes(1);
  });

  it('다른 화면에 가려진 동안과 돌아와 새로 이을 때는 알리지 않는다', () => {
    render(true);
    wait(3100);
    render(false, false);
    wait(3100);
    render(true, false);
    render(false);
    wait(3100);
    render(true);
    expect(Toast.show).not.toHaveBeenCalled();
  });

  it('잠깐 끊겼거나 앱을 내려 둔 동안은 알리지 않는다', () => {
    render(false);
    wait(1000);
    render(true);
    act(() => changeAppState('background'));
    render(false);
    wait(10000);
    act(() => changeAppState('active'));
    render(true);

    expect(notice).toBeNull();
    expect(Toast.show).not.toHaveBeenCalled();
  });

  it('처음부터 인터넷이 없으면 연결 중이 아니라 끊겼다고 알린다', () => {
    act(() => onlineManager.setOnline(false));
    render(false);
    wait(3100);
    expect(notice).toBe('lost');
  });

  it('실시간 연결이 아직 끊긴 줄 모를 때도 인터넷이 없으면 알린다', () => {
    render(true);
    act(() => onlineManager.setOnline(false));
    wait(3100);
    expect(notice).toBe('lost');
  });
});
