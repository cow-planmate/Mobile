import React from 'react';
import { AccessibilityInfo, Animated, StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import BrandSplash from '../BrandSplash';

jest.mock('../Logo', () => 'Logo');

const mount = async (mounted: boolean, progress = new Animated.Value(0)) => {
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(<BrandSplash progress={progress} mounted={mounted} />);
  });
  return tree;
};

describe('BrandSplash', () => {
  beforeEach(() => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  });
  afterEach(() => jest.restoreAllMocks());

  it('mounted가 false면 아무것도 그리지 않는다', async () => {
    const tree = await mount(false);
    expect(tree.toJSON()).toBeNull();
  });

  it('로고 접근성 라벨과 문구를 보여 준다', async () => {
    const tree = await mount(true);
    expect(tree.root.findAllByProps({ accessibilityLabel: 'planMate' }).length).toBeGreaterThan(0);
    const texts = tree.root.findAll(n => (n.type as unknown) === 'Text').map(n => n.props.children);
    expect(texts).toContain('함께 계획하고 떠나는 여행');
  });

  it('진행값에 따라 위로 걷히고 터치는 가로채지 않는다', async () => {
    const progress = new Animated.Value(0);
    const tree = await mount(true, progress);
    const container = tree.root.findByProps({ accessibilityLabel: 'planMate' });
    expect(container.props.pointerEvents).toBe('none');
    const translate = () =>
      (StyleSheet.flatten(container.props.style).transform![0] as { translateY: Animated.AnimatedInterpolation<number> })
        .translateY as unknown as { __getValue: () => number };
    expect(translate().__getValue()).toBe(0);
    progress.setValue(1);
    expect(translate().__getValue()).toBeLessThan(0);
  });

  it('움직임 줄이기가 켜져 있으면 로고가 바로 보인다', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const tree = await mount(true);
    const logoWrap = tree.root.findByProps({ testID: 'splash-logo' });
    const opacity = StyleSheet.flatten(logoWrap.props.style).opacity as unknown as { __getValue: () => number };
    expect(opacity.__getValue()).toBe(1);
  });
});
