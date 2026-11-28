import React from 'react';
import { AccessibilityInfo } from 'react-native';
import * as Reanimated from 'react-native-reanimated';
import renderer, { act } from 'react-test-renderer';
import { MAIN_EASING, REVEAL_EASING, REVEAL_MS, useSplashReveal } from '../useSplashReveal';

let latest: {
  progress: Reanimated.SharedValue<number>;
  mainProgress: Reanimated.SharedValue<number>;
  splashMounted: boolean;
};
const Probe = ({ visible }: { visible: boolean }) => {
  latest = useSplashReveal(visible);
  return null;
};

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
    expect(latest.progress.value).toBe(0);
    expect(latest.mainProgress.value).toBe(0);
    expect(latest.splashMounted).toBe(true);
  });

  it('움직임 줄이기가 켜져 있으면 모션 없이 바로 끝난다', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const withTiming = jest.spyOn(Reanimated, 'withTiming');
    const tree = await mount(true);
    await setVisible(tree, false);
    expect(withTiming).not.toHaveBeenCalled();
    expect(latest.splashMounted).toBe(false);
  });

  it('걷힘은 REVEAL_MS 동안 커튼과 메인 각각 Reanimated로 돌고, 끝나야 시작 화면이 사라진다', async () => {
    let done: ((finished?: boolean) => void) | undefined;
    const withTiming = jest.spyOn(Reanimated, 'withTiming').mockImplementation(
      ((toValue: number, _config: unknown, cb?: (finished?: boolean) => void) => {
        if (cb) done = cb;
        return toValue;
      }) as typeof Reanimated.withTiming,
    );
    const tree = await mount(true);
    await setVisible(tree, false);
    expect(withTiming).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ duration: REVEAL_MS, easing: REVEAL_EASING }),
      expect.any(Function),
    );
    expect(withTiming).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ duration: REVEAL_MS, easing: MAIN_EASING }),
    );
    expect(latest.splashMounted).toBe(true);
    await act(async () => {
      done!(true);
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
    expect(latest.progress.value).toBe(0);
    expect(latest.mainProgress.value).toBe(0);
    expect(latest.splashMounted).toBe(true);
  });
});
