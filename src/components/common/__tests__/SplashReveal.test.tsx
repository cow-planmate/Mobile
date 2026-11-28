import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { SharedValue } from 'react-native-reanimated';
import renderer, { act } from 'react-test-renderer';
import SplashReveal from '../SplashReveal';

const shared = (value: number) => ({ value }) as SharedValue<number>;

const mount = (progress: SharedValue<number>, rasterize = false) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <SplashReveal progress={progress} rasterize={rasterize}>
        <Text>메인</Text>
      </SplashReveal>,
    );
  });
  const node = () => tree.root.findByProps({ testID: 'splash-reveal' });
  const wrap = () => StyleSheet.flatten(node().props.style);
  return { tree, node, wrap };
};

describe('SplashReveal', () => {
  it('걷히기 전에는 24px 아래에서 투명도 0.6으로 시작한다', () => {
    const { wrap } = mount(shared(0));
    expect(wrap().opacity).toBeCloseTo(0.6);
    expect((wrap().transform![0] as { translateY: number }).translateY).toBeCloseTo(24);
  });

  it('걷힘이 끝나면 제자리에 완전히 보인다', () => {
    const { wrap } = mount(shared(1));
    expect(wrap().opacity).toBeCloseTo(1);
    expect((wrap().transform![0] as { translateY: number }).translateY).toBeCloseTo(0);
  });

  it('진행값에 따라 투명도와 위치가 부드럽게 보간된다', () => {
    const err = jest.spyOn(console, 'error').mockImplementation(() => {});
    const { wrap } = mount(shared(0.5));
    expect(wrap().opacity).toBeCloseTo(0.8);
    expect((wrap().transform![0] as { translateY: number }).translateY).toBeCloseTo(12);
    expect(err).not.toHaveBeenCalled();
    err.mockRestore();
  });

  it('rasterize가 켜지면 하드웨어 텍스처 캐싱을 활성화한다', () => {
    const { node } = mount(shared(0), true);
    expect(node().props.renderToHardwareTextureAndroid).toBe(true);
    expect(node().props.shouldRasterizeIOS).toBe(true);
  });

  it('자식을 그린다', () => {
    const { tree } = mount(shared(0));
    expect(tree.root.findAllByType(Text)).toHaveLength(1);
  });
});
