import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Bone, Skeleton } from '../../../components/ui';
import { tokens } from '../../../theme/tokens';
import { normalize } from '../../../utils/normalize';

/** 카드 머릿줄 한 칸(내 활동·내 취향·계정). */
function LabelBone({ width }: { width: number }) {
  return (
    <View style={styles.label}>
      <Bone width={width} height={14} />
    </View>
  );
}

/** 행 한 줄. 왼쪽 이름, 값이 있으면 오른쪽에 값. */
function RowBone({
  labelWidth,
  valueWidth,
}: {
  labelWidth: number;
  valueWidth?: number;
}) {
  return (
    <View style={styles.row}>
      <Bone width={labelWidth} height={16} />
      {valueWidth ? <Bone width={valueWidth} height={14} /> : null}
    </View>
  );
}

/** 일정 카드 안에서 옆으로 넘기는 작은 카드 한 장. */
function TileBone() {
  return (
    <View style={styles.tile}>
      <Bone width={52} height={20} />
      <Bone width="80%" height={16} />
      <Bone width="60%" height={12} />
      <Bone width="100%" height={6} radius={3} />
    </View>
  );
}

/**
 * 마이페이지 첫 화면의 뼈대. 실제 화면(회색 바탕 위 프로필·일정·활동·취향·계정 카드)과
 * 같은 순서·크기로 짠다. 위쪽 뒤로 가기 줄은 화면이 따로 그린다.
 */
export default function ProfileSkeleton() {
  return (
    <Skeleton
      label="프로필을 불러오는 중"
      style={styles.container}
      contentStyle={styles.content}
    >
      <View style={styles.card}>
        <View style={styles.head}>
          <Bone width={56} height={56} radius={28} />
          <View style={styles.nameBlock}>
            <Bone width={96} height={20} />
            <Bone width={150} height={14} />
          </View>
          <Bone width={28} height={14} />
        </View>
      </View>

      <View style={styles.scheduleCard}>
        <View style={styles.scheduleHead}>
          <Bone width={32} height={14} />
          <Bone width={64} height={14} />
        </View>
        <View style={styles.tiles}>
          <TileBone />
          <TileBone />
        </View>
      </View>

      <View style={styles.card}>
        <LabelBone width={48} />
        <RowBone labelWidth={84} />
        <RowBone labelWidth={52} />
        <RowBone labelWidth={72} />
        <RowBone labelWidth={72} />
      </View>

      <View style={styles.card}>
        <LabelBone width={48} />
        <RowBone labelWidth={44} valueWidth={56} />
        <RowBone labelWidth={32} valueWidth={44} />
        <RowBone labelWidth={32} valueWidth={64} />
      </View>
    </Skeleton>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: tokens.colors.pageGround,
  },
  // 뼈대 안쪽 묶음에 간격을 줘야 카드 사이가 벌어진다.
  content: {
    gap: normalize(10),
    paddingHorizontal: normalize(12),
    paddingTop: normalize(10),
  },
  // 실제 화면의 ProfileMenuCard와 같은 여백.
  card: {
    paddingHorizontal: normalize(18),
    paddingVertical: normalize(6),
    borderRadius: normalize(20),
    backgroundColor: tokens.colors.white,
  },
  // 실제 화면의 프로필 줄(editButton)과 같은 여백.
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(14),
    paddingVertical: normalize(12),
  },
  nameBlock: {
    flex: 1,
    gap: normalize(6),
  },
  label: {
    justifyContent: 'center',
    height: normalize(48),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: normalize(54),
  },
  scheduleCard: {
    paddingTop: normalize(6),
    paddingBottom: normalize(18),
    borderRadius: normalize(20),
    backgroundColor: tokens.colors.white,
  },
  scheduleHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: normalize(48),
    paddingHorizontal: normalize(18),
  },
  tiles: {
    flexDirection: 'row',
    gap: normalize(10),
    paddingHorizontal: normalize(18),
    overflow: 'hidden',
  },
  tile: {
    width: normalize(200),
    gap: normalize(10),
    padding: normalize(14),
    borderRadius: normalize(16),
    backgroundColor: tokens.colors.surface,
  },
});
