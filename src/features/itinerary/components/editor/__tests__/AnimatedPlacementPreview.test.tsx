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
  it('놓은 뒤의 블록처럼 갈래, 시간, 이름을 보여 준다', () => {
    expect(renderTexts()).toEqual([
      '관광지',
      '11:00 ~ 12:00',
      '해녀박물관',
      '여기에 놓기',
    ]);
  });

  it('15분 자리에는 시간과 단추만 한 줄로 둔다', () => {
    expect(renderTexts({ previewEndTime: '11:15:00' })).toEqual([
      '11:00 ~ 11:15',
      '여기에 놓기',
    ]);
  });

  it('끄는 동안에는 글자를 넣지 않는다', () => {
    expect(renderTexts({ isDragging: true })).toEqual([]);
  });
});
