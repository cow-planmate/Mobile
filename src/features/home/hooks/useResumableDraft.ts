import { useEffect, useState } from 'react';
import { useAlert } from '../../../contexts/AlertContext';
import {
  clearGuestDraft,
  countDraftPlaces,
  loadGuestDraft,
  subscribeGuestDraft,
  type GuestDraft,
} from '../../itinerary';
import type { AppStackParamList } from '../../../navigation/types';
import { parseLocalDate } from '../../../utils/timeUtils';

interface DraftNavigation {
  navigate: (
    screen: 'ItineraryEditor',
    params: AppStackParamList['ItineraryEditor'],
  ) => void;
}

export interface ResumableDraft {
  destination: string;
  placeCount: number;
  onResume: () => void;
  onDiscard: () => void;
}

/**
 * 기기에 두고 간 임시 일정으로 돌아갈 수 있게 한다. 편집 화면이 저장하거나 지우면
 * 바로 따라 바뀐다. 장소를 하나도 담지 않은 일정은 이어 할 것이 없으므로 null이다.
 */
export function useResumableDraft(
  navigation: DraftNavigation,
): ResumableDraft | null {
  const { showAlert } = useAlert();
  const [draft, setDraft] = useState<GuestDraft | null>(null);

  useEffect(() => {
    let isStale = false;
    const unsubscribe = subscribeGuestDraft(next => {
      // 읽는 사이에 저장되거나 지워졌으면 늦게 온 옛 값을 쓰지 않는다.
      isStale = true;
      setDraft(next);
    });
    void loadGuestDraft().then(saved => {
      if (!isStale) setDraft(saved);
    });
    return () => {
      isStale = true;
      unsubscribe();
    };
  }, []);

  const placeCount = draft ? countDraftPlaces(draft) : 0;
  if (!draft || placeCount === 0) return null;

  return {
    destination: draft.destination,
    placeCount,
    onResume: () =>
      navigation.navigate('ItineraryEditor', {
        isDraft: true,
        departure: 'SEOUL',
        destination: draft.destination,
        travelId: draft.destinationId,
        startDate: parseLocalDate(draft.days[0].date).toISOString(),
        endDate: parseLocalDate(
          draft.days[draft.days.length - 1].date,
        ).toISOString(),
        adults: draft.adults,
        children: draft.children,
      }),
    onDiscard: () =>
      showAlert({
        title: '작성하던 일정을 버릴까요?',
        message: `담아 둔 ${placeCount}곳도 함께 사라져요.`,
        buttons: [
          { text: '취소', style: 'cancel' },
          {
            text: '버리기',
            style: 'destructive',
            onPress: () => void clearGuestDraft(),
          },
        ],
      }),
  };
}
