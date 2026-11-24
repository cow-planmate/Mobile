import React from 'react';
import { StyleSheet, Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import SheetModal from '../SheetModal';
import { normalize } from '../../../utils/normalize';

const render = (props: Partial<React.ComponentProps<typeof SheetModal>> = {}) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <SheetModal visible title="정렬" onClose={jest.fn()} {...props}>
        <Text>내용</Text>
      </SheetModal>,
    );
  });
  return tree;
};

const style = (tree: renderer.ReactTestRenderer, testID: string) =>
  StyleSheet.flatten(tree.root.findByProps({ testID }).props.style);

describe('SheetModal', () => {
  it('제목은 창 제목 스타일(18)을 쓴다', () => {
    const tree = render();
    const title = tree.root.findAll(
      n => (n.type as unknown) === 'Text' && n.props.children === '정렬',
    )[0];
    expect(StyleSheet.flatten(title.props.style).fontSize).toBe(normalize(18));
  });

  it('기본 크기는 내용만큼이라 높이를 정하지 않는다', () => {
    expect(style(render(), 'sheet-panel').height).toBeUndefined();
  });

  it("size='fixed'면 최대 높이 비율만큼으로 고정된다", () => {
    const tree = render({ size: 'fixed', maxHeightRatio: 0.7 });
    expect(style(tree, 'sheet-panel').height).toBe('70%');
    expect(style(tree, 'sheet-body').flex).toBe(1);
  });
});
