import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  USER_PROFILE_QUERY_KEY,
  type UserProfile,
} from '../../../hooks/useUserProfile';
import { useAuthStore } from '../../../store/useAuthStore';
import type { AppStackParamList } from '../../../navigation/types';
import { formatPeriod } from '../utils/formatPeriod';

interface CreatedPlanNavigation {
  navigate: (
    screen: 'ItineraryView',
    params: AppStackParamList['ItineraryView'],
  ) => void;
  addListener: (event: 'focus', callback: () => void) => () => void;
}

interface CreatedPlanInfo {
  planId: string;
  destination: string;
  planName?: string;
  startDate: string;
  endDate: string;
}

/**
 * 방금 만든 일정을 홈에서 바로 다시 열 수 있게 기억한다. 앱을 끄거나 닫기를 누르면
 * 사라진다. 그사이 지웠거나 기간을 바꿨을 수 있어 홈으로 돌아올 때마다 맞춘다.
 */
export function useCreatedPlan(navigation: CreatedPlanNavigation) {
  const queryClient = useQueryClient();
  const isLoggedIn = useAuthStore(state => !!state.user);
  const [plan, setPlan] = useState<CreatedPlanInfo | null>(null);

  useEffect(() => {
    if (!isLoggedIn) setPlan(null);
  }, [isLoggedIn]);

  useEffect(
    () =>
      navigation.addListener('focus', () => {
        const plans = queryClient.getQueryData<UserProfile>(
          USER_PROFILE_QUERY_KEY,
        )?.myPlans;
        // 일정 목록을 아직 받은 적이 없으면 견줄 것이 없다.
        if (!plans) return;
        setPlan(current => {
          if (!current) return current;
          const saved = plans.find(item => item.planId === current.planId);
          if (!saved) return null;
          return {
            ...current,
            planName: saved.planName || current.planName,
            // 목록의 날짜는 2027.01.02 꼴로 온다.
            startDate: saved.startDate?.replace(/\./g, '-') || current.startDate,
            endDate: saved.endDate?.replace(/\./g, '-') || current.endDate,
          };
        });
      }),
    [navigation, queryClient],
  );

  const close = useCallback(() => setPlan(null), []);

  return {
    rememberCreatedPlan: setPlan as (next: CreatedPlanInfo) => void,
    createdPlan: plan
      ? {
          destination: plan.destination,
          dateText: formatPeriod(plan.startDate, plan.endDate),
          onOpen: () =>
            navigation.navigate('ItineraryView', {
              planId: plan.planId,
              tripName: plan.planName ?? plan.destination,
            }),
          onClose: close,
        }
      : null,
  };
}
