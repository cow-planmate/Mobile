import AsyncStorage from '@react-native-async-storage/async-storage';
import { GUEST_DRAFT_KEY } from '../../../constants/storageKeys';
import type { FullPlanPayload } from '../../../api/trips';
import type { Day } from '../contexts/ItineraryContext';
import type { Place } from '../components/TimelineItem';
import { normalizeCategoryId } from './placeCategory';
import {
  DEFAULT_DAY_END,
  DEFAULT_DAY_START,
  formatDateLocal,
  parseLocalDate,
  timeToMinutes,
  toWireTime,
} from '../../../utils/timeUtils';

export interface GuestDraftDay {
  /** YYYY-MM-DD */
  date: string;
  startTime?: string;
  endTime?: string;
  places: Place[];
}

/** 로그인하지 않은 사람이 기기에서 짜는 일정. 기기에 하나만 둔다. */
export interface GuestDraft {
  version: 1;
  planName: string;
  destination: string;
  destinationId: number;
  adults: number;
  children: number;
  days: GuestDraftDay[];
  updatedAt: number;
}

interface CreateGuestDraftInput {
  destination: string;
  destinationId: number;
  startDate: Date;
  endDate: Date;
  adults: number;
  children: number;
  planName?: string;
}

const LAST_MINUTE = 23 * 60 + 59;

const toClock = (minutes: number): string =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}:00`;

/**
 * 서버는 같은 날 시작 시각이 같은 장소를 받지 않는다(편집 화면의 실시간 저장에는 없는 검사).
 * 하루가 가득 차면 편집기가 밀려난 장소를 같은 시각에 몰아 두므로, 저장할 때만 겹친
 * 시작 시각을 1분씩 비켜 놓는다. 끝 시각이 시작보다 앞서지 않게 함께 맞춘다.
 */
const spreadStartTimes = (places: Place[]) => {
  const used = new Set<number>();
  return places.map(place => {
    const startWire = toWireTime(place.startTime);
    const endWire = toWireTime(place.endTime);
    let start = timeToMinutes(startWire);
    let end = timeToMinutes(endWire);
    if (used.has(start)) {
      let next = start;
      while (next <= LAST_MINUTE && used.has(next)) next += 1;
      if (next > LAST_MINUTE) {
        next = start;
        while (next >= 0 && used.has(next)) next -= 1;
      }
      start = Math.max(next, 0);
      if (end < start) end = start;
      used.add(start);
      return { place, startWire: toClock(start), endWire: toClock(end) };
    }
    used.add(start);
    return { place, startWire, endWire };
  });
};

const BLOCK_CATEGORIES = ['ATTRACTION', 'ACCOMMODATION', 'RESTAURANT', 'FREE', 'SEARCH'];

export function createGuestDraft(input: CreateGuestDraftInput): GuestDraft {
  const days: GuestDraftDay[] = [];
  const cursor = new Date(input.startDate);
  cursor.setHours(0, 0, 0, 0);
  const end = new Date(input.endDate);
  end.setHours(0, 0, 0, 0);

  while (cursor.getTime() <= end.getTime()) {
    days.push({
      date: formatDateLocal(cursor),
      startTime: DEFAULT_DAY_START,
      endTime: DEFAULT_DAY_END,
      places: [],
    });
    cursor.setDate(cursor.getDate() + 1);
  }

  return {
    version: 1,
    planName: input.planName ?? input.destination,
    destination: input.destination,
    destinationId: input.destinationId,
    adults: input.adults,
    children: input.children,
    days,
    updatedAt: Date.now(),
  };
}

const isValidDraft = (value: unknown): value is GuestDraft => {
  const draft = value as GuestDraft | null;
  return (
    !!draft &&
    typeof draft === 'object' &&
    draft.version === 1 &&
    Array.isArray(draft.days) &&
    draft.days.every(
      day => typeof day?.date === 'string' && Array.isArray(day.places),
    )
  );
};

type GuestDraftListener = (draft: GuestDraft | null) => void;
const listeners = new Set<GuestDraftListener>();

/** 임시 일정이 저장되거나 지워질 때마다 알려 준다. 돌려준 함수를 부르면 그만 받는다. */
export function subscribeGuestDraft(listener: GuestDraftListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function saveGuestDraft(draft: GuestDraft): Promise<void> {
  const saved = { ...draft, updatedAt: Date.now() };
  await AsyncStorage.setItem(GUEST_DRAFT_KEY, JSON.stringify(saved));
  listeners.forEach(listener => listener(saved));
}

/** 저장된 것이 없거나 깨졌거나 버전이 다르면 null. 읽지 못해도 앱이 죽지 않게 한다. */
export async function loadGuestDraft(): Promise<GuestDraft | null> {
  try {
    const raw = await AsyncStorage.getItem(GUEST_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isValidDraft(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function clearGuestDraft(): Promise<void> {
  await AsyncStorage.removeItem(GUEST_DRAFT_KEY);
  listeners.forEach(listener => listener(null));
}

export const countDraftPlaces = (draft: GuestDraft): number =>
  draft.days.reduce((sum, day) => sum + day.places.length, 0);

export const draftToDays = (draft: GuestDraft): Day[] =>
  draft.days.map((day, index) => ({
    date: parseLocalDate(day.date),
    dayNumber: index + 1,
    startTime: day.startTime,
    endTime: day.endTime,
    places: day.places,
  }));

export const daysToDraftDays = (days: Day[]): GuestDraftDay[] =>
  days.map(day => ({
    date: formatDateLocal(day.date),
    startTime: day.startTime,
    endTime: day.endTime,
    places: day.places,
  }));

/** 로그인한 뒤 서버에 한 번에 저장할 때 쓰는 형식(POST /api/plan/full). */
export function toFullPlanPayload(draft: GuestDraft): FullPlanPayload {
  return {
    planFrame: {
      destinationId: draft.destinationId,
      adultCount: draft.adults,
      childCount: draft.children,
    },
    timetables: draft.days.map(day => ({
      date: day.date,
      timeTableStartTime: toWireTime(day.startTime ?? DEFAULT_DAY_START),
      timeTableEndTime: toWireTime(day.endTime ?? DEFAULT_DAY_END),
    })),
    timetablePlaceBlocks: draft.days.flatMap(day =>
      spreadStartTimes(day.places).map(({ place, startWire, endWire }) => ({
        date: day.date,
        blockCategory:
          BLOCK_CATEGORIES[normalizeCategoryId(place.categoryId, place.type)] ??
          'SEARCH',
        placeId: place.placeRefId || null,
        placeName: place.name,
        placeContentTypeId: place.contentTypeId || null,
        placeAddress: place.address,
        placeThumbnailUrl: place.imageUrl || null,
        placeCopyrightDivCd: place.copyrightDivCd || null,
        latitude: place.latitude,
        longitude: place.longitude,
        blockStartTime: startWire,
        blockEndTime: endWire,
        memo: place.memo || '',
      })),
    ),
  };
}
