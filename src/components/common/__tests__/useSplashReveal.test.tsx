import React from 'react';
import { AccessibilityInfo, Animated } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { REVEAL_MS, useSplashReveal } from '../useSplashReveal';

let latest: { progress: Animated.Value; splashMounted: boolean };
const Probe = ({ visible }: { visible: boolean }) => {
  latest = useSplashReveal(visible);
  return null;
};
const valueOf = () => (latest.progress as unknown as { __getValue: () => number }).__getValue();

const mount = async (visible: boolean) => {
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(<Probe visible={visible} />);
  });
  return tree;
};
const setVisible = (tree: renderer.ReactTestRenderer, visible: boolean) =>
  act(async () => {
    tree.update(<Probe visible={visible} />);
  });

describe('useSplashReveal', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('보이는 동안은 진행값 0이고 시작 화면을 그린다', async () => {
    await mount(true);
    expect(valueOf()).toBe(0);
    expect(latest.splashMounted).toBe(true);
  });

  it('움직임 줄이기가 켜져 있으면 모션 없이 바로 끝난다', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const tree = await mount(true);
    await setVisible(tree, false);
    expect(valueOf()).toBe(1);
    expect(latest.splashMounted).toBe(false);
  });

  it('걷힘은 REVEAL_MS 동안 네이티브로 돌고, 끝나야 시작 화면이 사라진다', async () => {
    let done: ((r: { finished: boolean }) => void) | undefined;
    const timing = jest.spyOn(Animated, 'timing').mockImplementation(
      () =>
        ({
          start: (cb: (r: { finished: boolean }) => void) => {
            done = cb;
          },
          stop: jest.fn(),
        }) as unknown as Animated.CompositeAnimation,
    );
    const tree = await mount(true);
    await setVisible(tree, false);
    expect(timing).toHaveBeenCalledWith(
      latest.progress,
      expect.objectContaining({ toValue: 1, duration: REVEAL_MS, useNativeDriver: true }),
    );
    expect(latest.splashMounted).toBe(true);
    await act(async () => {
      done!({ finished: true });
    });
    expect(latest.splashMounted).toBe(false);
  });

  it('다시 보이게 되면 진행값을 0으로 되돌린다', async () => {
    const tree = await mount(true);
    await setVisible(tree, false);
    await act(async () => {
      jest.advanceTimersByTime(REVEAL_MS + 100);
    });
    await setVisible(tree, true);
    expect(valueOf()).toBe(0);
    expect(latest.splashMounted).toBe(true);
  });
});
