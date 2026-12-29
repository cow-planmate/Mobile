import React from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import * as Reanimated from 'react-native-reanimated';
import Touch from '../Touch';

const mount = (props: Partial<React.ComponentProps<typeof Touch>> = {}) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <Touch style={{ borderRadius: 16, backgroundColor: '#FFF' }} {...props}>
        <Text>저장</Text>
      </Touch>,
    );
  });
  return tree.root.findByType(TouchableOpacity);
};

afterEach(() => jest.restoreAllMocks());

it('누르면 0.12초 동안 어두워지고 받은 함수도 부른다', () => {
  const timing = jest.spyOn(Animated, 'timing');
  const onPressIn = jest.fn();
  const button = mount({ onPressIn });
  act(() => button.props.onPressIn({}));
  expect(timing.mock.calls[0][1]).toMatchObject({ toValue: 1, duration: 120 });
  expect(onPressIn).toHaveBeenCalledTimes(1);
});

it('큰 버튼만 작아지고, 애니메이션 줄이기를 켜면 작아지지 않는다', () => {
  const scaled = (node: renderer.ReactTestInstance) =>
    !!StyleSheet.flatten(node.props.style).transform;
  expect(scaled(mount())).toBe(false);
  expect(scaled(mount({ big: true }))).toBe(true);
  jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
  expect(scaled(mount({ big: true }))).toBe(false);
});
