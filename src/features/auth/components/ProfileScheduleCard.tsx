import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import CalendarPlus from 'lucide-react-native/dist/esm/icons/calendar-plus';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import { useChecklist } from '../../itinerary/hooks/useChecklistQueries';
import { normalize } from '../../../utils/normalize';
import { getPlanPeriodShort, getUpcomingRail } from '../utils/planRow';

export interface ScheduleCardPlan {
  planId: string;
  planName: string;
  startDate?: string;
  endDate?: string;
  isShared?: boolean;
}

/** 가로로 넘기는 카드는 너무 많으면 끝이 보이지 않으므로 가까운 일정만 올린다. */
const MAX_TILES = 10;

/** 일정 카드 한 장. D-day, 제목, 기간, 체크리스트 진행 막대 순이다. */
const PlanTile = React.memo(function PlanTile({
  plan,
  onPress,
}: {
  plan: ScheduleCardPlan;
  onPress: (plan: ScheduleCardPlan) => void;
}) {
  const rail = getUpcomingRail(plan.startDate);
  const period = getPlanPeriodShort(plan.startDate, plan.endDate);
  const { data: shared } = useChecklist(plan.planId, 'shared', false);
  const { data: personal } = useChecklist(plan.planId, 'personal', false);
  // 이 화면은 체크리스트를 새로 부르지 않는다. 불러온 적이 없으면 비었는지 알 수 없다.
  const isKnown = shared !== undefined && personal !== undefined;
  const items = [...(shared ?? []), ...(personal ?? [])];
  const done = items.filter(item => item.isChecked).length;
  const percent =
    items.length > 0 ? Math.round((done / items.length) * 100) : 0;

  return (
    <TouchableOpacity
      style={styles.tile}
      onPress={() => onPress(plan)}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={`${plan.planName}, ${rail.value}`}
    >
      <View style={styles.tileTop}>
        <Text style={styles.dday}>{rail.value}</Text>
        <View style={styles.tileTopSpacer} />
        {plan.isShared ? (
          <View style={styles.tag}>
            <Text style={styles.tagText}>초대</Text>
          </View>
        ) : null}
        <ChevronRight size={normalize(18)} color={'#9CA3AF'} strokeWidth={2} />
      </View>
      <View>
        <Text style={styles.tileTitle} numberOfLines={1}>
          {plan.planName}
        </Text>
        <Text style={styles.period} numberOfLines={1}>
          {period}
        </Text>
      </View>
      {items.length > 0 ? (
        <View
          style={styles.progress}
          accessible
          accessibilityLabel={`체크리스트 ${items.length}개 중 ${done}개 완료`}
        >
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${percent}%` }]} />
          </View>
          <Text style={styles.count}>{`${done}/${items.length}`}</Text>
        </View>
      ) : (
        <Text style={styles.noChecklist}>
          {isKnown ? '체크리스트가 비어 있어요' : ' '}
        </Text>
      )}
    </TouchableOpacity>
  );
});

/**
 * 프로필 첫 화면의 일정 카드.
 *
 * 예정된 일정을 가로로 넘기는 작은 카드로 보여 세로 자리를 적게 쓴다. 지난 일정과
 * 관리(제목 바꾸기·삭제)는 '전체 보기'로 여는 일정 화면이 맡는다.
 */
export default function ProfileScheduleCard({
  plans,
  onOpenAll,
  onOpenPlan,
  onCreate,
}: {
  /** 예정된 일정. 가까운 순으로 들어온다고 보고 앞에서부터 올린다. */
  plans: ScheduleCardPlan[];
  onOpenAll: () => void;
  onOpenPlan: (plan: ScheduleCardPlan) => void;
  onCreate: () => void;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Text style={styles.headTitle} accessibilityRole="header">
          일정
        </Text>
        <TouchableOpacity
          style={styles.headAction}
          onPress={onOpenAll}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="일정 전체 보기"
        >
          <Text style={styles.headActionText}>전체 보기</Text>
          <ChevronRight
            size={normalize(16)}
            color={'#6B7280'}
            strokeWidth={2}
          />
        </TouchableOpacity>
      </View>

      {plans.length > 0 ? (
        <View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tiles}
          >
            {plans.slice(0, MAX_TILES).map(plan => (
              <PlanTile key={plan.planId} plan={plan} onPress={onOpenPlan} />
            ))}
          </ScrollView>
          {/* 두 장 이상이면 오른쪽 끝을 배경색으로 흐려, 옆에 더 있다는 걸 알린다. */}
          {plans.length > 1 ? (
            <View style={styles.fade} pointerEvents="none">
              <Svg width="100%" height="100%">
                <Defs>
                  <LinearGradient id="tileFade" x1="0" y1="0" x2="1" y2="0">
                    <Stop offset="0" stopColor="#F1F3F5" stopOpacity="0" />
                    <Stop offset="1" stopColor="#F1F3F5" stopOpacity="1" />
                  </LinearGradient>
                </Defs>
                <Rect width="100%" height="100%" fill="url(#tileFade)" />
              </Svg>
            </View>
          ) : null}
        </View>
      ) : (
        <View style={styles.empty}>
          <CalendarPlus
            size={normalize(24)}
            color={'#6B7280'}
            strokeWidth={1.8}
          />
          <Text style={styles.emptyTitle}>예정된 여행 일정이 없어요</Text>
          <TouchableOpacity
            style={styles.createButton}
            onPress={onCreate}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="새 일정 만들기"
          >
            <Text style={styles.createButtonText}>새 일정 만들기</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // 가로 여백은 화면이 정한다. 카드와 같은 폭 안에서 목록이 잘려, 위아래 카드와 끝선이 맞는다.
  card: {},
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: normalize(44),
    marginTop: normalize(12),
    paddingHorizontal: normalize(4),
  },
  headTitle: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: '#4B5563',
  },
  headAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(2),
    minHeight: normalize(44),
    paddingLeft: normalize(8),
  },
  headActionText: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Medium',
    color: '#4B5563',
  },
  tiles: {
    gap: normalize(8),
  },
  fade: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: normalize(72),
  },
  tile: {
    width: normalize(200),
    height: normalize(148),
    justifyContent: 'space-between',
    paddingTop: normalize(14),
    paddingBottom: normalize(14),
    paddingLeft: normalize(14),
    paddingRight: normalize(10),
    borderRadius: normalize(16),
    backgroundColor: '#FFFFFF',
  },
  tileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    height: normalize(24),
    gap: normalize(6),
  },
  tileTopSpacer: {
    flex: 1,
  },
  dday: {
    fontSize: normalize(20),
    fontFamily: 'Pretendard-Bold',
    letterSpacing: -0.5,
    color: '#1A1A1A',
    fontVariant: ['tabular-nums'],
  },
  tag: {
    height: normalize(20),
    justifyContent: 'center',
    paddingHorizontal: normalize(8),
    borderRadius: normalize(6),
    backgroundColor: '#F1F3F5',
  },
  tagText: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Bold',
    color: '#4B5563',
  },
  tileTitle: {
    fontSize: normalize(15),
    lineHeight: normalize(22),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  period: {
    marginTop: normalize(2),
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
    fontVariant: ['tabular-nums'],
  },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
  },
  track: {
    flex: 1,
    height: normalize(6),
    borderRadius: normalize(3),
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: normalize(3),
    backgroundColor: '#374151',
  },
  count: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Bold',
    color: '#4B5563',
    fontVariant: ['tabular-nums'],
  },
  noChecklist: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Medium',
    color: '#4B5563',
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    height: normalize(156),
    padding: normalize(16),
    borderRadius: normalize(16),
    backgroundColor: '#FFFFFF',
  },
  emptyTitle: {
    marginTop: normalize(8),
    fontSize: normalize(16),
    lineHeight: normalize(24),
    fontFamily: 'Pretendard-Bold',
    letterSpacing: -0.3,
    color: '#1A1A1A',
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(6),
    height: normalize(44),
    marginTop: normalize(12),
    paddingHorizontal: normalize(18),
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
  },
  createButtonText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
});
