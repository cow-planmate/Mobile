import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import ExternalLink from 'lucide-react-native/dist/esm/icons/external-link';
import ImageIcon from 'lucide-react-native/dist/esm/icons/image';
import FallbackImage from '../../../components/common/FallbackImage';
import { keepWords } from '../../../utils/keepWords';
import { normalize } from '../../../utils/normalize';
import { toSecureImageUrl } from '../../../utils/imageUrl';
import { buildNaverMapUrl } from '../../../utils/naverMapLink';
import { openExternalUrl } from '../../../utils/externalLink';
import { useTextScale } from '../../../utils/textScale';
import { timeToMinutes } from '../../../utils/timeUtils';
import { Place, resolveCategoryId, CATEGORY_NAMES } from './TimelineItem';
import { CATEGORY_COLORS } from './TimelineItem.styles';

const TIME_COLUMN = normalize(50);
const RAIL_WIDTH = normalize(22);
const PHOTO = normalize(40);
const ROW_GAP = normalize(8);

/** 일정 사이가 비는 시간을 "1시간", "30분", "1시간 30분"처럼 적는다. */
export const formatGap = (minutes: number): string => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? `${h}시간` : '', m ? `${m}분` : ''].filter(Boolean).join(' ');
};

const clock = (time: string) => time.slice(0, 5);

const DaySchedule = React.memo(function DaySchedule({
  places,
  onShowDetail,
  onAddPlace,
}: {
  places: Place[];
  onShowDetail?: (place: Place) => void;
  /** 주면 빈 날에 '장소 넣기' 버튼이 생긴다. */
  onAddPlace?: () => void;
}) {
  if (places.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>이 날에는 아직 일정이 없어요</Text>
        <Text style={styles.emptyHint}>
          가고 싶은 곳을 넣어 하루를 채워 보세요
        </Text>
        {!!onAddPlace && (
          <TouchableOpacity
            style={styles.emptyButton}
            onPress={onAddPlace}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="장소 넣기"
          >
            <Text style={styles.emptyButtonText}>장소 넣기</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {places.map((place, index) => {
        const next = places[index + 1];
        const end = timeToMinutes(place.endTime);
        const gap = next ? timeToMinutes(next.startTime) - end : 0;
        return (
          <React.Fragment key={place.id}>
            <ScheduleRow
              place={place}
              isFirst={index === 0}
              // 다음 일정이 바로 이어지면 이 일정의 끝이 곧 다음 시작이라 적지 않는다.
              showEnd={!next || gap !== 0}
              onShowDetail={onShowDetail}
            />
            {gap > 0 && <GapRow minutes={gap} />}
          </React.Fragment>
        );
      })}
      <EndRow />
    </View>
  );
});

const Dot = () => (
  <View style={styles.dotRing}>
    <View style={styles.dot} />
  </View>
);

const ScheduleRow = React.memo(function ScheduleRow({
  place,
  isFirst,
  showEnd,
  onShowDetail,
}: {
  place: Place;
  isFirst: boolean;
  showEnd: boolean;
  onShowDetail?: (place: Place) => void;
}) {
  // 이름과 주소가 석 줄을 나눠 쓴다. 이름이 두 줄이면 주소는 한 줄이다.
  const [nameLines, setNameLines] = useState(1);
  const timeColumnWidth = TIME_COLUMN * useTextScale();
  const categoryId = resolveCategoryId(place);
  const categoryName = CATEGORY_NAMES[categoryId] || place.type || '기타';
  const colors = CATEGORY_COLORS[categoryId as keyof typeof CATEGORY_COLORS];
  const photo = toSecureImageUrl(place.imageUrl);
  const mapUrl = buildNaverMapUrl({ name: place.name, address: place.address });
  const canShowDetail = !!place.placeRefId && !!onShowDetail;
  const memo = place.memo?.trim();

  return (
    <View style={styles.row}>
      <View style={[styles.timeColumn, { width: timeColumnWidth }]}>
        <Text style={styles.startTime}>{clock(place.startTime)}</Text>
        {showEnd && (
          <Text style={styles.endTime}>~ {clock(place.endTime)}</Text>
        )}
      </View>

      <View style={styles.rail}>
        <View style={[styles.railLine, isFirst && styles.railLineFirst]} />
        <Dot />
      </View>

      <TouchableOpacity
        style={styles.card}
        activeOpacity={canShowDetail ? 0.7 : 1}
        disabled={!canShowDetail}
        onPress={() => onShowDetail?.(place)}
        accessibilityRole={canShowDetail ? 'button' : undefined}
        accessibilityLabel={`${clock(place.startTime)} ${place.name}`}
      >
        {photo ? (
          <FallbackImage
            uri={photo}
            style={styles.photo}
            fallback={<PhotoEmpty />}
          />
        ) : (
          <PhotoEmpty />
        )}

        <View style={styles.body}>
          <View
            style={[styles.badge, { backgroundColor: colors?.badgeBg }]}
            accessible={false}
          >
            <Text style={[styles.badgeText, { color: colors?.badgeText }]}>
              {categoryName}
            </Text>
          </View>
          <Text
            style={styles.name}
            numberOfLines={2}
            onTextLayout={e => setNameLines(e.nativeEvent.lines.length)}
          >
            {keepWords(place.name)}
          </Text>
          {!!place.address && (
            <Text
              style={styles.address}
              numberOfLines={nameLines >= 2 ? 1 : 2}
            >
              {place.address}
            </Text>
          )}
          {!!memo && (
            <Text style={styles.memo} numberOfLines={1}>
              {memo}
            </Text>
          )}
        </View>

        {!!mapUrl && (
          <TouchableOpacity
            style={styles.mapButton}
            onPress={() => openExternalUrl(mapUrl)}
            activeOpacity={0.7}
            hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}
            accessibilityRole="link"
            accessibilityLabel={`${place.name} 지도에서 보기`}
          >
            <ExternalLink size={normalize(21)} color="#4B5563" strokeWidth={1.8} />
            <Text style={styles.mapButtonText}>지도</Text>
          </TouchableOpacity>
        )}
        {canShowDetail && (
          <ChevronRight size={normalize(18)} color="#9CA3AF" strokeWidth={2} />
        )}
      </TouchableOpacity>
    </View>
  );
});

const PhotoEmpty = () => (
  <View style={[styles.photo, styles.photoEmpty]}>
    <ImageIcon size={normalize(22)} color="#9CA3AF" strokeWidth={1.6} />
  </View>
);

const GapRow = ({ minutes }: { minutes: number }) => (
  <View style={[styles.gapRow, { paddingLeft: TIME_COLUMN * useTextScale() }]}>
    <View style={[styles.rail, styles.railStretch]}>
      {/* 비는 시간은 실선 대신 점선으로 건넌다. */}
      <Svg
        width={normalize(2)}
        height={normalize(44)}
        style={styles.gapLine}
        pointerEvents="none"
      >
        <Line
          x1={1}
          y1={0}
          x2={1}
          y2={normalize(44)}
          stroke="#D1D5DB"
          strokeWidth={2}
          strokeDasharray="4,4"
        />
      </Svg>
    </View>
    <Text style={styles.gapText}>{formatGap(minutes)} 비어 있어요</Text>
  </View>
);

const EndRow = () => (
  <View style={[styles.endRow, { paddingLeft: TIME_COLUMN * useTextScale() }]}>
    <View style={[styles.rail, styles.railStretch]}>
      <View style={styles.endLine} />
      <View style={styles.endDot} />
    </View>
    <Text style={styles.endText}>하루 끝</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: normalize(16),
    paddingTop: ROW_GAP,
    paddingBottom: normalize(32),
  },
  empty: {
    alignItems: 'center',
    paddingTop: normalize(120),
    gap: normalize(6),
  },
  emptyTitle: {
    fontSize: normalize(16),
    lineHeight: normalize(24),
    fontFamily: 'Pretendard-Bold',
    letterSpacing: -0.3,
    color: '#1A1A1A',
  },
  emptyHint: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
  },
  emptyButton: {
    marginTop: normalize(8),
    minHeight: normalize(44),
    paddingHorizontal: normalize(18),
    borderRadius: normalize(12),
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyButtonText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginBottom: ROW_GAP,
  },
  timeColumn: {
    paddingTop: normalize(8),
  },
  startTime: {
    fontSize: normalize(17),
    lineHeight: normalize(22),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
    letterSpacing: -0.4,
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
  },
  // 가운데 정렬된 줄 안에서도 레일이 줄 높이를 다 쓰게 한다.
  railStretch: {
    alignSelf: 'stretch',
  },
  railLine: {
    position: 'absolute',
    left: normalize(10),
    top: 0,
    bottom: -ROW_GAP,
    width: 2,
    backgroundColor: '#D1D5DB',
  },
  railLineFirst: {
    top: normalize(15),
  },
  dotRing: {
    position: 'absolute',
    left: normalize(2),
    top: normalize(10),
    width: normalize(18),
    height: normalize(18),
    borderRadius: normalize(9),
    backgroundColor: '#F1F3F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: normalize(12),
    height: normalize(12),
    borderRadius: normalize(6),
    backgroundColor: '#374151',
  },
  card: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(10),
    paddingVertical: normalize(12),
    paddingLeft: normalize(12),
    paddingRight: normalize(6),
    backgroundColor: '#FFFFFF',
    borderRadius: normalize(12),
  },
  photo: {
    width: PHOTO,
    height: PHOTO,
    borderRadius: normalize(10),
    backgroundColor: '#E5E7EB',
  },
  photoEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  badge: {
    alignSelf: 'flex-start',
    height: normalize(20),
    paddingHorizontal: normalize(6),
    borderRadius: normalize(6),
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Bold',
  },
  name: {
    marginTop: normalize(2),
    fontSize: normalize(15),
    lineHeight: normalize(22),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
    letterSpacing: -0.3,
  },
  address: {
    fontSize: normalize(12),
    lineHeight: normalize(16),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
  },
  memo: {
    marginTop: normalize(2),
    fontSize: normalize(12),
    lineHeight: normalize(16),
    fontFamily: 'Pretendard-Medium',
    color: '#1A1A1A',
  },
  mapButton: {
    minWidth: normalize(44),
    height: normalize(48),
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
  gapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: normalize(28),
    marginBottom: ROW_GAP,
  },
  gapLine: {
    position: 'absolute',
    left: normalize(10),
    top: -ROW_GAP,
  },
  gapText: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Medium',
    color: '#4B5563',
  },
  endRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: normalize(20),
  },
  endLine: {
    position: 'absolute',
    left: normalize(10),
    top: -normalize(28),
    height: normalize(28),
    width: 2,
    backgroundColor: '#D1D5DB',
  },
  endDot: {
    position: 'absolute',
    left: normalize(6),
    top: normalize(5),
    width: normalize(10),
    height: normalize(10),
    borderRadius: normalize(5),
    borderWidth: 2,
    borderColor: '#9CA3AF',
    backgroundColor: '#F1F3F5',
  },
  endText: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Medium',
    color: '#4B5563',
  },
});

export default DaySchedule;
