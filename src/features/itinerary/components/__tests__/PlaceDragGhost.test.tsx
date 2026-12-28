import React from 'react';
import { Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import PlaceDragGhost from '../PlaceDragGhost';

const place = {
  id: '1',
  name: '해녀박물관',
  type: '관광지',
  categoryId: 0,
} as any;
const value = (n: number) => ({ value: n } as any);

const renderTexts = (props = {}) => {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    tree = ReactTestRenderer.create(
      <PlaceDragGhost
        place={place}
        x={value(200)}
        y={value(400)}
        lift={value(1)}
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

describe('PlaceDragGhost', () => {
  it('시간표 밖에서는 갈래와 이름만 보여 준다', () => {
    expect(renderTexts()).toEqual(['관광지', '해녀박물관']);
  });

  it('놓을 자리 위에서는 놓일 시간을 보여 준다', () => {
    expect(
      renderTexts({ startTime: '11:30:00', endTime: '12:30:00' }),
    ).toEqual(['관광지', '11:30 ~ 12:30', '해녀박물관']);
  });

  it('빈 시간이 없으면 시간 대신 안내를 보여 준다', () => {
    expect(
      renderTexts({ startTime: '11:30', endTime: '12:30', blocked: true }),
    ).toEqual(['관광지', '빈 시간이 없어요', '해녀박물관']);
  });
});
