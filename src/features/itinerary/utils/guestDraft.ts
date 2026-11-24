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

export async function saveGuestDraft(draft: GuestDraft): Promise<void> {
  await AsyncStorage.setItem(
    GUEST_DRAFT_KEY,
    JSON.stringify({ ...draft, updatedAt: Date.now() }),
  );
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
      day.places.map(place => ({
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
        blockStartTime: toWireTime(place.startTime),
        blockEndTime: toWireTime(place.endTime),
        memo: place.memo || '',
      })),
    ),
  };
}
