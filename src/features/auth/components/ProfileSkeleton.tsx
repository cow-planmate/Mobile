import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Bone, Skeleton } from '../../../components/ui';
import { normalize } from '../../../utils/normalize';

/** 카드 위에 놓이는 구역 이름(내 활동·내 취향). */
function TitleBone({ width }: { width: number }) {
  return (
    <View style={styles.title}>
      <Bone width={width} height={14} />
    </View>
  );
}

/** 행 한 줄. 왼쪽 아이콘과 이름, 값이 있으면 오른쪽에 값. */
function RowBone({
  labelWidth,
  valueWidth,
  isLast = false,
}: {
  labelWidth: number;
  valueWidth?: number;
  isLast?: boolean;
}) {
  return (
    <View style={styles.row}>
      <Bone width={20} height={20} />
      <Bone width={labelWidth} height={15} />
      <View style={styles.spacer} />
      {valueWidth ? <Bone width={valueWidth} height={14} /> : null}
      {isLast ? null : <View style={styles.divider} />}
    </View>
  );
}

/** 옆으로 넘기는 일정 카드 한 장. */
function TileBone() {
  return (
    <View style={styles.tile}>
      <Bone width={56} height={20} />
      <View style={styles.tileTexts}>
        <Bone width="60%" height={15} />
        <Bone width="80%" height={13} />
      </View>
      <Bone width="70%" height={12} />
    </View>
  );
}

/**
 * 마이페이지 첫 화면의 뼈대. 실제 화면(회색 바탕 위 프로필·일정·활동·취향)과
 * 같은 순서·크기로 짜서, 다 불러왔을 때 자리가 움직이지 않게 한다.
 * 위쪽 뒤로 가기 줄은 화면이 따로 그린다.
 */
export default function ProfileSkeleton() {
  return (
    <Skeleton
      label="프로필을 불러오는 중"
      style={styles.container}
      contentStyle={styles.content}
    >
      <View style={styles.profile}>
        <Bone width={56} height={56} radius={28} />
        <View style={styles.nameBlock}>
          <Bone width={96} height={18} />
          <Bone width={150} height={13} />
        </View>
        <Bone width={28} height={13} />
      </View>

      <View style={styles.scheduleHead}>
        <Bone width={28} height={14} />
        <Bone width={64} height={13} />
      </View>
      <View style={styles.tiles}>
        <TileBone />
        <TileBone />
      </View>

      <TitleBone width={44} />
      <View style={styles.card}>
        <RowBone labelWidth={84} />
        <RowBone labelWidth={44} />
        <RowBone labelWidth={74} />
        <RowBone labelWidth={60} isLast />
      </View>

      <TitleBone width={44} />
      <View style={styles.card}>
        <RowBone labelWidth={44} valueWidth={44} />
        <RowBone labelWidth={30} valueWidth={30} />
        <RowBone labelWidth={30} valueWidth={44} isLast />
      </View>
    </Skeleton>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: '#F1F3F5',
  },
  content: {
    paddingHorizontal: normalize(16),
  },
  // 실제 화면의 프로필 줄(editButton)과 같은 여백.
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(14),
    marginTop: normalize(8),
    paddingVertical: normalize(14),
    paddingLeft: normalize(16),
    paddingRight: normalize(12),
    borderRadius: normalize(16),
    backgroundColor: '#FFFFFF',
  },
  nameBlock: {
    flex: 1,
    gap: normalize(8),
  },
  // 실제 화면의 ProfileScheduleCard와 같은 여백.
  scheduleHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: normalize(44),
    marginTop: normalize(12),
    paddingHorizontal: normalize(4),
  },
  tiles: {
    flexDirection: 'row',
    gap: normalize(8),
    overflow: 'hidden',
  },
  tile: {
    width: normalize(200),
    height: normalize(148),
    flexShrink: 0,
    justifyContent: 'space-between',
    padding: normalize(14),
    borderRadius: normalize(16),
    backgroundColor: '#FFFFFF',
  },
  tileTexts: {
    gap: normalize(8),
  },
  // 실제 화면의 ProfileMenuCard와 같은 여백.
  title: {
    height: normalize(32),
    justifyContent: 'center',
    marginTop: normalize(20),
    marginBottom: normalize(6),
    paddingHorizontal: normalize(4),
  },
  card: {
    borderRadius: normalize(16),
    backgroundColor: '#FFFFFF',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(12),
    height: normalize(52),
    paddingHorizontal: normalize(16),
  },
  spacer: {
    flex: 1,
  },
  divider: {
    position: 'absolute',
    left: normalize(16),
    right: normalize(16),
    bottom: 0,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
});
