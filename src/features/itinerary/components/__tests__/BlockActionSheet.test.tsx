import React from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import BlockActionSheet, { BlockAction } from '../BlockActionSheet';

const ACTIONS: BlockAction[] = [
  { key: 'info', label: '장소 정보 보기', accessibilityLabel: '장소 정보', description: '사진, 소개, 이용 시간' },
  { key: 'map', label: '지도에서 보기', accessibilityLabel: '지도', description: '지도 앱에서 열어요' },
  { key: 'edit', label: '시간·메모 수정', accessibilityLabel: '수정', description: '09:45 – 10:15' },
  { key: 'delete', label: '삭제', accessibilityLabel: '삭제', description: '이 일정에서 장소를 빼요', destructive: true },
];

const rows = () => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <BlockActionSheet visible title="오리엔스호텔" actions={ACTIONS} onClose={jest.fn()} />,
    );
  });
  return {
    tree,
    rows: tree.root
      .findAllByType(TouchableOpacity)
      .filter(n => n.props.accessibilityRole === 'button' && ACTIONS.some(a => a.accessibilityLabel === n.props.accessibilityLabel)),
  };
};

describe('BlockActionSheet', () => {
  it('줄 사이는 선으로 나눈다(첫 줄 위와 삭제 줄 위는 제외)', () => {
    const { tree, rows: r } = rows();
    const style = (i: number) => StyleSheet.flatten(r[i].props.style);
    expect(style(0).borderTopWidth).toBeUndefined();
    expect(style(1).borderTopWidth).toBe(1);
    expect(style(2).borderTopWidth).toBe(1);
    // 삭제 줄은 이미 위에 구분선 View가 있어 같은 선을 한 번 더 긋지 않는다.
    expect(style(3).borderTopWidth).toBeUndefined();
    act(() => tree.unmount());
  });

  it('줄 높이는 터치 최소 44를 지키면서 낮췄다', () => {
    const { tree, rows: r } = rows();
    const min = StyleSheet.flatten(r[0].props.style).minHeight as number;
    expect(min).toBeGreaterThanOrEqual(44);
    expect(min).toBeLessThanOrEqual(48);
    act(() => tree.unmount());
  });

  it('삭제 줄 위에는 구분선이 하나 있다', () => {
    const { tree } = rows();
    const lines = tree.root.findAll(
      n => (n.type as unknown) === 'View' && StyleSheet.flatten(n.props.style)?.height === 1,
    );
    expect(lines).toHaveLength(1);
    act(() => tree.unmount());
  });
});
