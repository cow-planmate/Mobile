import React from 'react';
import { Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import AnimatedPlacementPreview from '../AnimatedPlacementPreview';

const place = {
  id: '1',
  name: '해녀박물관',
  type: '관광지',
  categoryId: 0,
} as any;

const renderTexts = (props = {}) => {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    tree = ReactTestRenderer.create(
      <AnimatedPlacementPreview
        pendingPlace={place}
        previewStartTime="11:00:00"
        previewEndTime="12:00:00"
        offsetMinutes={540}
        {...props}
      />,
    );
  });
  const texts = tree.root
    .findAllByType(Text)
    .map(node => [node.props.children].flat().join(''));
  act(() => tree.unmount());
  return texts;
};

describe('AnimatedPlacementPreview', () => {
  it('이름과 시간은 손끝의 카드가 보여 주므로 글자를 넣지 않는다', () => {
    expect(renderTexts()).toEqual([]);
  });
});
