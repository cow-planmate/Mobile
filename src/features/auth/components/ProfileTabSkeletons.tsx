import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Bone, Skeleton } from '../../../components/ui';
import { tokens } from '../../../theme/tokens';
import { normalize } from '../../../utils/normalize';

const PLAN_ROWS = 3;
const ACTIVITY_ROWS = 3;

/** 활동 줄 하나. 글은 분류·날짜, 제목, 반응 수 순이고 댓글은 글 제목, 내용, 날짜 순이다. */
function ActivityRow({ variant }: { variant: 'post' | 'comment' }) {
  if (variant === 'comment') {
    return (
      <View style={styles.activityRow}>
        <Bone width="70%" height={14} />
        <Bone width="92%" height={11} />
        <Bone width={60} height={10} />
      </View>
    );
  }
  return (
    <View style={styles.activityRow}>
      <View style={styles.activityMeta}>
        <Bone width={28} height={10} />
        <Bone width={52} height={10} />
      </View>
      <Bone width="82%" height={14} />
      <Bone width={64} height={10} />
    </View>
  );
}

/** 작성한 글·댓글 목록이 뜨는 자리(카드 안쪽)에 넣는 줄 뼈대. */
export function ActivityRowsSkeleton({
  variant = 'post',
  count = ACTIVITY_ROWS,
}: {
  variant?: 'post' | 'comment';
  count?: number;
}) {
  return (
    <Skeleton label="활동을 불러오는 중" contentStyle={styles.rows}>
      {Array.from({ length: count }, (_, index) => (
        <ActivityRow key={index} variant={variant} />
      ))}
    </Skeleton>
  );
}

/** 마이페이지 일정 페이지의 뼈대. 관리 단추, 예정/지난 탭, 한 장의 흰 목록 순이다. */
export function ProfileTravelSkeleton() {
  return (
    <Skeleton label="여행 일정을 불러오는 중" style={styles.tab}>
      <View style={styles.travelBody}>
        <View style={styles.manageRow}>
          <Bone width={86} height={36} radius={18} />
        </View>

        <View style={styles.lineTabs}>
          <Bone width={86} height={16} />
          <Bone width={76} height={16} />
        </View>

        <View style={styles.planList}>
          {Array.from({ length: PLAN_ROWS }, (_, index) => (
            <View
              key={index}
              style={[styles.planRow, index > 0 && styles.planDivider]}
            >
              <Bone width={60} height={60} radius={14} />
              <View style={styles.planBody}>
                <Bone width={64} height={12} />
                <Bone width={130} height={17} />
                <Bone width={110} height={13} />
              </View>
            </View>
          ))}
        </View>
      </View>
    </Skeleton>
  );
}

/** 마이페이지 내 활동 페이지의 뼈대. 나의 여행기 카드와 게시글 활동 카드 두 덩어리다. */
export function ProfileStoriesSkeleton() {
  const block = (titleWidth: number, key: string) => (
    <View key={key} style={styles.card}>
      <Bone width={titleWidth} height={18} />
      <Bone width="100%" height={41} radius={13} style={styles.segment} />
      <View style={styles.cardBody}>
        {Array.from({ length: ACTIVITY_ROWS - 1 }, (_, index) => (
          <ActivityRow key={index} variant="post" />
        ))}
      </View>
    </View>
  );

  return (
    <Skeleton
      label="커뮤니티 활동을 불러오는 중"
      style={styles.stories}
      contentStyle={styles.storiesContent}
    >
      {block(84, 'logs')}
      {block(100, 'community')}
    </Skeleton>
  );
}

const styles = StyleSheet.create({
  tab: {
    flex: 1,
    paddingHorizontal: normalize(12),
    backgroundColor: tokens.colors.pageGround,
  },
  stories: {
    flex: 1,
    backgroundColor: tokens.colors.pageGround,
  },
  storiesContent: {
    gap: normalize(10),
    paddingHorizontal: normalize(12),
    paddingTop: normalize(10),
  },
  travelBody: {
    paddingHorizontal: normalize(4),
  },
  manageRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: normalize(4),
    paddingVertical: normalize(8),
  },
  lineTabs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(18),
    height: normalize(44),
    paddingHorizontal: normalize(8),
  },
  planList: {
    marginTop: normalize(12),
    paddingHorizontal: normalize(16),
    borderRadius: normalize(16),
    backgroundColor: tokens.colors.white,
  },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(12),
    paddingVertical: normalize(16),
  },
  planDivider: {
    borderTopWidth: 1,
    borderTopColor: tokens.colors.borderLight,
  },
  planBody: {
    flex: 1,
    gap: normalize(6),
  },
  // 실제 활동 카드와 같은 여백.
  card: {
    padding: normalize(18),
    borderRadius: normalize(20),
    backgroundColor: tokens.colors.white,
  },
  segment: {
    marginTop: normalize(12),
  },
  cardBody: {
    gap: normalize(8),
    marginTop: normalize(12),
  },
  rows: {
    gap: normalize(8),
  },
  // 실제 활동 줄은 옅은 회색 상자다.
  activityRow: {
    gap: normalize(6),
    padding: normalize(14),
    borderRadius: normalize(14),
    backgroundColor: tokens.colors.surface,
  },
  activityMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
  },
});
