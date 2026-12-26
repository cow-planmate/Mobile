import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Bone, Skeleton } from '../../../components/ui';
import { normalize } from '../../../utils/normalize';

const PLAN_ROWS = 3;
const ACTIVITY_ROWS = 5;

/** 활동 줄 하나. 글은 분류, 제목, 날짜 순이고 댓글은 글 제목, 내용, 날짜 순이다. */
function ActivityRow({ variant }: { variant: 'post' | 'comment' }) {
  return (
    <View style={styles.activityRow}>
      <Bone width={variant === 'comment' ? '64%' : 36} height={12} />
      <Bone width="82%" height={16} />
      <Bone width={variant === 'comment' ? 60 : '50%'} height={12} />
    </View>
  );
}

/** 작성한 글·댓글 목록이 뜨는 자리에 넣는 줄 뼈대. */
export function ActivityRowsSkeleton({
  variant = 'post',
  count = ACTIVITY_ROWS,
}: {
  variant?: 'post' | 'comment';
  count?: number;
}) {
  return (
    <Skeleton label="활동을 불러오는 중">
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={index > 0 && styles.planDivider}>
          <ActivityRow variant={variant} />
        </View>
      ))}
    </Skeleton>
  );
}

/** 마이페이지 일정 페이지의 뼈대. 예정/지난 탭과 목록 순이다. */
export function ProfileTravelSkeleton() {
  return (
    <Skeleton label="여행 일정을 불러오는 중" style={styles.tab}>
      <View>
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

/** 마이페이지 내 활동 페이지의 뼈대. 탭 네 개와 목록 순이다. */
export function ProfileStoriesSkeleton() {
  return (
    <Skeleton label="커뮤니티 활동을 불러오는 중" style={styles.tab}>
      <View style={styles.lineTabs}>
        {[40, 40, 56, 28].map((width, index) => (
          <Bone key={index} width={width} height={16} />
        ))}
      </View>
      <View style={styles.planList}>
        {Array.from({ length: ACTIVITY_ROWS }, (_, index) => (
          <View key={index} style={index > 0 && styles.planDivider}>
            <ActivityRow variant="post" />
          </View>
        ))}
      </View>
    </Skeleton>
  );
}

const styles = StyleSheet.create({
  tab: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  lineTabs: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    height: normalize(49),
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  planList: {
    paddingHorizontal: normalize(16),
  },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(12),
    paddingVertical: normalize(16),
  },
  planDivider: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  planBody: {
    flex: 1,
    gap: normalize(6),
  },
  activityRow: {
    gap: normalize(8),
    paddingVertical: normalize(18),
  },
});
