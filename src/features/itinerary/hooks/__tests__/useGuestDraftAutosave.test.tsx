import React from 'react';
import { AppState } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { useGuestDraftAutosave } from '../useGuestDraftAutosave';
import type { Day } from '../../contexts/ItineraryContext';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

const mockSave = jest.fn((_draft: unknown) => Promise.resolve());
jest.mock('../../utils/guestDraft', () => ({
  ...jest.requireActual('../../utils/guestDraft'),
  saveGuestDraft: (draft: unknown) => mockSave(draft),
}));

const meta = { destination: '서울', destinationId: 1, adults: 2, children: 0 };

const day = (placeNames: string[]): Day => ({
  date: new Date(2026, 11, 1),
  dayNumber: 1,
  startTime: '09:00:00',
  endTime: '20:00:00',
  places: placeNames.map((name, i) => ({
    id: `temp_${i}`,
    name,
    type: '관광지',
    categoryId: 0,
    startTime: '10:00',
    endTime: '11:00',
    address: '',
    imageUrl: '',
    latitude: 0,
    longitude: 0,
  })),
});

let latest: {
  flush: () => Promise<void>;
  suspend: () => void;
  resume: () => void;
};
const Probe = ({
  enabled = true,
  days,
  planName = '서울',
}: {
  enabled?: boolean;
  days: Day[];
  planName?: string;
}) => {
  latest = useGuestDraftAutosave({ enabled, days, planName, meta });
  return null;
};

const lastSavedPlaceNames = () =>
  (mockSave.mock.calls[mockSave.mock.calls.length - 1][0] as any).days[0].places.map(
    (p: { name: string }) => p.name,
  );

describe('useGuestDraftAutosave', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockSave.mockClear();
  });
  afterEach(() => jest.useRealTimers());

  it('바꾼 뒤 1초가 지나면 한 번 저장한다', async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<Probe days={[day([])]} />);
    });
    await act(async () => {
      jest.advanceTimersByTime(999);
    });
    expect(mockSave).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(mockSave).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });

  it('연속으로 바꾸면 마지막 값만 한 번 저장한다', async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<Probe days={[day(['A'])]} />);
    });
    await act(async () => {
      jest.advanceTimersByTime(600);
    });
    await act(async () => {
      tree.update(<Probe days={[day(['A', 'B'])]} />);
    });
    await act(async () => {
      jest.advanceTimersByTime(600);
    });
    expect(mockSave).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(400);
    });
    expect(mockSave).toHaveBeenCalledTimes(1);
    expect(lastSavedPlaceNames()).toEqual(['A', 'B']);
    act(() => tree.unmount());
  });

  it('flush는 기다리지 않고 바로 저장한다', async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<Probe days={[day(['A'])]} />);
    });
    await act(async () => {
      await latest.flush();
    });
    expect(mockSave).toHaveBeenCalledTimes(1);
    await act(async () => {
      jest.advanceTimersByTime(2000);
    });
    expect(mockSave).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });

  it('화면을 나가기 직전 1초 안의 변경도 저장한다', async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<Probe days={[day(['A'])]} />);
    });
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    mockSave.mockClear();
    await act(async () => {
      tree.update(<Probe days={[day(['A', 'B'])]} />);
    });
    await act(async () => {
      tree.unmount();
    });
    expect(mockSave).toHaveBeenCalledTimes(1);
    expect(lastSavedPlaceNames()).toEqual(['A', 'B']);
  });

  it('꺼져 있으면 저장하지 않는다', async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<Probe enabled={false} days={[day(['A'])]} />);
    });
    await act(async () => {
      jest.advanceTimersByTime(3000);
      await latest.flush();
    });
    await act(async () => {
      tree.unmount();
    });
    expect(mockSave).not.toHaveBeenCalled();
  });

  it('날짜가 하나도 없으면(아직 불러오는 중) 저장하지 않는다', async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<Probe days={[]} />);
    });
    await act(async () => {
      jest.advanceTimersByTime(3000);
      await latest.flush();
    });
    expect(mockSave).not.toHaveBeenCalled();
    act(() => tree.unmount());
  });

  it('중단하면 대기 중이던 변경과 이후 변경, 화면을 나갈 때의 저장을 모두 하지 않는다', async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<Probe days={[day(['A'])]} />);
    });
    act(() => latest.suspend());
    await act(async () => {
      tree.update(<Probe days={[day(['A', 'B'])]} />);
    });
    await act(async () => {
      jest.advanceTimersByTime(3000);
      await latest.flush();
    });
    await act(async () => {
      tree.unmount();
    });
    expect(mockSave).not.toHaveBeenCalled();
  });

  it('다시 시작하면 그 뒤의 변경부터 저장한다', async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<Probe days={[day(['A'])]} />);
    });
    act(() => latest.suspend());
    act(() => latest.resume());
    await act(async () => {
      tree.update(<Probe days={[day(['A', 'B'])]} />);
    });
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(mockSave).toHaveBeenCalledTimes(1);
    expect(lastSavedPlaceNames()).toEqual(['A', 'B']);
    act(() => tree.unmount());
  });

  it('앱이 백그라운드로 가면 기다리지 않고 바로 저장한다', async () => {
    let listener: ((state: string) => void) | undefined;
    const remove = jest.fn();
    jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation(((_event: string, handler: (state: string) => void) => {
        listener = handler;
        return { remove };
      }) as never);

    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<Probe days={[day(['A'])]} />);
    });
    expect(mockSave).not.toHaveBeenCalled();
    await act(async () => {
      listener?.('background');
    });
    expect(mockSave).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
    expect(remove).toHaveBeenCalled();
    jest.restoreAllMocks();
  });

  it('저장에 실패한 변경은 버리지 않고 다음 기회에 다시 저장한다', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    mockSave.mockRejectedValueOnce(new Error('공간 부족'));
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<Probe days={[day(['A'])]} />);
    });
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(mockSave).toHaveBeenCalledTimes(1);
    await act(async () => {
      await latest.flush();
    });
    expect(mockSave).toHaveBeenCalledTimes(2);
    expect(lastSavedPlaceNames()).toEqual(['A']);
    act(() => tree.unmount());
    warn.mockRestore();
  });
});
