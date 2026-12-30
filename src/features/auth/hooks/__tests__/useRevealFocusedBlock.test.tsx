import React from 'react';
import { Keyboard } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { useRevealFocusedBlock } from '../useRevealFocusedBlock';

type Measure = (x: number, y: number, width: number, height: number) => void;

const box = (y: number, height: number) => ({
  measureInWindow: (callback: Measure) => callback(0, y, 300, height),
});

describe('useRevealFocusedBlock', () => {
  let listeners: Record<string, () => void>;
  let tree: renderer.ReactTestRenderer;
  let api: ReturnType<typeof useRevealFocusedBlock>;

  const Probe = ({ focused }: { focused: string | null }) => {
    api = useRevealFocusedBlock(focused);
    return null;
  };

  /** 화면에 보이는 자리는 위 100부터 높이 200, 즉 300까지다. */
  const setUp = (blockTop: number, scrolled = 0, blockHeight = 100) => {
    const scrollTo = jest.fn();
    act(() => {
      tree = renderer.create(<Probe focused="confirm" />);
    });
    (api.scrollProps.ref as { current: unknown }).current = {
      ...box(100, 200),
      scrollTo,
    };
    api.blockProps('confirm').ref(box(blockTop, blockHeight) as never);
    api.scrollProps.onScroll({
      nativeEvent: { contentOffset: { x: 0, y: scrolled } },
    } as never);
    return scrollTo;
  };

  beforeEach(() => {
    jest.useFakeTimers();
    listeners = {};
    jest.spyOn(Keyboard, 'addListener').mockImplementation(((
      name: string,
      handler: () => void,
    ) => {
      listeners[name] = handler;
      return { remove: jest.fn() };
    }) as never);
  });

  afterEach(() => {
    act(() => tree.unmount());
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  const openKeyboard = () => {
    act(() => listeners.keyboardDidShow());
    act(() => {
      jest.runAllTimers();
    });
  };

  it('칸 아래 안내가 가리면 가린 만큼만 더 민다', () => {
    const scrollTo = setUp(230, 40);
    openKeyboard();
    expect(scrollTo).toHaveBeenCalledWith({ y: 70, animated: true });
  });

  it('안내까지 보이면 밀지 않는다', () => {
    const scrollTo = setUp(150);
    openKeyboard();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('자리가 모자라면 입력칸이 밀려나지 않을 만큼만 민다', () => {
    const scrollTo = setUp(120, 0, 400);
    openKeyboard();
    expect(scrollTo.mock.calls[0][0].y).toBeLessThan(60);
  });

  it('키보드가 닫혀 있으면 밀지 않는다', () => {
    const scrollTo = setUp(230);
    act(() => {
      jest.runAllTimers();
    });
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
