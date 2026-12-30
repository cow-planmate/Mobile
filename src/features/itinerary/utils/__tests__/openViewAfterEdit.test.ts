import { openViewAfterEdit } from '../openViewAfterEdit';

jest.mock('@react-navigation/native', () => ({
  CommonActions: { reset: (state: unknown) => state },
}));

const finishEditing = (below: { name: string; params?: object }[]) => {
  const routes = [
    ...below,
    { name: 'ItineraryEditor', params: { planId: 'a' } },
  ].map((route, i) => ({ ...route, key: `k${i}` }));
  let next: any;
  const navigation = {
    dispatch: (action: (state: unknown) => unknown) => {
      next = action({ index: routes.length - 1, routes });
    },
  };
  openViewAfterEdit(navigation as any, `k${below.length}`, {
    planId: 'a',
    tripName: '새 이름',
  });
  return next;
};

describe('openViewAfterEdit', () => {
  it('보기에서 편집하고 마치면 새로 받은 내용의 보기 화면 하나만 남는다', () => {
    const state = finishEditing([
      { name: 'Tabs' },
      { name: 'ItineraryView', params: { planId: 'a', tripName: '옛 이름' } },
    ]);
    expect(state.routes.map((r: any) => r.name)).toEqual([
      'Tabs',
      'ItineraryView',
    ]);
    expect(state.index).toBe(1);
    expect(state.routes[1].params.tripName).toBe('새 이름');
  });

  it('보기를 거치지 않았거나 다른 일정의 보기면 편집 화면만 바꾼다', () => {
    expect(
      finishEditing([{ name: 'Tabs' }]).routes.map((r: any) => r.name),
    ).toEqual(['Tabs', 'ItineraryView']);
    expect(
      finishEditing([
        { name: 'ItineraryView', params: { planId: 'b' } },
      ]).routes.map((r: any) => r.params.planId),
    ).toEqual(['b', 'a']);
  });
});
