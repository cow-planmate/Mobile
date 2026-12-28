import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Bone, Skeleton } from '../../../components/ui';
import { normalize } from '../../../utils/normalize';
import { SHEET_HANDLE_HEIGHT } from '../screens/ItineraryEditorScreen.styles';
import { SHEET_PEEK_HEIGHT } from './editor/sheetSnap';

const TOOLS = 5;
/** 15분 눈금. 네 칸마다 정각이다. */
const GRID_ROWS = 14;
const GRID_GAP = 34;
const GRID_TOP = 24;
const BLOCKS = [
  { top: GRID_TOP, name: '52%', address: '84%' },
  { top: GRID_TOP + GRID_GAP * 5, name: '64%', address: '76%' },
] as const;
const PLACES = [
  { name: '52%', address: '78%' },
  { name: '40%', address: '84%' },
  { name: '58%', address: '66%' },
] as const;

/** 일정 편집의 제목 줄 아래 모양. 도구, 날짜 탭, 날씨 줄, 시간표, 장소 시트 순이다. */
export default function ItineraryEditorSkeleton() {
  return (
    <Skeleton
      label="일정을 불러오는 중"
      delayMs={0}
      style={styles.container}
      contentStyle={styles.container}
    >
      <View style={styles.tools}>
        {Array.from({ length: TOOLS }, (_, index) => (
          <React.Fragment key={index}>
            <View style={styles.tool}>
              <Bone width={28} height={34} radius={6} />
            </View>
            {index === 0 && <View style={styles.toolDivider} />}
          </React.Fragment>
        ))}
      </View>
      <View style={styles.dayTabs}>
        {[0, 1, 2, 3].map(index => (
          <Bone key={index} width={108} height={36} radius={18} />
        ))}
      </View>
      <View style={styles.weather}>
        <Bone width={24} height={24} radius={12} />
        <Bone width={150} height={14} />
      </View>

      <View style={styles.timetable}>
        {Array.from({ length: GRID_ROWS }, (_, index) => (
          <View
            key={index}
            style={[
              styles.gridRow,
              { top: normalize(GRID_TOP + GRID_GAP * index - 6) },
            ]}
          >
            <View
              style={[styles.timeBar, index % 4 === 0 && styles.timeBarHour]}
            />
            <View style={styles.gridLine} />
          </View>
        ))}
        {BLOCKS.map(({ top, name, address }) => (
          <View key={top} style={[styles.block, { top: normalize(top) }]}>
            <Bone width={40} height={14} />
            <Bone width={name} height={16} />
            <Bone width={address} height={12} />
          </View>
        ))}
      </View>

      <View style={styles.sheet}>
        <View style={styles.grabber} />
        <View style={styles.categories}>
          <Bone width={60} height={32} radius={16} />
          <Bone width={48} height={32} radius={16} />
          <Bone width={48} height={32} radius={16} />
          <View style={styles.spacer} />
          <Bone width={88} height={32} radius={8} />
          <Bone width={61} height={32} radius={8} />
        </View>
        {PLACES.map(({ name, address }) => (
          <View key={name} style={styles.place}>
            <Bone width={53} height={53} radius={11} />
            <View style={styles.placeBody}>
              <Bone width={name} height={16} />
              <Bone width={address} height={12} />
            </View>
          </View>
        ))}
      </View>
    </Skeleton>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tools: {
    flexDirection: 'row',
    alignItems: 'center',
    height: normalize(44),
    marginTop: -normalize(6),
    paddingLeft: normalize(4),
  },
  tool: {
    width: normalize(48),
    alignItems: 'center',
  },
  toolDivider: {
    width: 1,
    height: normalize(20),
    marginHorizontal: normalize(4),
    backgroundColor: '#E5E7EB',
  },
  dayTabs: {
    flexDirection: 'row',
    gap: normalize(6),
    paddingTop: normalize(6),
    paddingLeft: normalize(16),
    overflow: 'hidden',
  },
  weather: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    height: normalize(40),
    paddingHorizontal: normalize(16),
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  timetable: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: '#F1F3F5',
  },
  gridRow: {
    position: 'absolute',
    left: normalize(12),
    right: normalize(15),
    height: normalize(12),
    flexDirection: 'row',
    alignItems: 'center',
  },
  // 회색 바탕 위라 깜빡이는 조각 대신 한 단계 진한 회색을 쓴다.
  timeBar: {
    width: normalize(26),
    height: normalize(12),
    borderRadius: normalize(6),
    backgroundColor: '#E5E7EB',
  },
  timeBarHour: {
    width: normalize(32),
  },
  gridLine: {
    position: 'absolute',
    left: normalize(48),
    right: 0,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  block: {
    position: 'absolute',
    left: normalize(60),
    right: normalize(15),
    height: normalize(GRID_GAP * 4),
    gap: normalize(10),
    paddingVertical: normalize(14),
    paddingHorizontal: normalize(16),
    borderRadius: normalize(12),
    backgroundColor: '#FFFFFF',
  },
  sheet: {
    // 다 불러온 뒤 처음 열리는 시트와 높이가 같아야 화면이 바뀔 때 움직이지 않는다.
    height: SHEET_HANDLE_HEIGHT + SHEET_PEEK_HEIGHT,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  grabber: {
    alignSelf: 'center',
    width: normalize(40),
    height: normalize(4),
    marginTop: normalize(8),
    marginBottom: normalize(48),
    borderRadius: normalize(2),
    backgroundColor: '#E5E7EB',
  },
  categories: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
    height: normalize(48),
    paddingHorizontal: normalize(14),
  },
  spacer: {
    flex: 1,
  },
  place: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(11),
    paddingVertical: normalize(6),
    paddingLeft: normalize(15),
    paddingRight: normalize(16),
  },
  placeBody: {
    flex: 1,
    gap: normalize(9),
  },
});
