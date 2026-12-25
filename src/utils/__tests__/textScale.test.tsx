import React from 'react';
import { Dimensions, Text, View } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { withGuard } from '../fontScalingGuard';
import { useTextScale } from '../textScale';

const setFontScale = (fontScale: number) =>
  Dimensions.set({
    window: { ...Dimensions.get('window'), fontScale },
    screen: { ...Dimensions.get('screen'), fontScale },
  });

const Probe = () => <Text>{useTextScale()}</Text>;

const readScale = (fontScale: number) => {
  setFontScale(fontScale);
  let tree!: ReactTestRenderer;
  act(() => {
    tree = create(<Probe />);
  });
  const value = tree.root.findByType(Text).props.children;
  act(() => tree.unmount());
  return value;
};

describe('글자 크기 설정', () => {
  afterEach(() => setFontScale(1));

  it('기본 크기에서는 글자가 지금 크기 그대로다', () => {
    expect(readScale(1)).toBe(1);
    expect(withGuard(Text, {})).toMatchObject({ allowFontScaling: false });
  });

  it('작게 한 설정은 따르지 않는다', () => {
    expect(readScale(0.85)).toBe(1);
    expect(withGuard(Text, {})).toMatchObject({ allowFontScaling: false });
  });

  it('키운 설정은 1.3배까지만 따른다', () => {
    expect(readScale(1.15)).toBe(1.15);
    expect(readScale(2)).toBe(1.3);
    expect(withGuard(Text, {})).toMatchObject({
      allowFontScaling: true,
      maxFontSizeMultiplier: 1.3,
    });
  });

  it('상한을 직접 준 글자는 그 값을 쓴다', () => {
    setFontScale(2);
    expect(withGuard(Text, { maxFontSizeMultiplier: 1.15 })).toMatchObject({
      allowFontScaling: true,
      maxFontSizeMultiplier: 1.15,
    });
  });

  it('글자가 아닌 것은 건드리지 않는다', () => {
    const props = {};
    expect(withGuard(View, props)).toBe(props);
  });
});
