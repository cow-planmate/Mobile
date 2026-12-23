import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import ProfileScheduleCard from '../ProfileScheduleCard';

let mockData: unknown[] | undefined;
jest.mock('../../../itinerary/hooks/useChecklistQueries', () => ({
  useChecklist: () => ({ data: mockData }),
}));

const shown = () => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <ProfileScheduleCard
        plans={[{ planId: '1', planName: '강릉' }]}
        onOpenAll={jest.fn()}
        onOpenPlan={jest.fn()}
        onCreate={jest.fn()}
      />,
    );
  });
  const texts = tree.root.findAllByType(Text).map(n => n.props.children);
  act(() => tree.unmount());
  return texts;
};

describe('ProfileScheduleCard 체크리스트 문구', () => {
  it('불러온 적이 없으면 비어 있다고 하지 않는다', () => {
    mockData = undefined;
    expect(shown()).not.toContain('체크리스트가 비어 있어요');
  });

  it('불러왔는데 항목이 없을 때만 비어 있다고 한다', () => {
    mockData = [];
    expect(shown()).toContain('체크리스트가 비어 있어요');
  });
});
