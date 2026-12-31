import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Touch from '../../../components/ui/Touch';
import ExternalLink from 'lucide-react-native/dist/esm/icons/external-link';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import FallbackImage from '../../../components/common/FallbackImage';
import { keepWords } from '../../../utils/keepWords';
import { normalize } from '../../../utils/normalize';
import { useTextScale } from '../../../utils/textScale';
import { toSecureImageUrl } from '../../../utils/imageUrl';
import { openExternalUrl } from '../../../utils/externalLink';
import { Place } from './TimelineItem';
import { CATEGORY_COLORS } from './TimelineItem.styles';
import DaySchedule from './DaySchedule';

/** 일정 편집·보기 화면의 갈래 이름과 같다. */
const CATEGORY_LABEL: Record<number, string> = {
  0: '관광지',
  1: '숙소',
  2: '식당',
  3: '직접 추가',
  4: '기타',
};

export const categoryLabel = (categoryId: number, fallback?: string) =>
  CATEGORY_LABEL[categoryId] ?? fallback ?? CATEGORY_LABEL[4];

/** 시각 목록 한 줄이 필요로 하는 값. 완성 화면과 여행기가 같은 모양을 쓰도록 추린다. */
export type ScheduleEntry = {
  key: string;
  startTime: string;
  endTime?: string;
  categoryId: number;
  categoryName: string;
  name: string;
  subtitle?: string;
  memo?: string;
  photoUrl?: string;
  contentId?: string;
  /** 여러 날을 한 번에 볼 때 며칠차인지. 날이 바뀌는 자리에 한 번 적힌다. */
  badge?: string;
  /** 카카오맵으로 넘길 주소. 없으면 넘길 길이 없는 곳이다. */
  mapUrl?: string;
};

const ScheduleRow = React.memo(function ScheduleRow({
  entry,
  isFirst,
  onPress,
  onShowDetail,
}: {
  entry: ScheduleEntry;
  /** 첫 줄은 점 위로 이음줄이 올라가지 않는다. */
  isFirst: boolean;
  onPress?: () => void;
  onShowDetail?: () => void;
}) {
  const timeColumnWidth = TIME_COLUMN * useTextScale();
  const colors = CATEGORY_COLORS[entry.categoryId as keyof typeof CATEGORY_COLORS];
  const memo = entry.memo?.trim();
  const photo = toSecureImageUrl(entry.photoUrl);
  const canShowDetail = !!entry.contentId && !!onShowDetail;
  const press = onPress ?? (canShowDetail ? onShowDetail : undefined);

  return (
    <Touch
      style={styles.row}
      onPress={press}
      disabled={!press}
      accessibilityRole={press ? 'button' : undefined}
      accessibilityLabel={`${entry.startTime} ${entry.name}`}
      accessibilityHint={canShowDetail ? '장소 정보를 열어요' : undefined}
    >
      <View style={{ width: timeColumnWidth }}>
        <Text style={styles.startTime}>{entry.startTime.slice(0, 5)}</Text>
        {!!entry.endTime && (
          <Text style={styles.endTime}>~ {entry.endTime.slice(0, 5)}</Text>
        )}
      </View>

      <View style={styles.rail}>
        <View style={[styles.railLine, isFirst && styles.railLineFirst]} />
        <View style={styles.dotRing}>
          <View style={styles.dot} />
        </View>
      </View>

      {!!photo && (
        <FallbackImage
          uri={photo}
          style={styles.photo}
          fallback={<View style={[styles.photo, styles.photoEmpty]} />}
        />
      )}

      <View style={styles.body}>
        {/* 이름이 길면 이름표가 다음 줄로 내려간다. */}
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={2}>
            {keepWords(entry.name)}
          </Text>
          <View style={[styles.chip, { backgroundColor: colors?.badgeBg }]}>
            <Text style={[styles.chipText, { color: colors?.badgeText }]}>
              {entry.categoryName}
            </Text>
          </View>
        </View>
        {!!entry.subtitle && (
          <Text style={styles.address} numberOfLines={2}>
            {entry.subtitle}
          </Text>
        )}
        {!!memo && (
          <View style={styles.memoRow}>
            <Text style={styles.memo} numberOfLines={3}>
              {memo}
            </Text>
          </View>
        )}
      </View>

      {!!entry.mapUrl && (
        <Touch
          style={styles.mapButton}
          onPress={() => openExternalUrl(entry.mapUrl)}
          hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}
          accessibilityRole="link"
          accessibilityLabel={`${entry.name} 지도에서 보기`}
        >
          <ExternalLink size={normalize(16)} color="#4B5563" strokeWidth={2} />
          <Text style={styles.mapButtonText}>지도</Text>
        </Touch>
      )}
      {canShowDetail && (
        <View style={styles.chevron}>
          <ChevronRight size={normalize(16)} color="#9CA3AF" strokeWidth={2} />
        </View>
      )}
    </Touch>
  );
});

/**
 * 완성된 일정의 하루치 목록.
 *
 * 편집 화면은 시간 눈금 위에 카드를 얹어 길이로 시간을 보여주지만, 다 짠 일정을
 * 훑을 때는 빈 시간까지 스크롤하게 되어 읽기 나쁘다. 그래서 여기서는 시각을
 * 왼쪽 열에 적고 장소만 차례로 잇는다. 모양은 DaySchedule이 맡는다.
 */
export default function PlanScheduleList({
  places,
  onShowDetail,
  onAddPlace,
}: {
  places: Place[];
  onPressPlace?: (place: Place) => void;
  onShowDetail?: (place: Place) => void;
  onAddPlace?: () => void;
}) {
  return (
    <DaySchedule
      places={places}
      onShowDetail={onShowDetail}
      onAddPlace={onAddPlace}
    />
  );
}

/** 시각·이음줄·장소로 이어지는 목록. 카드 바탕 없이 글로만 잇는다. */
export function ScheduleTimeline({
  entries,
  emptyText,
  endLabel,
  onPressEntry,
  onShowDetail,
}: {
  entries: ScheduleEntry[];
  emptyText?: string;
  /** 마지막 줄 아래를 닫는 표시. 하루를 고른 목록에서만 뜻이 통한다. */
  endLabel?: string;
  onPressEntry?: (entry: ScheduleEntry, index: number) => void;
  onShowDetail?: (entry: ScheduleEntry, index: number) => void;
}) {
  const timeColumnWidth = TIME_COLUMN * useTextScale();
  if (entries.length === 0) {
    return emptyText ? <Text style={styles.empty}>{emptyText}</Text> : null;
  }

  return (
    <>
      {entries.map((entry, index) => {
        // 여러 날을 이어 볼 때는 날이 바뀌는 자리에 며칠차인지 적는다.
        const startsDay =
          !!entry.badge && entry.badge !== entries[index - 1]?.badge;
        return (
          <React.Fragment key={entry.key}>
            {startsDay && (
              <Text style={styles.dayHeading} accessibilityRole="header">
                {entry.badge}
              </Text>
            )}
            <ScheduleRow
              entry={entry}
              isFirst={index === 0 || startsDay}
              onPress={
                onPressEntry ? () => onPressEntry(entry, index) : undefined
              }
              onShowDetail={
                onShowDetail ? () => onShowDetail(entry, index) : undefined
              }
            />
          </React.Fragment>
        );
      })}

      {/* 마지막 장소에서 줄이 그냥 끊기면 스크롤이 덜 된 것처럼 보인다. */}
      {!!endLabel && (
        <View style={[styles.endRow, { paddingLeft: timeColumnWidth }]}>
          <View style={styles.rail}>
            <View style={styles.endDot} />
          </View>
          <Text style={styles.endLabel}>{endLabel}</Text>
        </View>
      )}
    </>
  );
}

const TIME_COLUMN = normalize(48);
const RAIL_WIDTH = normalize(22);

const styles = StyleSheet.create({
  dayHeading: {
    marginTop: normalize(2),
    marginBottom: normalize(10),
    fontSize: normalize(14),
    lineHeight: normalize(20),
    fontFamily: 'Pretendard-Bold',
    color: '#1344FF',
  },
  row: {
    flexDirection: 'row',
    minHeight: normalize(64),
  },
  startTime: {
    fontSize: normalize(15),
    lineHeight: normalize(22),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
    fontVariant: ['tabular-nums'],
  },
  endTime: {
    fontSize: normalize(12),
    lineHeight: normalize(16),
    fontFamily: 'Pretendard-Medium',
    color: '#4B5563',
    fontVariant: ['tabular-nums'],
  },
  rail: {
    width: RAIL_WIDTH,
    alignSelf: 'stretch',
  },
  railLine: {
    position: 'absolute',
    left: normalize(6),
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: '#D1D5DB',
  },
  railLineFirst: {
    top: normalize(11),
  },
  // 점 둘레를 바탕색으로 비워 이음줄과 띄운다.
  dotRing: {
    position: 'absolute',
    left: normalize(-1),
    top: normalize(3),
    width: normalize(16),
    height: normalize(16),
    borderRadius: normalize(8),
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: normalize(10),
    height: normalize(10),
    borderRadius: normalize(5),
    backgroundColor: '#374151',
  },
  photo: {
    width: normalize(40),
    height: normalize(40),
    marginRight: normalize(10),
    borderRadius: normalize(10),
  },
  photoEmpty: {
    backgroundColor: '#E5E7EB',
  },
  body: {
    flex: 1,
    minWidth: 0,
    paddingBottom: normalize(14),
  },
  nameRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: normalize(6),
    rowGap: normalize(2),
  },
  name: {
    flexShrink: 1,
    fontSize: normalize(15),
    lineHeight: normalize(22),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
    letterSpacing: -0.3,
  },
  chip: {
    minHeight: normalize(20),
    justifyContent: 'center',
    paddingHorizontal: normalize(6),
    borderRadius: normalize(6),
  },
  chipText: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Bold',
  },
  address: {
    fontSize: normalize(12),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
  },
  memoRow: {
    marginTop: normalize(6),
    paddingVertical: normalize(8),
    paddingHorizontal: normalize(10),
    borderRadius: normalize(8),
    backgroundColor: '#F8F9FA',
  },
  memo: {
    fontSize: normalize(13),
    lineHeight: normalize(19),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
  },
  mapButton: {
    width: normalize(44),
    height: normalize(44),
    marginTop: normalize(-4),
    gap: normalize(2),
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapButtonText: {
    fontSize: normalize(12),
    lineHeight: normalize(16),
    fontFamily: 'Pretendard-Medium',
    color: '#4B5563',
  },
  chevron: {
    height: normalize(36),
    justifyContent: 'center',
  },
  endRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: normalize(20),
  },
  endDot: {
    position: 'absolute',
    left: normalize(2),
    top: normalize(5),
    width: normalize(10),
    height: normalize(10),
    borderRadius: normalize(5),
    borderWidth: 2,
    borderColor: '#9CA3AF',
  },
  endLabel: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Medium',
    color: '#4B5563',
  },
  empty: {
    paddingVertical: normalize(28),
    textAlign: 'center',
    fontSize: normalize(16),
    lineHeight: normalize(24),
    fontFamily: 'Pretendard-Bold',
    letterSpacing: -0.3,
    color: '#1A1A1A',
  },
});
