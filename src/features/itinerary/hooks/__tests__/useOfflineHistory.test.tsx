import React from 'react';
import renderer, { act } from 'react-test-renderer';

let mockQueue: any[] = [];
let mockIsReady = false;
const mockWs = {
  sendMessage: (action: string, targetName: string, target: any) => {
    mockQueue = [...mockQueue, { action, targetName, target, sentAt: Date.now() }];
  },
  getUnsentEdits: () => mockQueue,
  setUnsentEdits: (edits: any[]) => {
    if (mockIsReady) return false;
    mockQueue = edits;
    return true;
  },
  subscribeToMessages: jest.fn(),
  unsubscribeFromMessages: jest.fn(),
};
jest.mock('../../../../contexts/WebSocketContext', () => ({
  useWebSocket: () => mockWs,
}));

import { ItineraryProvider, useItinerary } from '../../contexts/ItineraryContext';
import { useOfflineHistory } from '../useOfflineHistory';

let ctx: ReturnType<typeof useItinerary>;
let history: ReturnType<typeof useOfflineHistory>;
let isConnected = false;
let rerender: () => void;
const Probe = () => {
  rerender = React.useReducer((n: number) => n + 1, 0)[1];
  ctx = useItinerary();
  history = useOfflineHistory(ctx.days.length > 0, isConnected, ctx.days);
  return null;
};

const place = (id: string, startTime: string, endTime: string) =>
  ({ id, name: id, type: '관광지', categoryId: 0, startTime, endTime } as any);
const settle = () => act(() => jest.advanceTimersByTime(200));
const names = () =>
  ctx.days[0].places.map(p => `${p.name} ${p.startTime}`);

beforeEach(() => {
  jest.useFakeTimers();
  mockQueue = [];
  mockIsReady = false;
  isConnected = false;
  act(() => {
    renderer.create(
      <ItineraryProvider>
        <Probe />
      </ItineraryProvider>,
    );
  });
  act(() =>
    ctx.setDays([
      {
        timetableId: 1,
        date: new Date(2026, 11, 30),
        dayNumber: 1,
        places: [place('1', '09:00', '10:00'), place('2', '10:00', '11:00')],
      },
    ]),
  );
  settle();
});
afterEach(() => jest.useRealTimers());

it('바꾼 것과 보내려던 것을 함께 되돌리고 다시 실행한다', () => {
  act(() => ctx.deletePlaceFromDay(0, '1'));
  settle();
  act(() => ctx.updatePlaceTimes(0, '2', '12:00', '13:00'));
  settle();
  expect(mockQueue).toHaveLength(2);

  act(() => expect(history.undo()).toBe(true));
  expect(names()).toEqual(['2 10:00']);
  expect(mockQueue.map(m => m.action)).toEqual(['delete']);
  act(() => expect(history.undo()).toBe(true));
  expect(names()).toEqual(['1 09:00', '2 10:00']);
  expect(mockQueue).toEqual([]);
  act(() => expect(history.undo()).toBe(false));

  act(() => expect(history.redo()).toBe(true));
  settle();
  act(() => expect(history.redo()).toBe(true));
  expect(names()).toEqual(['2 12:00']);
  expect(mockQueue.map(m => m.action)).toEqual(['delete', 'update']);
});

it('새로 넣고 옮긴 장소도 한 단계씩 되돌린다', () => {
  act(() => ctx.addPlaceToDay(0, place('new', '15:00', '16:00')));
  settle();
  const id = ctx.days[0].places[2].id;
  act(() => ctx.updatePlaceTimes(0, id, '17:00', '18:00'));
  settle();
  act(() => void history.undo());
  expect(names()[2]).toBe('new 15:00');
  act(() => void history.undo());
  expect(names()).toHaveLength(2);
  expect(mockQueue).toEqual([]);
});

it('새로 받은 일정은 되돌릴 것으로 치지 않고, 이어진 뒤에는 서버에 맡긴다', () => {
  act(() => ctx.setDays(days => [{ ...days[0], places: [] }]));
  settle();
  act(() => expect(history.undo()).toBe(false));
  act(() => ctx.addPlaceToDay(0, place('new', '15:00', '16:00')));
  settle();
  mockIsReady = true;
  act(() => expect(history.undo()).toBe(false));
  expect(names()).toEqual(['new 15:00']);
});

it('끊긴 것을 알아채기 전에 바꾼 것 중 보내지 못한 것만 되돌린다', () => {
  act(() => {
    isConnected = true;
    rerender();
  });
  act(() => ctx.deletePlaceFromDay(0, '1'));
  settle();
  mockQueue = []; // 여기까지는 서버가 받았다.
  act(() => jest.advanceTimersByTime(1000));
  act(() => ctx.updatePlaceTimes(0, '2', '12:00', '13:00'));
  settle();
  act(() => ctx.updatePlaceTimes(0, '2', '14:00', '15:00'));
  settle();
  act(() => expect(history.undo()).toBe(false));

  act(() => {
    isConnected = false;
    rerender();
  });
  act(() => expect(history.undo()).toBe(true));
  expect(names()).toEqual(['2 12:00']);
  expect(mockQueue).toHaveLength(1);
  act(() => expect(history.undo()).toBe(true));
  expect(names()).toEqual(['2 10:00']);
  expect(mockQueue).toEqual([]);
  act(() => expect(history.undo()).toBe(false));
});
