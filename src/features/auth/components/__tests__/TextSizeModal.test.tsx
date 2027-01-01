import React from 'react';
import { NativeModules, Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import TextSizeModal from '../TextSizeModal';

jest.mock('../../../../components/modals/PopupModal', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: ({ children, footer }: any) => (
      <View>
        {children}
        {footer}
      </View>
    ),
  };
});

const render = () => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(<TextSizeModal visible onClose={jest.fn()} />);
  });
  const press = (label: string) =>
    act(() =>
      tree.root
        .findAll(
          node =>
            typeof node.props.onPress === 'function' &&
            node.findAllByType(Text).some(t => t.props.children === label),
        )[0]
        .props.onPress(),
    );
  const submit = () =>
    tree.root.findAll(
      node =>
        node.props.accessibilityState?.disabled !== undefined &&
        node.findAllByType(Text).some(t => t.props.children === '이 크기로 바꾸기'),
    )[0];
  return { tree, press, submit };
};

describe('글자 크기 창', () => {
  it('지금 크기 그대로면 바꿀 수 없다', () => {
    const { tree, submit } = render();
    expect(submit().props.disabled).toBe(true);
    act(() => tree.unmount());
  });

  it('크게를 고르면 미리보기가 커지고, 눌러야 저장한다', () => {
    const { tree, press } = render();
    const titleSize = () =>
      tree.root
        .findAllByType(Text)
        .find(t => t.props.children === '제주 여행 1일차')!.props.style[1]
        .fontSize;
    const before = titleSize();
    press('크게');
    expect(titleSize()).toBeCloseTo(before * 1.3);
    expect(NativeModules.TextSize.setTextSize).not.toHaveBeenCalled();
    press('이 크기로 바꾸기');
    expect(NativeModules.TextSize.setTextSize).toHaveBeenCalledWith('large');
    act(() => tree.unmount());
  });
});
