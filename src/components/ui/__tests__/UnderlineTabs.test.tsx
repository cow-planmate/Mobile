import React from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import UnderlineTabs from '../UnderlineTabs';
import { normalize } from '../../../utils/normalize';

describe('UnderlineTabs', () => {
  it('탭 하나의 높이가 터치 최소 44를 넘는다', () => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <UnderlineTabs items={[{ key: 'a', label: '전체' }]} selectedKey="a" onSelect={jest.fn()} scrollable={false} />,
      );
    });
    const tab = StyleSheet.flatten(tree.root.findByType(TouchableOpacity).props.style);
    // 글자 한 줄(약 20) + 위아래 여백 + 밑줄 2
    expect(normalize(20) + (tab.paddingVertical as number) * 2 + 2).toBeGreaterThanOrEqual(44);
  });
});
