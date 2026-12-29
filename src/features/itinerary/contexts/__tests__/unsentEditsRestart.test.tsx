import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import Toast from 'react-native-toast-message';

let mockClient: any = null;

jest.mock('../../../../contexts/protoSyncClient', () => ({
  createProtoSyncClient: jest.fn((options: any) => {
    mockClient = {
      options,
      active: true,
      connected: false,
      unconfirmed: [],
      publish: jest.fn(),
      deactivate: jest.fn(),
    };
    return mockClient;
  }),
}));
jest.mock('../../../../api/axiosConfig', () => ({
  ensureFreshAccessToken: () => Promise.resolve('token'),
}));

import {
  WebSocketProvider,
  useWebSocket,
} from '../../../../contexts/WebSocketContext';
import { ItineraryProvider, useItinerary } from '../ItineraryContext';
import { useResumeUnsentEdits } from '../../hooks/useResumeUnsentEdits';
import {
  LOGOUT_CLEARED_KEYS,
  UNSENT_EDITS_KEY,
} from '../../../../constants/storageKeys';

const PLAN = 'plan-a';
let ws: ReturnType<typeof useWebSocket>;
let itinerary: ReturnType<typeof useItinerary>;
let tree: renderer.ReactTestRenderer;
const Probe = () => {
  ws = useWebSocket();
  itinerary = useItinerary();
  useResumeUnsentEdits(false);
  return null;
};

const wait = (ms = 0) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
const startApp = () => {
  mockClient = null;
  act(() => {
    tree = renderer.create(
      <WebSocketProvider>
        <ItineraryProvider>
          <Probe />
        </ItineraryProvider>
      </WebSocketProvider>,
    );
  });
};
const killApp = () => act(() => tree.unmount());
const openEditor = async () => {
  act(() => itinerary.resetItinerary(PLAN));
  await act(async () => ws.connect(PLAN));
  await wait();
};
const goOnline = async () => {
  await act(async () => {
    mockClient.connected = true;
    mockClient.options.onPresence({ users: [] });
    mockClient.options.onConnect();
  });
  await wait();
};
const sent = () =>
  mockClient.publish.mock.calls.map(([{ body }]: any[]) => JSON.parse(body));
const saved = async () =>
  JSON.parse((await AsyncStorage.getItem(UNSENT_EDITS_KEY)) ?? 'null');

const place = (id: string, startTime: string, endTime: string): any => ({
  id,
  placeRefId: `ref-${id}`,
  name: id,
  type: '관광지',
  categoryId: 0,
  address: '',
  latitude: 0,
  longitude: 0,
  startTime,
  endTime,
});
const day = (timetableId?: number, date = 30, places: any[] = []): any => ({
  timetableId,
  date: new Date(2026, 11, date),
  dayNumber: 1,
  startTime: '09:00',
  endTime: '20:00',
  places,
});
const serverHas = (blocks: any[], timetables: any[] = []) =>
  jest
    .spyOn(axios, 'get')
    .mockResolvedValue({
      data: {
        placeBlocks: blocks,
        timetables,
        planFrame: { planName: '제주도' },
      },
    });

beforeEach(async () => {
  jest.useFakeTimers();
  await AsyncStorage.clear();
  await AsyncStorage.setItem('accessToken', 'token');
  serverHas([{ blockId: 1 }]);
});
afterEach(() => {
  killApp();
  jest.useRealTimers();
});

describe('보내지 못한 채 앱이 꺼진 편집', () => {
  it('앱을 다시 켜면 화면을 열지 않아도 마저 보내고, 받은 것이 확인되면 지운다', async () => {
    startApp();
    await openEditor();
    act(() =>
      itinerary.setDays([day(10, 30, [place('1', '10:00', '11:00')])]),
    );
    act(() => itinerary.updatePlaceTimes(0, '1', '13:00', '14:00'));
    await wait(600);
    expect((await saved())[PLAN].messages).toHaveLength(1);
    killApp();

    startApp();
    await act(async () => ws.resumeUnsentEdits());
    await wait();
    await goOnline();
    expect(sent()).toEqual([
      expect.objectContaining({
        action: 'update',
        timeTablePlaceBlockDtos: [
          expect.objectContaining({ blockId: 1, blockStartTime: '13:00:00' }),
        ],
      }),
    ]);
    const toast = jest.spyOn(Toast, 'show').mockImplementation(() => {});
    act(() => mockClient.options.onConfirmed());
    await wait(600);
    expect(await saved()).toBeNull();
    act(() => mockClient.options.onConfirmed());
    await wait();
    expect(toast).toHaveBeenCalledTimes(1);
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({
        text1: '지난번 편집을 저장했어요',
        text2: '제주도',
      }),
    );
    await wait(3000);
    expect(mockClient.deactivate).toHaveBeenCalled();
  });

  it('새로 늘린 날짜에 넣은 장소도 날짜가 만들어지면 이어서 만든다', async () => {
    startApp();
    await openEditor();
    act(() => itinerary.setDays([day(undefined, 31)]));
    act(() =>
      ws.sendMessage('create', 'timetable', [
        { timeTableId: null, date: '2026-12-31' },
      ]),
    );
    act(() => itinerary.addPlaceToDay(0, place('x', '10:00', '11:00')));
    await wait(600);
    killApp();

    serverHas([]);
    startApp();
    await act(async () => ws.resumeUnsentEdits());
    await wait();
    await goOnline();
    expect(sent().map((body: any) => body.entity)).toEqual(['timetable']);
    act(() =>
      mockClient.options.onSync({
        entity: 'timetable',
        action: 'create',
        eventId: sent()[0].eventId,
        timeTableDtos: [{ timeTableId: 77, date: '2026-12-31' }],
      }),
    );
    expect(sent()[1]).toMatchObject({
      action: 'create',
      timeTablePlaceBlockDtos: [{ timeTableId: 77, placeName: 'x' }],
    });
  });

  it('새 장소를 넣고 고친 것은 번호를 받은 뒤 고치고, 그 사이 편집 화면을 열어도 잃지 않는다', async () => {
    startApp();
    await openEditor();
    act(() => itinerary.setDays([day(10)]));
    act(() => itinerary.addPlaceToDay(0, place('x', '10:00', '11:00')));
    await wait(10);
    const tempId = itinerary.days[0].places[0].id;
    act(() => itinerary.updatePlaceMemo(0, tempId, '메모'));
    await wait(600);
    killApp();

    serverHas([]);
    startApp();
    await act(async () => ws.resumeUnsentEdits());
    await wait();
    await openEditor();
    await goOnline();
    act(() =>
      mockClient.options.onSync({
        entity: 'timetableplaceblock',
        action: 'create',
        eventId: tempId,
        timeTablePlaceBlockDtos: [{ blockId: 9, timeTableId: 10 }],
      }),
    );
    expect(sent()[1]).toMatchObject({
      action: 'update',
      timeTablePlaceBlockDtos: [{ blockId: 9, memo: '메모' }],
    });
    // 편집 화면을 열었으므로 다 보낸 뒤에도 끊지 않는다.
    await wait(5000);
    expect(mockClient.deactivate).not.toHaveBeenCalled();
  });

  it('적어 둔 뒤 서버가 이미 받은 새 장소는 또 만들지 않는다', async () => {
    startApp();
    await openEditor();
    act(() => itinerary.setDays([day(10)]));
    act(() => itinerary.addPlaceToDay(0, place('x', '10:00', '11:00')));
    await wait(600);
    const dto = (await saved())[PLAN].messages[0].target;
    killApp();

    serverHas([{ ...dto, blockId: 9 }]);
    startApp();
    await act(async () => ws.resumeUnsentEdits());
    await wait();
    await goOnline();
    expect(sent()).toEqual([]);
    await wait(600);
    expect(await saved()).toBeNull();
  });

  it('보냈지만 받았는지 모르는 것도 앱이 뒤로 가는 순간 적어 둔다', async () => {
    const listen = jest.spyOn(AppState, 'addEventListener');
    startApp();
    await openEditor();
    await goOnline();
    act(() => {
      ws.sendMessage('update', 'timetableplaceblock', { blockId: 1 });
      mockClient.unconfirmed = [mockClient.publish.mock.calls[0][0].receipt];
    });
    act(() =>
      listen.mock.calls.forEach(([, listener]) => listener('background')),
    );
    await wait();
    expect((await saved())[PLAN].messages).toHaveLength(1);
  });

  it('다른 일정을 열어도 남은 변경은 지우지 않는다', async () => {
    startApp();
    await openEditor();
    act(() => ws.sendMessage('update', 'timetableplaceblock', { blockId: 1 }));
    await wait(600);
    act(() => itinerary.resetItinerary('plan-b'));
    await act(async () => ws.connect('plan-b'));
    act(() => itinerary.setDays([day(20)]));
    await wait(600);
    expect(Object.keys(await saved())).toEqual([PLAN]);
  });

  it('일주일이 지난 것은 보내지 않고, 로그아웃하면 지운다', async () => {
    await AsyncStorage.setItem(
      UNSENT_EDITS_KEY,
      JSON.stringify({
        [PLAN]: {
          messages: [{ planId: PLAN }],
          blockSyncs: [],
          placeCreates: [],
          editedAt: Date.now() - 8 * 24 * 60 * 60 * 1000,
        },
      }),
    );
    startApp();
    await act(async () => ws.resumeUnsentEdits());
    await wait();
    expect(mockClient).toBeNull();
    expect(LOGOUT_CLEARED_KEYS).toContain(UNSENT_EDITS_KEY);
  });
});
