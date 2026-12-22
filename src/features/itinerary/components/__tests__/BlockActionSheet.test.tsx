import React from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import BlockActionSheet, { BlockAction } from '../BlockActionSheet';
import { normalize } from '../../../../utils/normalize';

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
  it('못 누르는 줄도 자리를 지키고 이유를 보여 준다', () => {
    const onPress = jest.fn();
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <BlockActionSheet
          visible
          title="친구네 집"
          actions={[
            {
              key: 'info',
              label: '장소 정보 보기',
              accessibilityLabel: '장소 정보',
              description: '직접 추가한 장소는 정보가 없어요',
              onPress,
              disabled: true,
            },
          ]}
          onClose={jest.fn()}
        />,
      );
    });
    const row = tree.root
      .findAllByType(TouchableOpacity)
      .find(n => n.props.accessibilityLabel === '장소 정보')!;
    expect(row.props.disabled).toBe(true);
    expect(row.props.onPress).toBeUndefined();
    expect(row.props.accessibilityHint).toBe('직접 추가한 장소는 정보가 없어요');
    act(() => tree.unmount());
  });

  it('줄 높이는 터치 최소 44를 지킨다', () => {
    const { tree, rows: r } = rows();
    const min = StyleSheet.flatten(r[0].props.style).minHeight as number;
    expect(min).toBeGreaterThanOrEqual(44);
    expect(min).toBeLessThanOrEqual(normalize(64));
    act(() => tree.unmount());
  });
});
