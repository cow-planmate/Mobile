import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import ProfileScheduleCard from '../ProfileScheduleCard';

let mockData: unknown[] | undefined;
jest.mock('../../../itinerary/hooks/useChecklistQueries', () => ({
  useChecklist: () => ({ data: mockData }),
}));

const shown = (dates = {}) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <ProfileScheduleCard
        plans={[{ planId: '1', planName: '강릉', ...dates }]}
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

describe('ProfileScheduleCard 여행 중', () => {
  it('둘째 날부터 여행 중과 며칠째인지 보인다', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-27T09:00:00'));
    try {
      const texts = shown({ startDate: '2026.12.26', endDate: '2026.12.27' });
      expect(texts).toEqual(expect.arrayContaining(['여행 중', '2일차']));
    } finally {
      jest.useRealTimers();
    }
  });
});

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
