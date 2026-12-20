import React from 'react';
import { AccessibilityInfo, StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import BrandSplash, { FADE_MS } from '../BrandSplash';

jest.mock('../Logo', () => 'Logo');

let trees: renderer.ReactTestRenderer[] = [];
const mount = async (mounted: boolean, blocking = false) => {
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(
      <BrandSplash mounted={mounted} blocking={blocking} />,
    );
  });
  trees.push(tree);
  return tree;
};

describe('BrandSplash', () => {
  beforeEach(() => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(false);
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
    expect(
      tree.root.findAllByProps({ accessibilityLabel: 'planMate' }).length,
    ).toBeGreaterThan(0);
    expect(
      tree.root.findAllByProps({ testID: 'splash-logo' }).length,
    ).toBeGreaterThan(0);
    expect(tree.root.findAll(n => (n.type as unknown) === 'Text')).toHaveLength(
      0,
    );
  });

  it('유지하는 동안은 아래 메인이 눌리지 않게 터치를 막고 끝나면 통과시킨다', async () => {
    const blocked = await mount(true, true);
    expect(
      blocked.root.findByProps({ accessibilityLabel: 'planMate' }).props
        .pointerEvents,
    ).toBe('auto');
    const open = await mount(true, false);
    expect(
      open.root.findByProps({ accessibilityLabel: 'planMate' }).props
        .pointerEvents,
    ).toBe('none');
  });

  it('위로 걷히는 움직임 없이 제자리에 그려진다', async () => {
    const tree = await mount(true);
    const style = StyleSheet.flatten(
      tree.root.findByProps({ accessibilityLabel: 'planMate' }).props.style,
    );
    expect(style.transform).toBeUndefined();
  });

  it('로고가 등장 애니메이션 없이 처음부터 보인다', async () => {
    const withTiming = jest.spyOn(
      require('react-native-reanimated'),
      'withTiming',
    );
    const tree = await mount(true);
    expect(withTiming).not.toHaveBeenCalled();
    const logoStyle = StyleSheet.flatten(
      tree.root.findByProps({ testID: 'splash-logo' }).props.style,
    );
    expect(logoStyle?.opacity).toBeUndefined();
  });

  const rerender = async (
    tree: renderer.ReactTestRenderer,
    mounted: boolean,
  ) => {
    await act(async () => {
      tree.update(<BrandSplash mounted={mounted} blocking={false} />);
    });
  };

  it('mounted가 false가 되면 0.25초 동안 서서히 투명해진다', async () => {
    const withTiming = jest
      .spyOn(require('react-native-reanimated'), 'withTiming')
      .mockImplementation((toValue: unknown) => toValue);
    const tree = await mount(true, true);
    await rerender(tree, false);
    expect(withTiming).toHaveBeenCalledWith(
      0,
      expect.objectContaining({ duration: FADE_MS }),
      expect.any(Function),
    );
    expect(FADE_MS).toBe(250);
    // 사라지는 동안에는 아래 메인이 눌리도록 터치를 통과시킨다.
    expect(
      tree.root.findByProps({ accessibilityLabel: 'planMate' }).props
        .pointerEvents,
    ).toBe('none');
  });

  it('움직임 줄이기가 켜져 있으면 서서히 사라지지 않고 바로 사라진다', async () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(true);
    const withTiming = jest.spyOn(
      require('react-native-reanimated'),
      'withTiming',
    );
    const tree = await mount(true, true);
    await rerender(tree, false);
    expect(withTiming).not.toHaveBeenCalled();
    expect(tree.toJSON()).toBeNull();
  });
});
