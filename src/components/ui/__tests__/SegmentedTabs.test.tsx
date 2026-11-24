import React from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import SegmentedTabs, { SegmentedTabItem } from '../SegmentedTabs';
import { normalize } from '../../../utils/normalize';

const ITEMS: SegmentedTabItem[] = [
  { key: 'shared', label: '공동 준비', meta: '2/5' },
  { key: 'personal', label: '개인 준비', meta: '12/30' },
];

const render = (onSelect = jest.fn(), selectedKey = 'shared', items = ITEMS) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <SegmentedTabs items={items} selectedKey={selectedKey} onSelect={onSelect} />,
    );
  });
  return tree;
};

const tabs = (tree: renderer.ReactTestRenderer) =>
  tree.root.findAll(
    n => n.type === TouchableOpacity && n.props.accessibilityRole === 'tab',
  );

const hostTexts = (node: renderer.ReactTestInstance) =>
  node.findAll(n => (n.type as unknown) === 'Text');

describe('SegmentedTabs', () => {
  it('고른 칸만 selected이고 누르면 그 key를 넘긴다', () => {
    const onSelect = jest.fn();
    const tree = render(onSelect);
    const [shared, personal] = tabs(tree);
    expect(shared.props.accessibilityState.selected).toBe(true);
    expect(personal.props.accessibilityState.selected).toBe(false);
    act(() => personal.props.onPress());
    expect(onSelect).toHaveBeenCalledWith('personal');
  });

  it('칸 높이는 36이고 보조 숫자는 고정폭 숫자로 한 줄에 둔다', () => {
    const [shared] = tabs(render());
    expect(StyleSheet.flatten(shared.props.style).minHeight ?? StyleSheet.flatten(shared.props.style).height).toBe(normalize(36));
    const meta = hostTexts(shared).find(t => t.props.children === '2/5')!;
    expect(meta.props.numberOfLines).toBe(1);
    expect(StyleSheet.flatten(meta.props.style).fontVariant).toContain('tabular-nums');
  });

  it('보조 숫자가 없으면 그리지 않는다', () => {
    const [only] = tabs(render(jest.fn(), 'a', [{ key: 'a', label: '전체' }]));
    expect(hostTexts(only)).toHaveLength(1);
  });
});
