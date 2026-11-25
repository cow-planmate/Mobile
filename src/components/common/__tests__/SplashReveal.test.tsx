import React from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import SplashReveal from '../SplashReveal';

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

  it('자식을 그린다', () => {
    const { tree } = mount(new Animated.Value(0));
    expect(tree.root.findAllByType(Text)).toHaveLength(1);
  });
});
