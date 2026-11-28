import React from 'react';
import { AccessibilityInfo, StyleSheet } from 'react-native';
import { SharedValue } from 'react-native-reanimated';
import renderer, { act } from 'react-test-renderer';
import BrandSplash from '../BrandSplash';

jest.mock('../Logo', () => 'Logo');

const shared = (value: number) => ({ value }) as SharedValue<number>;

let trees: renderer.ReactTestRenderer[] = [];
const mount = async (
  mounted: boolean,
  progress: SharedValue<number> = shared(0),
  blocking = false,
) => {
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(
      <BrandSplash progress={progress} mounted={mounted} blocking={blocking} />,
    );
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

  it('로고 접근성 라벨을 달고 문구 없이 로고만 보여 준다', async () => {
    const tree = await mount(true);
    expect(tree.root.findAllByProps({ accessibilityLabel: 'planMate' }).length).toBeGreaterThan(0);
    expect(tree.root.findAllByProps({ testID: 'splash-logo' }).length).toBeGreaterThan(0);
    expect(tree.root.findAll(n => (n.type as unknown) === 'Text')).toHaveLength(0);
  });

  it('유지하는 동안은 아래 메인이 눌리지 않게 터치를 막고 걷히면 통과시킨다', async () => {
    const blocked = await mount(true, shared(0), true);
    expect(blocked.root.findByProps({ accessibilityLabel: 'planMate' }).props.pointerEvents).toBe('auto');
    const open = await mount(true, shared(0), false);
    expect(open.root.findByProps({ accessibilityLabel: 'planMate' }).props.pointerEvents).toBe('none');
  });

  it('진행값에 따라 위로 걷힌다', async () => {
    const tree0 = await mount(true, shared(0));
    const translateOf = (tree: renderer.ReactTestRenderer) =>
      (
        StyleSheet.flatten(tree.root.findByProps({ accessibilityLabel: 'planMate' }).props.style)
          .transform![0] as { translateY: number }
      ).translateY;
    expect(translateOf(tree0)).toBeCloseTo(0);

    const tree1 = await mount(true, shared(1));
    expect(translateOf(tree1)).toBeLessThan(0);
  });

  it('로고가 등장 애니메이션 없이 처음부터 보인다', async () => {
    const withTiming = jest.spyOn(require('react-native-reanimated'), 'withTiming');
    const tree = await mount(true);
    expect(withTiming).not.toHaveBeenCalled();
    const logoStyle = StyleSheet.flatten(tree.root.findByProps({ testID: 'splash-logo' }).props.style);
    expect(logoStyle?.opacity).toBeUndefined();
  });
});
