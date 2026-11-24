import React from 'react';
import renderer, { act } from 'react-test-renderer';

const mockSendMessage = jest.fn();

jest.mock('../../../../contexts/WebSocketContext', () => ({
  useWebSocket: () => ({
    sendMessage: mockSendMessage,
    subscribeToMessages: jest.fn(),
    unsubscribeFromMessages: jest.fn(),
  }),
}));

import { ItineraryProvider, useItinerary } from '../ItineraryContext';

let context: ReturnType<typeof useItinerary>;
const Probe = () => {
  context = useItinerary();
  return null;
};

const flush = () =>
  act(async () => {
    await new Promise(resolve => setTimeout(resolve, 0));
  });

const spot = (id: string, name: string, start: string, end: string) =>
  ({
    id,
    name,
    type: '관광지',
    address: '',
    latitude: 0,
    longitude: 0,
    imageUrl: '',
    categoryId: 0,
    startTime: start,
    endTime: end,
  }) as any;

describe('비회원 임시 일정 편집은 서버로 아무것도 보내지 않는다', () => {
  beforeEach(() => mockSendMessage.mockClear());

  it('장소를 담고 시간·메모를 바꾸고 옮기고 지워도 sendMessage를 부르지 않는다', async () => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ItineraryProvider>
          <Probe />
        </ItineraryProvider>,
      );
    });
    // 임시 일정의 날에는 서버가 정한 timetableId가 없다.
    act(() => {
      context.setDays([{ date: new Date(2026, 11, 1), dayNumber: 1, places: [] }]);
    });

    act(() => {
      context.addPlaceToDay(0, spot('p-a', '경복궁', '10:00', '12:00'));
      context.addPlaceToDay(0, spot('p-b', '북촌', '13:00', '14:00'));
    });
    await flush();

    const [first, second] = context.days[0].places;
    expect(context.days[0].places).toHaveLength(2);

    act(() => {
      context.updatePlaceTimes(0, first.id, '10:30', '12:30');
      context.updatePlaceMemo(0, first.id, '표 미리 사기');
      context.updatePlaceDetails(0, second.id, { name: '북촌 한옥마을' });
      context.reorderPlacesInDay(0, [second.id, first.id]);
    });
    await flush();

    act(() => {
      context.deletePlaceFromDay(0, second.id);
    });
    await flush();

    expect(context.days[0].places).toHaveLength(1);
    expect(mockSendMessage).not.toHaveBeenCalled();
    act(() => tree.unmount());
  });
});
