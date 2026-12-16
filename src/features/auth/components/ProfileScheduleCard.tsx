import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import CalendarPlus from 'lucide-react-native/dist/esm/icons/calendar-plus';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import Plus from 'lucide-react-native/dist/esm/icons/plus';
import { useChecklist } from '../../itinerary/hooks/useChecklistQueries';
import { tokens } from '../../../theme/tokens';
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
        {plan.isShared ? (
          <View style={styles.tag}>
            <Text style={styles.tagText}>초대</Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.tileTitle} numberOfLines={2}>
        {plan.planName}
      </Text>
      <Text style={styles.period} numberOfLines={1}>
        {period}
      </Text>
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
            color={tokens.colors.textMuted}
            strokeWidth={2}
          />
        </TouchableOpacity>
      </View>

      {plans.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tiles}
        >
          {plans.slice(0, MAX_TILES).map(plan => (
            <PlanTile key={plan.planId} plan={plan} onPress={onOpenPlan} />
          ))}
        </ScrollView>
      ) : (
        <View style={styles.empty}>
          <CalendarPlus
            size={normalize(26)}
            color={tokens.colors.textTertiary}
            strokeWidth={1.8}
          />
          <Text style={styles.emptyTitle}>예정된 여행 일정이 없어요</Text>
          <Text style={styles.emptyDescription}>
            새로운 여행을 계획하고 일정을 만들어보세요.
          </Text>
          <TouchableOpacity
            style={styles.createButton}
            onPress={onCreate}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="새로운 여행 계획하기"
          >
            <Plus
              size={normalize(13)}
              color={tokens.colors.white}
              strokeWidth={2.4}
            />
            <Text style={styles.createButtonText}>새로운 여행 계획하기</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // 카드 안쪽 여백은 머릿줄에만 두고, 가로 카드 줄은 가장자리까지 넘어가게 한다.
  // 바깥 흰 카드를 없애고 일정 카드를 회색 바탕 위에 바로 얹는다.
  // 흰 카드 안에 회색 카드가 또 들어 있던 이중 상자를 푼다.
  card: {
    paddingTop: normalize(6),
    paddingBottom: normalize(4),
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: normalize(44),
    paddingTop: normalize(4),
    paddingHorizontal: normalize(18),
  },
  headTitle: {
    fontSize: normalize(15),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.textLabel,
  },
  headAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(2),
    minHeight: normalize(44),
    paddingLeft: normalize(8),
  },
  headActionText: {
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.medium,
    color: tokens.colors.textMuted,
  },
  tiles: {
    gap: normalize(10),
    paddingHorizontal: normalize(18),
    paddingTop: normalize(4),
  },
  tile: {
    width: normalize(200),
    gap: normalize(6),
    padding: normalize(14),
    borderRadius: normalize(20),
    backgroundColor: tokens.colors.white,
  },
  tileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dday: {
    fontSize: normalize(tokens.fontSize.l),
    fontFamily: tokens.fontFamily.bold,
    letterSpacing: -0.4,
    color: tokens.colors.primary,
    fontVariant: ['tabular-nums'],
  },
  tag: {
    paddingHorizontal: normalize(6),
    paddingVertical: normalize(2),
    borderRadius: tokens.radius.xs,
    backgroundColor: tokens.tones.primary.bg,
  },
  tagText: {
    fontSize: normalize(11),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.tones.primary.fg,
  },
  // 제목이 한 줄이어도 아래 정보가 같은 자리에 오도록 두 줄 높이를 잡아 둔다.
  tileTitle: {
    height: normalize(44),
    fontSize: normalize(tokens.fontSize.m),
    fontFamily: tokens.fontFamily.semibold,
    lineHeight: normalize(22),
    letterSpacing: -0.3,
    color: tokens.colors.text,
  },
  period: {
    fontSize: normalize(tokens.fontSize.xs),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textMuted,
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
    backgroundColor: tokens.colors.border,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: normalize(3),
    backgroundColor: tokens.colors.primary,
  },
  count: {
    fontSize: normalize(tokens.fontSize.xs),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.primary,
    fontVariant: ['tabular-nums'],
  },
  empty: {
    alignItems: 'center',
    gap: normalize(6),
    marginHorizontal: normalize(18),
    paddingHorizontal: normalize(18),
    paddingVertical: normalize(20),
    borderRadius: normalize(20),
    backgroundColor: tokens.colors.white,
  },
  emptyTitle: {
    marginTop: normalize(4),
    fontSize: normalize(14.5),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.text,
  },
  emptyDescription: {
    marginBottom: normalize(4),
    fontSize: normalize(12),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textTertiary,
    textAlign: 'center',
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(6),
    paddingHorizontal: normalize(18),
    paddingVertical: normalize(9.5),
    borderRadius: normalize(10),
    backgroundColor: tokens.colors.primary,
  },
  createButtonText: {
    fontSize: normalize(13),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.white,
  },
});
