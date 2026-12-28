import React from 'react';
import renderer, { act } from 'react-test-renderer';

let mockClient: any = null;
let mockClients: any[] = [];

// 전송 계층이 SockJS+STOMP에서 protobuf 소켓으로 바뀌었다. 큐 동작을 검증하는 데
// 필요한 표면(publish/deactivate)과 서버 이벤트 흉내만 갖춘 가짜를 쓴다.
jest.mock('../protoSyncClient', () => ({
  createProtoSyncClient: jest.fn().mockImplementation((options: any) => {
    const instance: any = {
      options,
      active: true,
      connected: false,
      publish: jest.fn(),
      deactivate: jest.fn(() => {
        instance.active = false;
        instance.connected = false;
      }),

      simulateConnect() {
        instance.connected = true;
        options.onConnect();
      },

      simulateSocketClose() {
        instance.connected = false;
        options.onDisconnect();
      },

      simulatePresence(users: any[] = []) {
        options.onPresence({ users });
      },

      simulateSync(body: any) {
        options.onSync(body);
      },
    };
    mockClient = instance;
    mockClients.push(instance);
    return instance;
  }),
}));

jest.mock('text-encoding', () => ({
  TextEncoder: function () {},
  TextDecoder: function () {},
}));

jest.mock('@env', () => ({ API_URL: 'http://localhost:8080' }), {
  virtual: true,
});

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve('fake-token')),
  setItem: jest.fn(() => Promise.resolve()),
}));

jest.mock('../../utils/apiUrl', () => ({
  resolveApiUrl: (p: string) => `http://localhost:8080${p}`,
}));

import axios from 'axios';
import {
  WebSocketProvider,
  useWebSocket,
} from '../WebSocketContext';

let ws: ReturnType<typeof useWebSocket>;

const Probe = () => {
  ws = useWebSocket();
  return null;
};

const PLAN_A = 'plan-aaaa';
const PLAN_B = 'plan-bbbb';

const mount = () => {
  act(() => {
    renderer.create(
      <WebSocketProvider>
        <Probe />
      </WebSocketProvider>,
    );
  });
};

const connectTo = async (planId: string) => {
  await act(async () => {
    ws.connect(planId);
  });
};

const send = (target: any = { blockId: 1 }) => {
  act(() => {
    ws.sendMessage('update', 'timetableplaceblock', target);
  });
};

const publishedBodies = () =>
  mockClient.publish.mock.calls.map((c: any[]) => JSON.parse(c[0].body));

/** 서버에 남아 있는 장소를 정한다. */
const serverHas = (...blockIds: number[]) =>
  jest.spyOn(axios, 'get').mockResolvedValue({
    data: { placeBlocks: blockIds.map(blockId => ({ blockId })) },
  });

/** 보내기 전에 장소가 아직 있는지 묻는 동안을 넘긴다. */
const settle = () => act(async () => {});

beforeEach(() => {
  jest.useFakeTimers();
  serverHas(1, 7, 42, 55, 321);
  mockClient = null;
  mockClients = [];
});

afterEach(() => {
  jest.useRealTimers();
});

describe('세션 매핑 확립 전 전송 큐 (F-7)', () => {
  it('CONNECTED만으로는 전송하지 않고 큐에 쌓는다', async () => {
    mount();
    await connectTo(PLAN_A);

    act(() => {
      mockClient.simulateConnect();
    });
    send();

    expect(mockClient.publish).not.toHaveBeenCalled();
  });

  it('presence 수신 시 큐를 비운다', async () => {
    mount();
    await connectTo(PLAN_A);

    act(() => {
      mockClient.simulateConnect();
    });
    send({ blockId: 7 });
    expect(mockClient.publish).not.toHaveBeenCalled();

    act(() => {
      mockClient.simulatePresence([]);
    });

    expect(mockClient.publish).toHaveBeenCalledTimes(1);
    const body = publishedBodies()[0];
    expect(body.entity).toBe('timetableplaceblock');
    expect(body.timeTablePlaceBlockDtos[0].blockId).toBe(7);
    expect(mockClient.publish.mock.calls[0][0].destination).toBe(
      `/app/${PLAN_A}`,
    );
  });

  it('presence가 오지 않아도 폴백 타이머로 큐를 비운다', async () => {
    mount();
    await connectTo(PLAN_A);

    act(() => {
      mockClient.simulateConnect();
    });
    send();
    expect(mockClient.publish).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(2000);
    });

    expect(mockClient.publish).toHaveBeenCalledTimes(1);
  });

  it('room 준비 후에는 즉시 전송한다', async () => {
    mount();
    await connectTo(PLAN_A);

    act(() => {
      mockClient.simulateConnect();
      mockClient.simulatePresence([]);
    });
    mockClient.publish.mockClear();

    send({ blockId: 11 });
    expect(mockClient.publish).toHaveBeenCalledTimes(1);
  });

  it('소켓 절단 후 자동 재연결 시 presence를 다시 기다린다', async () => {
    mount();
    await connectTo(PLAN_A);

    act(() => {
      mockClient.simulateConnect();
      mockClient.simulatePresence([]);
    });

    act(() => {
      mockClient.simulateSocketClose();
    });

    act(() => {
      mockClient.simulateConnect();
    });
    mockClient.publish.mockClear();

    send({ blockId: 55 });
    expect(mockClient.publish).not.toHaveBeenCalled();

    act(() => {
      mockClient.simulatePresence([]);
    });
    await settle();
    expect(mockClient.publish).toHaveBeenCalledTimes(1);
  });

  it('접속 시 plan update 핑을 보내지 않는다 (F-12)', async () => {
    mount();
    await connectTo(PLAN_A);

    act(() => {
      mockClient.simulateConnect();
      mockClient.simulatePresence([]);
      jest.advanceTimersByTime(3000);
    });

    const planPings = publishedBodies().filter(
      (b: any) => b.entity === 'plan',
    );
    expect(planPings).toHaveLength(0);
  });
});

describe('undo 페이로드 (F-16)', () => {
  it('undo는 entity 없이 action만 보낸다', async () => {
    mount();
    await connectTo(PLAN_A);

    act(() => {
      mockClient.simulateConnect();
      mockClient.simulatePresence([]);
    });
    mockClient.publish.mockClear();

    act(() => {
      ws.sendMessage('undo', 'history', null);
    });

    expect(mockClient.publish).toHaveBeenCalledTimes(1);
    const call = mockClient.publish.mock.calls[0][0];
    expect(call.destination).toBe(`/app/${PLAN_A}`);
    expect(JSON.parse(call.body)).toEqual({ action: 'undo' });
  });

  it('room 준비 전 undo는 큐에 쌓였다가 flush된다', async () => {
    mount();
    await connectTo(PLAN_A);

    act(() => {
      mockClient.simulateConnect();
    });
    act(() => {
      ws.sendMessage('undo', 'history', null);
    });
    expect(mockClient.publish).not.toHaveBeenCalled();

    act(() => {
      mockClient.simulatePresence([]);
    });
    expect(JSON.parse(mockClient.publish.mock.calls[0][0].body)).toEqual({
      action: 'undo',
    });
  });
});

describe('화면을 떠날 때 (leaveRoom)', () => {
  const dropAndEdit = async () => {
    mount();
    await connectTo(PLAN_A);
    act(() => {
      mockClient.simulateConnect();
      mockClient.simulatePresence([]);
      mockClient.simulateSocketClose();
    });
    send({ blockId: 7 });
  };

  it('보내지 못한 변경이 있으면 다시 연결되어 보낸 뒤에 끊는다', async () => {
    await dropAndEdit();
    act(() => ws.leaveRoom());
    expect(mockClient.deactivate).not.toHaveBeenCalled();

    act(() => {
      mockClient.simulateConnect();
      mockClient.simulatePresence([]);
    });
    await settle();
    expect(publishedBodies()).toHaveLength(1);

    act(() => {
      jest.advanceTimersByTime(3000);
    });
    expect(mockClient.deactivate).toHaveBeenCalledTimes(1);
  });

  it('보낼 것이 없으면 바로 끊는다', async () => {
    mount();
    await connectTo(PLAN_A);
    act(() => ws.leaveRoom());
    expect(mockClient.deactivate).toHaveBeenCalledTimes(1);
  });

  it('기다리는 동안 같은 일정에 다시 들어오면 그 연결을 이어 쓴다', async () => {
    await dropAndEdit();
    act(() => ws.leaveRoom());
    await connectTo(PLAN_A);
    act(() => {
      mockClient.simulateConnect();
      mockClient.simulatePresence([]);
      jest.advanceTimersByTime(20 * 60 * 1000);
    });
    expect(mockClients).toHaveLength(1);
    expect(mockClient.deactivate).not.toHaveBeenCalled();
  });

  it('로그아웃처럼 바로 끊어야 하면 기다리지 않는다', async () => {
    await dropAndEdit();
    act(() => ws.leaveRoom());
    act(() => ws.disconnect());
    expect(mockClient.deactivate).toHaveBeenCalledTimes(1);
  });
});

describe('끊긴 동안 지워진 장소', () => {
  const editOffline = async () => {
    mount();
    await connectTo(PLAN_A);
    act(() => {
      mockClient.simulateConnect();
      mockClient.simulatePresence([]);
      mockClient.simulateSocketClose();
    });
    send({ blockId: 7 });
    send({ blockId: 42 });
  };
  const reconnect = () =>
    act(() => {
      mockClient.connected = true;
      mockClient.simulatePresence([]);
      mockClient.simulateConnect();
    });

  it('지워진 장소를 고친 것은 보내지 않는다', async () => {
    serverHas(42);
    await editOffline();
    reconnect();
    // 보내기 전에는 연결됐다고 알리지 않는다.
    expect(ws.isConnected).toBe(false);
    await settle();

    expect(
      publishedBodies().map((b: any) => b.timeTablePlaceBlockDtos[0].blockId),
    ).toEqual([42]);
    expect(ws.isConnected).toBe(true);
  });

  it('서버에 물어보지 못하면 모두 보낸다', async () => {
    jest.spyOn(axios, 'get').mockRejectedValue(new Error('timeout'));
    await editOffline();
    reconnect();
    await settle();
    expect(publishedBodies()).toHaveLength(2);
  });

  it('묻는 동안 다시 끊기면 보내지 않고 다음 연결까지 간직한다', async () => {
    await editOffline();
    reconnect();
    act(() => mockClient.simulateSocketClose());
    await settle();
    expect(publishedBodies()).toHaveLength(0);

    reconnect();
    await settle();
    expect(publishedBodies()).toHaveLength(2);
  });
});

describe('서버가 받았는지 모르는 채 끊겼을 때', () => {
  const dto = {
    blockId: null,
    timeTableId: 9,
    placeId: 'p1',
    blockStartTime: '15:00',
    blockEndTime: '16:00',
  };
  const receipts = () =>
    mockClient.publish.mock.calls.map((c: any[]) => c[0].receipt);
  const lose = () =>
    act(() => {
      const lost = receipts();
      mockClient.connected = false;
      mockClient.publish.mockClear();
      mockClient.options.onDisconnect(lost);
    });
  const rejoin = async () => {
    act(() => {
      mockClient.simulateConnect();
      mockClient.simulatePresence([]);
    });
    await settle();
  };
  const createThenLose = async () => {
    mount();
    await connectTo(PLAN_A);
    await rejoin();
    act(() => {
      ws.sendMessage('create', 'timetableplaceblock', dto, 'place_1');
    });
    lose();
  };

  it('다시 연결되면 끊긴 뒤에 바꾼 것보다 먼저 보낸다', async () => {
    mount();
    await connectTo(PLAN_A);
    await rejoin();
    send({ blockId: 1 });
    lose();
    send({ blockId: 7 });
    await rejoin();
    expect(
      publishedBodies().map((b: any) => b.timeTablePlaceBlockDtos[0].blockId),
    ).toEqual([1, 7]);
  });

  it('새 장소가 이미 만들어져 있으면 다시 보내지 않고 번호만 알린다', async () => {
    await createThenLose();
    const block = {
      ...dto,
      blockId: 50,
      blockStartTime: '15:00:00',
      blockEndTime: '16:00:00',
    };
    jest
      .spyOn(axios, 'get')
      .mockResolvedValue({ data: { placeBlocks: [block] } });
    const listener = jest.fn();
    ws.subscribeToMessages(listener);
    await rejoin();
    expect(mockClient.publish).not.toHaveBeenCalled();
    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'create',
        eventId: 'place_1',
        data: { timeTablePlaceBlockDtos: [block] },
      }),
    );
  });

  it('다시 보낸 새 장소가 두 번 만들어지면 나중 것을 지운다', async () => {
    await createThenLose();
    await rejoin();
    expect(publishedBodies().map((b: any) => b.action)).toEqual(['create']);
    const listener = jest.fn();
    ws.subscribeToMessages(listener);
    const created = (blockId: number) =>
      act(() => {
        mockClient.simulateSync({
          action: 'create',
          entity: 'timetableplaceblock',
          eventId: 'place_1',
          timeTablePlaceBlockDtos: [{ ...dto, blockId }],
        });
      });
    created(50);
    created(51);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(publishedBodies()[1]).toMatchObject({
      action: 'delete',
      timeTablePlaceBlockDtos: [{ blockId: 51, timeTableId: 9 }],
    });
  });

  const day = (date: string) => ({ timeTableId: null, date, planId: PLAN_A });
  const savedDays = (...timetables: any[]) =>
    jest
      .spyOn(axios, 'get')
      .mockResolvedValue({ data: { placeBlocks: [], timetables } });

  it('늘린 날짜가 서버에 이미 있으면 그 날짜를 이어 쓰고 없는 날짜만 보낸다', async () => {
    mount();
    await connectTo(PLAN_A);
    await rejoin();
    act(() => {
      ws.sendMessage('create', 'timetable', [
        day('2026-12-31'),
        day('2027-01-01'),
      ]);
    });
    lose();
    savedDays({ timeTableId: 9, date: '2026-12-31' });
    const listener = jest.fn();
    ws.subscribeToMessages(listener);
    await rejoin();
    expect(publishedBodies()).toHaveLength(1);
    expect(publishedBodies()[0].timeTableDtos).toEqual([day('2027-01-01')]);
    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'create',
        target: 'timetable',
        data: { timeTableDtos: [{ timeTableId: 9, date: '2026-12-31' }] },
      }),
    );
  });

  it('먼저 보낸 것과 다른 사람이 늘린 것이 둘 다 있으면 빈 쪽을 지운다', async () => {
    mount();
    await connectTo(PLAN_A);
    await rejoin();
    act(() => {
      ws.sendMessage('create', 'timetable', [day('2026-12-31')]);
    });
    lose();
    jest.spyOn(axios, 'get').mockResolvedValue({
      data: {
        placeBlocks: [{ blockId: 1, timeTableId: 12 }],
        timetables: [
          { timeTableId: 11, date: '2026-12-31' },
          { timeTableId: 12, date: '2026-12-31' },
        ],
      },
    });
    await rejoin();
    expect(publishedBodies()).toHaveLength(1);
    expect(publishedBodies()[0]).toMatchObject({
      action: 'delete',
      timeTableDtos: [{ timeTableId: 11, date: '2026-12-31' }],
    });
  });

  it('옮겨서 비는 날짜에 새로 만드는 날은 그대로 보낸다', async () => {
    mount();
    await connectTo(PLAN_A);
    await rejoin();
    act(() => mockClient.simulateSocketClose());
    act(() => {
      ws.sendMessage('create', 'timetable', [day('2026-12-30')]);
      ws.sendMessage('update', 'timetable', [
        { timeTableId: 9, date: '2026-12-29' },
      ]);
    });
    savedDays({ timeTableId: 9, date: '2026-12-30' });
    await rejoin();
    expect(publishedBodies().map((b: any) => b.action)).toEqual([
      'create',
      'update',
    ]);
  });

  it('다시 보낸 날짜가 두 번 만들어지면 나중 것을 지운다', async () => {
    mount();
    await connectTo(PLAN_A);
    await rejoin();
    act(() => {
      ws.sendMessage('create', 'timetable', [day('2026-12-31')], 'day-1');
    });
    lose();
    savedDays();
    await rejoin();
    [20, 21].forEach(timeTableId =>
      act(() => {
        mockClient.simulateSync({
          action: 'create',
          entity: 'timetable',
          eventId: 'day-1',
          timeTableDtos: [{ ...day('2026-12-31'), timeTableId }],
        });
      }),
    );
    expect(publishedBodies()[1]).toMatchObject({
      action: 'delete',
      entity: 'timetable',
      timeTableDtos: [{ timeTableId: 21 }],
    });
  });

  it('다른 사람이 늘린 날짜를 이어 쓴 뒤 먼저 보낸 것이 도착하면 지운다', async () => {
    mount();
    await connectTo(PLAN_A);
    await rejoin();
    act(() => {
      ws.sendMessage('create', 'timetable', [day('2026-12-31')], 'day-1');
    });
    lose();
    savedDays({ timeTableId: 9, date: '2026-12-31' });
    await rejoin();
    expect(publishedBodies()).toHaveLength(0);
    act(() => {
      mockClient.simulateSync({
        action: 'create',
        entity: 'timetable',
        eventId: 'day-1',
        timeTableDtos: [{ ...day('2026-12-31'), timeTableId: 21 }],
      });
    });
    expect(publishedBodies()[0]).toMatchObject({
      action: 'delete',
      timeTableDtos: [{ timeTableId: 21 }],
    });
  });

  it('끊긴 동안 쌓인 변경을 앞선 모습으로 돌리고 일정 이름은 남긴다', async () => {
    mount();
    await connectTo(PLAN_A);
    await rejoin();
    expect(ws.setUnsentEdits([])).toBe(false);
    act(() => mockClient.simulateSocketClose());
    send({ blockId: 1 });
    const before = ws.getUnsentEdits();
    act(() => {
      ws.sendMessage('update', 'plan', { planName: '새 이름' });
    });
    send({ blockId: 7 });
    expect(ws.setUnsentEdits(before)).toBe(true);
    await rejoin();
    expect(publishedBodies().map((b: any) => b.entity)).toEqual([
      'timetableplaceblock',
      'plan',
    ]);
  });

  it('끊긴 동안 한 번에 바꾼 것은 이어진 뒤에도 함께 되돌린다', async () => {
    mount();
    await connectTo(PLAN_A);
    await rejoin();
    act(() => mockClient.simulateSocketClose());
    send({ blockId: 1 });
    send({ blockId: 7 });
    // 다시 연결하려다 실패할 때마다 끊겼다는 신호가 온다.
    act(() => mockClient.simulateSocketClose());
    await rejoin();
    mockClient.publish.mockClear();
    act(() => ws.sendMessage('undo', 'history', null));
    expect(publishedBodies()).toEqual([{ action: 'undo' }, { action: 'undo' }]);
  });

  describe('되돌렸는데 서버에는 도착한 변경', () => {
    const update = (time: string) => ({
      blockId: 7,
      timeTableId: 9,
      blockStartTime: time,
    });
    const revertAll = (inverse?: any) => {
      const messages = ws.getUnsentEdits();
      ws.setUnsentEdits(
        [],
        messages.map(message => ({ message, inverse })),
      );
      return messages;
    };
    const savedBlocks = (...placeBlocks: any[]) =>
      jest.spyOn(axios, 'get').mockResolvedValue({ data: { placeBlocks } });
    const sent = () =>
      publishedBodies().map((b: any) => [
        b.action,
        b.timeTablePlaceBlockDtos[0],
      ]);
    const editThenLose = async () => {
      mount();
      await connectTo(PLAN_A);
      await rejoin();
      send(update('11:00:00'));
      lose();
    };

    it('이어질 때 이미 바뀌어 있으면 원래 값을 보낸다', async () => {
      await editThenLose();
      revertAll({ action: 'update', target: update('09:00:00') });
      savedBlocks(update('11:00'));
      await rejoin();
      expect(sent()).toEqual([['update', update('09:00:00')]]);
    });

    it('이어진 뒤에 도착하면 그때 원래 값을 보낸다', async () => {
      await editThenLose();
      const [message] = revertAll({
        action: 'update',
        target: update('09:00:00'),
      });
      savedBlocks(update('09:00'));
      await rejoin();
      expect(sent()).toEqual([]);
      const arrive = () =>
        act(() => {
          mockClient.simulateSync({
            action: 'update',
            entity: 'timetableplaceblock',
            eventId: message.eventId,
            timeTablePlaceBlockDtos: [update('11:00')],
          });
        });
      arrive();
      arrive();
      expect(sent()).toEqual([['update', update('09:00:00')]]);
    });

    it('지워져 있으면 이어서 고친 것까지 담아 다시 만든다', async () => {
      mount();
      await connectTo(PLAN_A);
      await rejoin();
      act(() =>
        ws.sendMessage('delete', 'timetableplaceblock', {
          blockId: 7,
          timeTableId: 9,
        }),
      );
      lose();
      revertAll({
        action: 'create',
        target: { ...update('09:00:00'), blockId: null, placeName: '장소' },
      });
      send(update('12:00:00'));
      savedBlocks();
      await rejoin();
      expect(sent()).toEqual([
        [
          'create',
          { ...update('12:00:00'), blockId: null, placeName: '장소' },
        ],
      ]);
    });

    const block = { blockId: 7, timeTableId: 9 };
    const restored = () => ({
      action: 'create',
      target: { ...update('09:00:00'), blockId: null },
    });
    const deleteAndRevert = async () => {
      act(() => ws.sendMessage('delete', 'timetableplaceblock', block));
      lose();
      revertAll(restored());
    };

    it('같은 장소를 여러 번 지웠다 되돌려도 한 번만 다시 만든다', async () => {
      mount();
      await connectTo(PLAN_A);
      await rejoin();
      await deleteAndRevert();
      savedBlocks(block);
      await rejoin();
      await deleteAndRevert();
      savedBlocks();
      await rejoin();
      expect(sent().map(([action]: any) => action)).toEqual(['create']);
    });

    it('되돌린 뒤 일부러 지운 장소는 되살리지 않는다', async () => {
      mount();
      await connectTo(PLAN_A);
      await rejoin();
      await deleteAndRevert();
      savedBlocks(block);
      await rejoin();
      act(() => ws.sendMessage('delete', 'timetableplaceblock', block));
      mockClient.publish.mockClear();
      act(() => mockClient.simulateSocketClose());
      savedBlocks();
      await rejoin();
      expect(sent()).toEqual([]);
    });

    it('새로 넣은 장소가 만들어져 있으면 지운다', async () => {
      await createThenLose();
      revertAll();
      savedBlocks({ ...dto, blockId: 50 });
      await rejoin();
      expect(sent()).toEqual([['delete', { blockId: 50, timeTableId: 9 }]]);
    });
  });

  it('화면을 떠나도 받았는지 확인될 때까지 끊지 않는다', async () => {
    mount();
    await connectTo(PLAN_A);
    await rejoin();
    send({ blockId: 1 });
    mockClient.hasUnconfirmed = true;
    act(() => {
      ws.leaveRoom();
      jest.advanceTimersByTime(3000);
    });
    expect(mockClient.deactivate).not.toHaveBeenCalled();
    mockClient.hasUnconfirmed = false;
    lose();
    act(() => {
      jest.advanceTimersByTime(60000);
    });
    expect(mockClient.deactivate).not.toHaveBeenCalled();
    await rejoin();
    expect(publishedBodies()).toHaveLength(1);
    act(() => {
      jest.advanceTimersByTime(3000);
    });
    expect(mockClient.deactivate).toHaveBeenCalled();
  });
});

describe('disconnect 시 큐 보존 (F-8)', () => {
  it('미전송분은 disconnect 후에도 남아 재연결 시 전송된다', async () => {
    mount();
    await connectTo(PLAN_A);

    act(() => {
      mockClient.simulateConnect();
    });
    send({ blockId: 42 });

    act(() => {
      ws.disconnect();
    });

    await connectTo(PLAN_A);
    act(() => {
      mockClient.simulateConnect();
      mockClient.simulatePresence([]);
    });
    await settle();

    const bodies = publishedBodies();
    expect(bodies).toHaveLength(1);
    expect(bodies[0].timeTablePlaceBlockDtos[0].blockId).toBe(42);
  });

  it('다른 plan으로 옮기면 이전 방의 큐는 버린다', async () => {
    mount();
    await connectTo(PLAN_A);

    act(() => {
      mockClient.simulateConnect();
    });
    send({ blockId: 99 });

    act(() => {
      ws.disconnect();
    });

    await connectTo(PLAN_B);
    act(() => {
      mockClient.simulateConnect();
      mockClient.simulatePresence([]);
    });

    expect(mockClient.publish).not.toHaveBeenCalled();
  });

  it('disconnect 뒤 도착한 지연 전송도 다른 plan으로 새지 않는다', async () => {
    mount();
    await connectTo(PLAN_A);

    act(() => {
      mockClient.simulateConnect();
      mockClient.simulatePresence([]);
    });

    // 편집 직후 화면을 빠져나가 disconnect가 먼저 실행된 상황.
    act(() => {
      ws.disconnect();
    });
    send({ blockId: 123 });

    await connectTo(PLAN_B);
    act(() => {
      mockClient.simulateConnect();
      mockClient.simulatePresence([]);
    });

    expect(
      publishedBodies().filter((b: any) => b.entity === 'timetableplaceblock'),
    ).toHaveLength(0);
  });

  it('disconnect 뒤 지연 전송은 같은 plan에 다시 들어가면 전송된다', async () => {
    mount();
    await connectTo(PLAN_A);

    act(() => {
      mockClient.simulateConnect();
      mockClient.simulatePresence([]);
    });

    act(() => {
      ws.disconnect();
    });
    send({ blockId: 321 });

    await connectTo(PLAN_A);
    act(() => {
      mockClient.simulateConnect();
      mockClient.simulatePresence([]);
    });
    await settle();

    const bodies = publishedBodies().filter(
      (b: any) => b.entity === 'timetableplaceblock',
    );
    expect(bodies).toHaveLength(1);
    expect(bodies[0].timeTablePlaceBlockDtos[0].blockId).toBe(321);
  });

  it('이전 plan의 지연 close가 새 plan의 준비 상태를 지우지 않는다', async () => {
    mount();
    await connectTo(PLAN_A);
    const oldClient = mockClients[0];
    act(() => {
      oldClient.simulateConnect();
      oldClient.simulatePresence([]);
    });

    await connectTo(PLAN_B);
    const newClient = mockClients[1];
    act(() => {
      newClient.simulateConnect();
      newClient.simulatePresence([]);
      oldClient.simulateSocketClose();
    });
    newClient.publish.mockClear();

    send({ blockId: 777 });

    expect(newClient.publish).toHaveBeenCalledTimes(1);
  });
});

describe('되돌리기 묶음', () => {
  const actions = () => publishedBodies().map((body: any) => body.action);
  const press = (action: 'undo' | 'redo') =>
    act(() => ws.sendMessage(action, 'history', null));

  it('한 동작에서 보낸 변경 수만큼 함께 되돌리고 다시 실행한다', async () => {
    mount();
    await connectTo(PLAN_A);
    act(() => {
      mockClient.simulateConnect();
      mockClient.simulatePresence([]);
    });

    send({ blockId: 1 });
    act(() => {
      jest.advanceTimersByTime(3000);
    });
    send({ blockId: 2 });
    send({ blockId: 3 });
    mockClient.publish.mockClear();

    press('undo');
    expect(actions()).toEqual(['undo', 'undo']);
    press('redo');
    expect(actions()).toEqual(['undo', 'undo', 'redo', 'redo']);
    press('undo');
    press('undo');
    expect(actions().slice(4)).toEqual(['undo', 'undo', 'undo']);
  });

  it('접속이 끊기면 서버 기록도 없어지므로 세어 둔 것을 비운다', async () => {
    mount();
    await connectTo(PLAN_A);
    act(() => {
      mockClient.simulateConnect();
      mockClient.simulatePresence([]);
    });
    send({ blockId: 1 });
    send({ blockId: 2 });

    act(() => {
      mockClient.simulateSocketClose();
      mockClient.simulateConnect();
      mockClient.simulatePresence([]);
    });
    mockClient.publish.mockClear();
    press('undo');

    expect(actions()).toEqual(['undo']);
  });
});
