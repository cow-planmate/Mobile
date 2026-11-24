import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  GuestDraft,
  clearGuestDraft,
  countDraftPlaces,
  createGuestDraft,
  daysToDraftDays,
  draftToDays,
  loadGuestDraft,
  saveGuestDraft,
  toFullPlanPayload,
} from '../guestDraft';
import type { Place } from '../../components/TimelineItem';

const mockStore = new Map<string, string>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn((key: string) => Promise.resolve(mockStore.get(key) ?? null)),
  setItem: jest.fn((key: string, value: string) => {
    mockStore.set(key, value);
    return Promise.resolve();
  }),
  removeItem: jest.fn((key: string) => {
    mockStore.delete(key);
    return Promise.resolve();
  }),
}));

const mockedStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;

const place = (overrides: Partial<Place> = {}): Place => ({
  id: 'temp_1',
  placeRefId: '126508',
  name: '경복궁',
  type: '관광지',
  categoryId: 0,
  startTime: '10:00',
  endTime: '12:00',
  address: '서울 종로구',
  imageUrl: 'https://img/a.jpg',
  latitude: 37.57,
  longitude: 126.97,
  memo: '표 미리 사기',
  contentTypeId: '12',
  copyrightDivCd: 'Type3',
  ...overrides,
});

const baseDraft = (): GuestDraft =>
  createGuestDraft({
    destination: '서울',
    destinationId: 1,
    startDate: new Date(2026, 11, 1),
    endDate: new Date(2026, 11, 3),
    adults: 2,
    children: 1,
  });

describe('guestDraft', () => {
  beforeEach(() => {
    mockStore.clear();
    jest.clearAllMocks();
  });

  it('기간의 날짜마다 빈 하루를 만들고 이름은 여행지로 시작한다', () => {
    const draft = baseDraft();
    expect(draft.version).toBe(1);
    expect(draft.planName).toBe('서울');
    expect(draft.days.map(d => d.date)).toEqual([
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
    ]);
    expect(draft.days.every(d => d.places.length === 0)).toBe(true);
    expect(draft.adults).toBe(2);
    expect(draft.children).toBe(1);
  });

  it('저장한 임시 일정을 그대로 읽고, 지운 뒤에는 null이다', async () => {
    const draft = baseDraft();
    draft.days[0].places = [place()];
    await saveGuestDraft(draft);

    await expect(loadGuestDraft()).resolves.toMatchObject({
      planName: '서울',
      days: [{ places: [{ name: '경복궁' }] }, {}, {}],
    });

    await clearGuestDraft();
    await expect(loadGuestDraft()).resolves.toBeNull();
  });

  it('저장된 것이 없으면 null이다', async () => {
    await expect(loadGuestDraft()).resolves.toBeNull();
  });

  it('JSON이 깨졌으면 null이고 앱이 죽지 않는다', async () => {
    mockStore.set('guestPlanDraft', '{not json');
    await expect(loadGuestDraft()).resolves.toBeNull();
  });

  it('버전이 다르거나 모양이 틀리면 null이다', async () => {
    mockStore.set('guestPlanDraft', JSON.stringify({ version: 2, days: [] }));
    await expect(loadGuestDraft()).resolves.toBeNull();
    mockStore.set('guestPlanDraft', JSON.stringify({ version: 1, days: 'x' }));
    await expect(loadGuestDraft()).resolves.toBeNull();
  });

  it('저장소를 읽지 못해도 null이다', async () => {
    mockedStorage.getItem.mockRejectedValueOnce(new Error('io'));
    await expect(loadGuestDraft()).resolves.toBeNull();
  });

  it('날짜 문자열과 Date를 오가며 장소를 보존한다', () => {
    const draft = baseDraft();
    draft.days[1].places = [place()];
    const days = draftToDays(draft);
    expect(days).toHaveLength(3);
    expect(days[0].dayNumber).toBe(1);
    expect(days[1].date.getFullYear()).toBe(2026);
    expect(days[1].date.getMonth()).toBe(11);
    expect(days[1].date.getDate()).toBe(2);
    expect(days[1].places[0].name).toBe('경복궁');
    expect(daysToDraftDays(days).map(d => d.date)).toEqual([
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
    ]);
  });

  it('담은 장소 수를 센다', () => {
    const draft = baseDraft();
    draft.days[0].places = [place(), place({ id: 'temp_2', startTime: '13:00', endTime: '14:00' })];
    draft.days[2].places = [place({ id: 'temp_3' })];
    expect(countDraftPlaces(draft)).toBe(3);
  });

  it('서버 저장 형식으로 바꾼다', () => {
    const draft = baseDraft();
    draft.days[0].startTime = '09:00:00';
    draft.days[0].endTime = '20:00:00';
    draft.days[0].places = [place()];
    draft.days[1].places = [
      place({
        id: 'temp_2',
        name: '직접 추가한 곳',
        type: '직접 추가',
        categoryId: 3,
        startTime: '22:00',
        endTime: '24:00',
        memo: undefined,
        imageUrl: '',
        placeRefId: undefined,
      }),
    ];

    const payload = toFullPlanPayload(draft);

    expect(payload.planFrame).toEqual({
      destinationId: 1,
      adultCount: 2,
      childCount: 1,
    });
    expect(payload.timetables).toEqual([
      { date: '2026-12-01', timeTableStartTime: '09:00:00', timeTableEndTime: '20:00:00' },
      { date: '2026-12-02', timeTableStartTime: '09:00:00', timeTableEndTime: '20:00:00' },
      { date: '2026-12-03', timeTableStartTime: '09:00:00', timeTableEndTime: '20:00:00' },
    ]);
    expect(payload.timetablePlaceBlocks).toEqual([
      {
        date: '2026-12-01',
        blockCategory: 'ATTRACTION',
        placeId: '126508',
        placeName: '경복궁',
        placeContentTypeId: '12',
        placeAddress: '서울 종로구',
        placeThumbnailUrl: 'https://img/a.jpg',
        placeCopyrightDivCd: 'Type3',
        latitude: 37.57,
        longitude: 126.97,
        blockStartTime: '10:00:00',
        blockEndTime: '12:00:00',
        memo: '표 미리 사기',
      },
      expect.objectContaining({
        date: '2026-12-02',
        blockCategory: 'FREE',
        placeName: '직접 추가한 곳',
        placeId: null,
        placeThumbnailUrl: null,
        blockStartTime: '22:00:00',
        blockEndTime: '23:59:00',
        memo: '',
      }),
    ]);
  });

  it('같은 날 시작 시각이 같은 장소가 있어도 서버가 받을 수 있게 시작 시각을 겹치지 않게 맞춘다', () => {
    const draft = baseDraft();
    draft.days[0].places = [
      place({ id: 'a', name: 'A', startTime: '19:45', endTime: '20:00' }),
      place({ id: 'b', name: 'B', startTime: '19:45', endTime: '20:00' }),
      place({ id: 'c', name: 'C', startTime: '19:45', endTime: '20:00' }),
    ];
    // 다른 날의 같은 시각은 겹치는 것이 아니다.
    draft.days[1].places = [place({ id: 'd', name: 'D', startTime: '19:45', endTime: '20:00' })];

    const blocks = toFullPlanPayload(draft).timetablePlaceBlocks;
    const keys = blocks.map((b: any) => `${b.date}|${b.blockStartTime}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(blocks[0].blockStartTime).toBe('19:45:00');
    expect(blocks[3].date).toBe('2026-12-02');
    expect(blocks[3].blockStartTime).toBe('19:45:00');
    blocks.forEach((b: any) => {
      expect(b.blockStartTime <= b.blockEndTime).toBe(true);
    });
  });

  it('하루의 끝(24:00)에 몰린 장소도 시작 시각이 겹치지 않는다', () => {
    const draft = baseDraft();
    draft.days[0].places = [
      place({ id: 'a', startTime: '23:45', endTime: '24:00' }),
      place({ id: 'b', startTime: '23:45', endTime: '24:00' }),
    ];
    const blocks = toFullPlanPayload(draft).timetablePlaceBlocks;
    expect(new Set(blocks.map((b: any) => b.blockStartTime)).size).toBe(2);
    blocks.forEach((b: any) => {
      expect(b.blockStartTime <= b.blockEndTime).toBe(true);
    });
  });
});
