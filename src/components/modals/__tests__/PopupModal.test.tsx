import React from 'react';
import { KeyboardAvoidingView, StyleSheet, Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import PopupModal from '../PopupModal';
import { normalize } from '../../../utils/normalize';

const render = (props: Partial<React.ComponentProps<typeof PopupModal>> = {}) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <PopupModal visible title="여행지 선택" onClose={jest.fn()} {...props}>
        <Text>내용</Text>
      </PopupModal>,
    );
  });
  return tree;
};

const style = (tree: renderer.ReactTestRenderer, testID: string) =>
  StyleSheet.flatten(tree.root.findByProps({ testID }).props.style);

describe('PopupModal', () => {
  it('제목은 시안의 창 제목 크기(20)를 쓴다', () => {
    const tree = render();
    const title = tree.root.findAll(
      n => (n.type as unknown) === 'Text' && n.props.children === '여행지 선택',
    )[0];
    expect(StyleSheet.flatten(title.props.style).fontSize).toBe(normalize(20));
  });

  it('기본 크기는 내용만큼이라 높이를 정하지 않는다', () => {
    expect(style(render(), 'popup-card').height).toBeUndefined();
  });

  it('글을 적는 창은 avoidKeyboard로 자판을 피한다', () => {
    expect(render({ avoidKeyboard: true }).root.findAllByType(KeyboardAvoidingView)).toHaveLength(1);
  });

  it('기본은 자판 회피 없이 그린다', () => {
    expect(render().root.findAllByType(KeyboardAvoidingView)).toHaveLength(0);
  });

  it('0.8보다 큰 비율도 창 최대 높이에 잘리지 않는다', () => {
    const card = style(render({ size: 'fixed', fixedHeightRatio: 0.9 }), 'popup-card');
    expect(card.height).toBe('90%');
    expect(card.maxHeight).toBe('90%');
  });

  it("fixedHeightRatio로 고정 높이 비율을 정한다", () => {
    const tree = render({ size: 'fixed', fixedHeightRatio: 0.6 });
    expect(style(tree, 'popup-card').height).toBe('60%');
  });

  it('fixedHeight를 주면 비율 대신 그 높이로 고정하고 최대 높이(80%)는 남긴다', () => {
    const card = style(render({ size: 'fixed', fixedHeight: 560 }), 'popup-card');
    expect(card.height).toBe(560);
    expect(card.maxHeight).toBe('80%');
  });

  it("size='fixed'면 내용과 상관없이 높이가 80%로 고정된다", () => {
    const tree = render({ size: 'fixed' });
    expect(style(tree, 'popup-card').height).toBe('80%');
    expect(style(tree, 'popup-body').flex).toBe(1);
  });
});
