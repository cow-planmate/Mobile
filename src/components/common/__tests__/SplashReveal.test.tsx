import React from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import SplashReveal from '../SplashReveal';
import { Easing } from 'react-native';

const val = (v: unknown) => (v as { __getValue: () => number }).__getValue();

const mount = (progress: Animated.Value) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <SplashReveal progress={progress}>
        <Text>메인</Text>
      </SplashReveal>,
    );
  });
  const wrap = () => StyleSheet.flatten(tree.root.findByProps({ testID: 'splash-reveal' }).props.style);
  return { tree, wrap };
};

describe('SplashReveal', () => {
  it('걷히기 전에는 24px 아래에서 투명도 0.6으로 시작한다', () => {
    const { wrap } = mount(new Animated.Value(0));
    expect(val(wrap().opacity)).toBeCloseTo(0.6);
    expect(val((wrap().transform![0] as { translateY: unknown }).translateY)).toBeCloseTo(24);
  });

  it('걷힘이 끝나면 제자리에 완전히 보인다', () => {
    const { wrap } = mount(new Animated.Value(1));
    expect(val(wrap().opacity)).toBeCloseTo(1);
    expect(val((wrap().transform![0] as { translateY: unknown }).translateY)).toBeCloseTo(0);
  });

  it('네이티브 구동에서 지원하지 않는 easing 옵션을 쓰지 않고 곡선은 구간 점들로 따른다', () => {
    const err = jest.spyOn(console, 'error').mockImplementation(() => {});
    const progress = new Animated.Value(0);
    const { wrap } = mount(progress);
    // 시작 화면 곡선(0.7,0,0.2,1)에서 시간 0.5일 때의 진행값에 메인은 자기 곡선(0.2,0.8,0.2,1)의 0.5 지점에 있어야 한다.
    const p = Easing.bezier(0.7, 0, 0.2, 1)(0.5);
    const v = Easing.bezier(0.2, 0.8, 0.2, 1)(0.5);
    act(() => progress.setValue(p));
    expect(val(wrap().opacity)).toBeCloseTo(0.6 + 0.4 * v, 1);
    expect(val((wrap().transform![0] as { translateY: unknown }).translateY)).toBeCloseTo(24 * (1 - v), 0);
    expect(err).not.toHaveBeenCalled();
    err.mockRestore();
  });

  it('자식을 그린다', () => {
    const { tree } = mount(new Animated.Value(0));
    expect(tree.root.findAllByType(Text)).toHaveLength(1);
  });
});
