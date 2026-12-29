import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import Collapsible from '../Collapsible';

it('열면 내용을 그리고, 접으면 움직인 뒤 치운다', () => {
  const view = (open: boolean) => (
    <Collapsible open={open}>
      <Text>경로</Text>
    </Collapsible>
  );
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(view(false));
  });
  expect(tree.root.findAllByType(Text)).toHaveLength(0);
  act(() => tree.update(view(true)));
  expect(tree.root.findAllByType(Text)).toHaveLength(1);
  act(() => tree.update(view(false)));
  expect(tree.root.findAllByType(Text)).toHaveLength(0);
});

it('처음부터 열려 있던 내용도 접으면 치운다', () => {
  const view = (open: boolean) => (
    <Collapsible open={open}>
      <Text>항목</Text>
    </Collapsible>
  );
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(view(true));
  });
  expect(tree.root.findAllByType(Text)).toHaveLength(1);
  act(() => tree.update(view(false)));
  expect(tree.root.findAllByType(Text)).toHaveLength(0);
});
