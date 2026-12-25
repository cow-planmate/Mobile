import React from 'react';
import { ScrollView } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import EdgeScrollView from '../EdgeScrollView';

const edges = (tree: renderer.ReactTestRenderer) =>
  ['top', 'bottom'].filter(
    side =>
      tree.root.findAllByProps({ testID: `scroll-edge-${side}` }).length > 0,
  );

const setup = (content: number) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(<EdgeScrollView />);
  });
  const { props } = tree.root.findByType(ScrollView);
  act(() => {
    props.onLayout({ nativeEvent: { layout: { height: 100 } } });
    props.onContentSizeChange(300, content);
  });
  const scrollTo = (y: number) =>
    act(() => props.onScroll({ nativeEvent: { contentOffset: { y } } }));
  return { tree, scrollTo };
};

describe('EdgeScrollView', () => {
  it('내용이 다 보이면 구분선이 없다', () => {
    expect(edges(setup(80).tree)).toEqual([]);
  });

  it('내용이 잘리는 쪽에만 구분선을 보인다', () => {
    const { tree, scrollTo } = setup(300);
    expect(edges(tree)).toEqual(['bottom']);
    scrollTo(50);
    expect(edges(tree)).toEqual(['top', 'bottom']);
    scrollTo(200);
    expect(edges(tree)).toEqual(['top']);
  });
});
