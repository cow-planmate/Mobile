import React from 'react';
import { AccessibilityInfo, Animated, StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import BrandSplash from '../BrandSplash';

jest.mock('../Logo', () => 'Logo');

let trees: renderer.ReactTestRenderer[] = [];
const mount = async (mounted: boolean, progress = new Animated.Value(0), blocking = false) => {
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(<BrandSplash progress={progress} mounted={mounted} blocking={blocking} />);
  });
  trees.push(tree);
  return tree;
};

describe('BrandSplash', () => {
  beforeEach(() => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  });
  afterEach(() => {
    // 남은 애니메이션이 테스트가 끝난 뒤 돌지 않게 화면을 내린다.
    trees.forEach(t => act(() => t.unmount()));
    trees = [];
    jest.restoreAllMocks();
  });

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

  it('유지하는 동안은 아래 메인이 눌리지 않게 터치를 막고 걷히면 통과시킨다', async () => {
    const blocked = await mount(true, new Animated.Value(0), true);
    expect(blocked.root.findByProps({ accessibilityLabel: 'planMate' }).props.pointerEvents).toBe('auto');
    const open = await mount(true, new Animated.Value(0), false);
    expect(open.root.findByProps({ accessibilityLabel: 'planMate' }).props.pointerEvents).toBe('none');
  });

  it('진행값에 따라 위로 걷힌다', async () => {
    const progress = new Animated.Value(0);
    const tree = await mount(true, progress);
    const container = tree.root.findByProps({ accessibilityLabel: 'planMate' });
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
