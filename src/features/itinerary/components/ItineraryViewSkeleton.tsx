import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Bone, Skeleton } from '../../../components/ui';
import { normalize } from '../../../utils/normalize';

const ROWS = 7;
const NAME_WIDTHS = ['52%', '68%', '60%'] as const;
const ADDRESS_WIDTHS = ['84%', '76%', '90%'] as const;

/** 일정 보기의 제목 줄 아래 모양. 도구, 날짜 탭, 날씨 줄, 시간표 순이다. */
export default function ItineraryViewSkeleton() {
  return (
    <Skeleton
      label="일정을 불러오는 중"
      delayMs={0}
      style={styles.container}
      contentStyle={styles.container}
    >
      <View style={styles.tools}>
        {[0, 1, 2].map(index => (
          <View key={index} style={styles.tool}>
            <Bone width={28} height={34} radius={6} />
          </View>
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
      <View style={styles.schedule}>
        {Array.from({ length: ROWS }, (_, index) => (
          <View key={index} style={styles.row}>
            <View style={styles.time}>
              <View style={styles.timeBar} />
            </View>
            <View style={styles.rail}>
              <View style={[styles.line, index === 0 && styles.lineFirst]} />
              <View style={styles.dotRing}>
                <View style={styles.dot} />
              </View>
            </View>
            <View style={styles.card}>
              <Bone width={40} height={40} radius={10} />
              <View style={styles.cardBody}>
                <Bone width={40} height={14} />
                <Bone width={NAME_WIDTHS[index % 3]} height={16} />
                <Bone width={ADDRESS_WIDTHS[index % 3]} height={12} />
              </View>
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
  schedule: {
    flex: 1,
    overflow: 'hidden',
    paddingTop: normalize(8),
    backgroundColor: '#F1F3F5',
  },
  // 실제 시간표(DaySchedule)와 같은 칸 너비를 쓴다.
  row: {
    flexDirection: 'row',
    marginHorizontal: normalize(16),
    marginBottom: normalize(8),
  },
  time: {
    width: normalize(50),
    paddingTop: normalize(11),
  },
  // 회색 바탕 위라 깜빡이는 조각 대신 한 단계 진한 회색을 쓴다.
  timeBar: {
    width: normalize(40),
    height: normalize(16),
    borderRadius: normalize(6),
    backgroundColor: '#E5E7EB',
  },
  rail: {
    width: normalize(22),
  },
  line: {
    position: 'absolute',
    left: normalize(10),
    top: 0,
    bottom: -normalize(8),
    width: 2,
    backgroundColor: '#E5E7EB',
  },
  lineFirst: {
    top: normalize(15),
  },
  dotRing: {
    position: 'absolute',
    left: normalize(2),
    top: normalize(10),
    width: normalize(18),
    height: normalize(18),
    borderRadius: normalize(9),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F3F5',
  },
  dot: {
    width: normalize(12),
    height: normalize(12),
    borderRadius: normalize(6),
    backgroundColor: '#E5E7EB',
  },
  card: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(10),
    height: normalize(83),
    padding: normalize(12),
    borderRadius: normalize(12),
    backgroundColor: '#FFFFFF',
  },
  cardBody: {
    flex: 1,
    gap: normalize(8),
  },
});
