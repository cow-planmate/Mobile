import { useEffect } from 'react';
import { useAlert } from '../../../contexts/AlertContext';
import {
  clearGuestDraft,
  countDraftPlaces,
  loadGuestDraft,
} from '../../itinerary';
import type { AppStackParamList } from '../../../navigation/types';
import { parseLocalDate } from '../../../utils/timeUtils';

interface DraftNavigation {
  navigate: (
    screen: 'ItineraryEditor',
    params: AppStackParamList['ItineraryEditor'],
  ) => void;
}

// 앱을 켠 뒤 한 번만 묻는다. 홈 화면이 다시 만들어져도 같은 질문을 되풀이하지 않는다.
let promptedThisSession = false;

/** 테스트에서 앱을 새로 켠 것처럼 되돌린다. */
export const resetGuestDraftPromptSession = () => {
  promptedThisSession = false;
};

/**
 * 비회원이 기기에 두고 간 임시 일정이 있으면 이어서 할지 묻는다. 장소를 하나도
 * 담지 않은 일정은 이어 할 것이 없으므로 묻지 않는다.
 */
export function useGuestDraftPrompt(navigation: DraftNavigation) {
  const { showAlert } = useAlert();

  useEffect(() => {
    if (promptedThisSession) return;
    let cancelled = false;

    void loadGuestDraft().then(draft => {
      if (cancelled || promptedThisSession) return;
      promptedThisSession = true;
      if (!draft || countDraftPlaces(draft) === 0) return;

      const firstDay = draft.days[0]?.date;
      const lastDay = draft.days[draft.days.length - 1]?.date;
      showAlert({
        title: '작성하던 일정이 있어요',
        message: `${draft.destination}에서 갈 ${countDraftPlaces(
          draft,
        )}곳을 담아 뒀어요.`,
        buttons: [
          {
            text: '버리기',
            style: 'destructive',
            onPress: () => void clearGuestDraft(),
          },
          {
            text: '이어서 만들기',
            onPress: () =>
              navigation.navigate('ItineraryEditor', {
                isDraft: true,
                departure: 'SEOUL',
                destination: draft.destination,
                travelId: draft.destinationId,
                startDate: parseLocalDate(firstDay).toISOString(),
                endDate: parseLocalDate(lastDay).toISOString(),
                adults: draft.adults,
                children: draft.children,
              }),
          },
        ],
      });
    });

    return () => {
      cancelled = true;
    };
    // 홈 화면이 처음 뜰 때 한 번만 확인한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
