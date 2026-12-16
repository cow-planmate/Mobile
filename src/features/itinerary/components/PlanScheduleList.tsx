import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import BedDouble from 'lucide-react-native/dist/esm/icons/bed-double';
import ExternalLink from 'lucide-react-native/dist/esm/icons/external-link';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import Info from 'lucide-react-native/dist/esm/icons/info';
import Landmark from 'lucide-react-native/dist/esm/icons/landmark';
import MapPin from 'lucide-react-native/dist/esm/icons/map-pin';
import MessageSquareText from 'lucide-react-native/dist/esm/icons/message-square-text';
import Sparkles from 'lucide-react-native/dist/esm/icons/sparkles';
import Utensils from 'lucide-react-native/dist/esm/icons/utensils';
import FallbackImage from '../../../components/common/FallbackImage';
import { tokens } from '../../../theme/tokens';
import { normalize } from '../../../utils/normalize';
import { toSecureImageUrl } from '../../../utils/imageUrl';
import { buildNaverMapUrl } from '../../../utils/naverMapLink';
import { openExternalUrl } from '../../../utils/externalLink';
import { Place, resolveCategoryId } from './TimelineItem';

/** 웹과 같은 이름. 편집 화면의 CATEGORY_NAMES는 그쪽 그대로 둔다. */
const CATEGORY_LABEL: Record<number, string> = {
  0: '관광',
  1: '숙소',
  2: '식당',
  3: '직접 추가',
  4: '기타',
};

const CATEGORY_ICON: Record<
  number,
  React.ComponentType<{ size: number; color: string; strokeWidth: number }>
> = {
  0: Landmark,
  1: BedDouble,
  2: Utensils,
  3: Sparkles,
  4: MapPin,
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
  /** 여러 날을 한 번에 볼 때 며칠차인지 짚어 주는 짧은 꼬리표. */
  badge?: string;
  /** 카카오맵으로 넘길 주소. 없으면 넘길 길이 없는 곳이다. */
  mapUrl?: string;
};

export const placeToEntry = (place: Place): ScheduleEntry => {
  const categoryId = resolveCategoryId(place);
  return {
    key: place.id,
    startTime: place.startTime,
    endTime: place.endTime,
    categoryId,
    categoryName: categoryLabel(categoryId, place.type),
    name: place.name,
    subtitle: place.address,
    memo: place.memo ?? undefined,
    photoUrl: place.imageUrl,
    contentId: place.placeRefId,
    mapUrl: buildNaverMapUrl({
      name: place.name,
      address: place.address,
    }),
  };
};

const CategoryChip = ({
  entry,
  plain,
}: {
  entry: ScheduleEntry;
  plain?: boolean;
}) => {
  const Icon = CATEGORY_ICON[entry.categoryId] ?? CATEGORY_ICON[4];
  // 시안: 갈래를 색으로 가르지 않고 회색조 이름표로만 알린다.
  const fg = plain ? '#6B7280' : '#4B5563';
  return (
    <View style={[styles.chip, plain ? styles.chipPlain : styles.chipCard]}>
      {!plain && <Icon size={normalize(12)} color={fg} strokeWidth={2} />}
      <Text
        style={[styles.chipText, plain && styles.chipTextPlain, { color: fg }]}
      >
        {entry.categoryName}
      </Text>
    </View>
  );
};

const ScheduleRow = React.memo(
  ({
    entry,
    isFirst,
    continueRail,
    showMapLink,
    plain,
    onPress,
    onShowDetail,
  }: {
    entry: ScheduleEntry;
    /** 카드 바탕 없이 글로만 잇는 짜임(여행기 상세). */
    plain?: boolean;
    isFirst: boolean;
    /** 마지막 줄 아래로 이음줄을 더 내릴지. 닫는 표시가 뒤따를 때만 참이다. */
    continueRail: boolean;
    showMapLink?: boolean;
    onPress?: () => void;
    onShowDetail?: () => void;
  }) => {
    const memo = entry.memo?.trim();
    const photo = toSecureImageUrl(entry.photoUrl);
    const canOpenMap = !!showMapLink && !!entry.mapUrl;
    const canShowDetail = !!entry.contentId && !!onShowDetail;

    return (
      <TouchableOpacity
        style={styles.row}
        onPress={onPress}
        activeOpacity={onPress ? 0.7 : 1}
        disabled={!onPress}
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={`${entry.startTime} ${entry.name}`}
      >
        <View style={[styles.timeColumn, plain && styles.timeColumnPlain]}>
          <Text style={styles.startTime}>{entry.startTime.slice(0, 5)}</Text>
          {!!entry.endTime && (
            <Text style={styles.endTime}>~{entry.endTime.slice(0, 5)}</Text>
          )}
          {!!entry.badge && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{entry.badge}</Text>
            </View>
          )}
        </View>

        {/* 시각을 잇는 줄. 첫 곳만 짚어 어디서 하루가 시작하는지 보이게 한다. */}
        <View style={styles.rail}>
          {!plain && !isFirst && (
            <View style={[styles.railLine, styles.railLineTop]} />
          )}
          <View
            style={
              plain
                ? styles.railRing
                : [
                    styles.railDot,
                    {
                      backgroundColor: isFirst
                        ? tokens.colors.primary
                        : '#D1D5DB',
                    },
                  ]
            }
          />
          {continueRail && (
            <View
              style={[
                styles.railLine,
                plain ? styles.railLineBottomPlain : styles.railLineBottom,
              ]}
            />
          )}
        </View>

        <View style={plain ? styles.cardPlain : styles.card}>
          <View style={styles.body}>
            <CategoryChip entry={entry} plain={plain} />
            <View style={styles.nameRow}>
              <Text style={styles.name} numberOfLines={2}>
                {entry.name}
              </Text>
              {canShowDetail && (
                <TouchableOpacity
                  style={styles.infoButton}
                  onPress={onShowDetail}
                  activeOpacity={0.7}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityRole="button"
                  accessibilityLabel={`${entry.name} 장소 상세 정보 보기`}
                >
                  {plain ? (
                    <ChevronRight size={normalize(16)} color="#6B7280" />
                  ) : (
                    <Info size={normalize(18)} color="#666666" />
                  )}
                </TouchableOpacity>
              )}
            </View>
            {!!entry.subtitle && (
              <Text style={styles.address} numberOfLines={2}>
                {entry.subtitle}
              </Text>
            )}
            {!!memo && (
              <View style={plain ? styles.memoRowPlain : styles.memoRow}>
                {!plain && (
                  <MessageSquareText
                    size={normalize(13)}
                    color={tokens.colors.primary}
                    strokeWidth={2}
                  />
                )}
                <Text style={styles.memo} numberOfLines={3}>
                  {memo}
                </Text>
              </View>
            )}
            {canOpenMap && (
              <TouchableOpacity
                style={[styles.mapLink, plain && styles.mapLinkPlain]}
                onPress={() => openExternalUrl(entry.mapUrl)}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="link"
                accessibilityLabel={`${entry.name} 지도에서 보기`}
              >
                {!plain && (
                  <ExternalLink
                    size={normalize(13)}
                    color={tokens.colors.primary}
                    strokeWidth={2}
                  />
                )}
                <Text
                  style={[styles.mapLinkText, plain && styles.mapLinkTextPlain]}
                >
                  지도에서 보기
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {!!photo && (
            <FallbackImage
              uri={photo}
              style={styles.photo}
              fallback={<View style={[styles.photo, styles.photoEmpty]} />}
            />
          )}
        </View>
      </TouchableOpacity>
    );
  },
);

/**
 * 완성된 일정의 하루치 목록.
 *
 * 편집 화면은 시간 눈금 위에 카드를 얹어 길이로 시간을 보여주지만, 다 짠 일정을
 * 훑을 때는 빈 시간까지 스크롤하게 되어 읽기 나쁘다. 그래서 여기서는 시각을
 * 왼쪽에 적고 장소만 차례로 잇는다.
 */
export default function PlanScheduleList({
  places,
  onPressPlace,
  onShowDetail,
}: {
  places: Place[];
  onPressPlace?: (place: Place) => void;
  onShowDetail?: (place: Place) => void;
}) {
  return (
    <View style={styles.container}>
      <ScheduleTimeline
        entries={places.map(placeToEntry)}
        emptyText="이 날에는 아직 일정이 없어요"
        endLabel="하루 마무리"
        showMapLink
        onPressEntry={
          onPressPlace
            ? (_entry, index) => onPressPlace(places[index])
            : undefined
        }
        onShowDetail={
          onShowDetail
            ? (_entry, index) => onShowDetail(places[index])
            : undefined
        }
      />
    </View>
  );
}

/** 시각·이음줄·장소로 이어지는 목록. 헤더 없이 줄만 그린다. */
export function ScheduleTimeline({
  entries,
  emptyText,
  endLabel,
  showMapLink,
  plain,
  onPressEntry,
  onShowDetail,
}: {
  entries: ScheduleEntry[];
  /** 카드 바탕 없이 글로만 잇는다. */
  plain?: boolean;
  emptyText?: string;
  /** 마지막 줄 아래를 닫는 표시. 하루를 고른 목록에서만 뜻이 통한다. */
  endLabel?: string;
  /** 앱 밖 네이버 지도 검색으로 넘길 길을 낸다. */
  showMapLink?: boolean;
  onPressEntry?: (entry: ScheduleEntry, index: number) => void;
  onShowDetail?: (entry: ScheduleEntry, index: number) => void;
}) {
  if (entries.length === 0) {
    return emptyText ? <Text style={styles.empty}>{emptyText}</Text> : null;
  }

  const closingTime = endLabel
    ? entries[entries.length - 1].endTime
    : undefined;

  return (
    <>
      {entries.map((entry, index) => (
        <ScheduleRow
          key={entry.key}
          entry={entry}
          isFirst={index === 0}
          continueRail={index < entries.length - 1 || !!endLabel}
          showMapLink={showMapLink}
          plain={plain}
          onPress={onPressEntry ? () => onPressEntry(entry, index) : undefined}
          onShowDetail={
            onShowDetail ? () => onShowDetail(entry, index) : undefined
          }
        />
      ))}

      {/* 마지막 장소에서 줄이 그냥 끊기면 스크롤이 덜 된 것처럼 보인다. */}
      {!!endLabel && (
        <View style={styles.endRow}>
          <Text style={[styles.endTimeText, plain && styles.endTimeTextPlain]}>
            {closingTime?.slice(0, 5) ?? ''}
          </Text>
          <View style={styles.endRail}>
            <View style={styles.endRailLine} />
            <View style={[styles.endDot, plain && styles.endDotPlain]} />
          </View>
          <Text style={[styles.endLabel, plain && styles.endLabelPlain]}>
            {endLabel}
          </Text>
        </View>
      )}
    </>
  );
}

const DOT = normalize(10);
const RAIL_WIDTH = normalize(16);
const DOT_TOP = normalize(18);

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: normalize(16),
    paddingTop: normalize(8),
    paddingBottom: normalize(32),
  },

  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  timeColumn: {
    width: normalize(46),
    alignItems: 'flex-end',
    paddingTop: normalize(13),
  },
  timeColumnPlain: {
    paddingTop: normalize(1),
  },
  startTime: {
    fontSize: normalize(15),
    lineHeight: normalize(19),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.text,
    fontVariant: ['tabular-nums'],
  },
  endTime: {
    marginTop: normalize(1),
    fontSize: normalize(12),
    fontFamily: tokens.fontFamily.medium,
    color: '#6B7280',
    fontVariant: ['tabular-nums'],
  },
  badge: {
    marginTop: normalize(5),
    paddingHorizontal: normalize(6),
    paddingVertical: normalize(2),
    borderRadius: normalize(4),
    backgroundColor: tokens.colors.borderLight,
  },
  badgeText: {
    fontSize: normalize(9.5),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.textSecondary,
  },

  rail: {
    width: RAIL_WIDTH,
    alignItems: 'center',
    alignSelf: 'stretch',
    marginHorizontal: normalize(8),
  },
  railDot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    marginTop: DOT_TOP,
  },
  railLine: {
    position: 'absolute',
    width: 2,
    backgroundColor: '#E5E7EB',
  },
  // 여행기 상세: 속이 빈 파란 고리.
  railRing: {
    marginTop: normalize(5),
    width: normalize(12),
    height: normalize(12),
    borderRadius: normalize(6),
    borderWidth: 3,
    borderColor: tokens.colors.primary,
    backgroundColor: tokens.colors.white,
  },
  railLineBottomPlain: {
    top: normalize(21),
    bottom: 0,
  },
  railLineTop: {
    top: 0,
    height: DOT_TOP,
  },
  railLineBottom: {
    top: DOT_TOP + DOT,
    bottom: 0,
  },

  card: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: normalize(12),
    paddingTop: normalize(12),
    paddingRight: normalize(12),
    paddingLeft: normalize(14),
    marginBottom: normalize(10),
    borderRadius: normalize(14),
    overflow: 'hidden',
    backgroundColor: '#F8F9FA',
  },
  cardPlain: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: normalize(12),
    paddingBottom: normalize(18),
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: normalize(6),
  },
  chip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
    height: normalize(22),
    paddingHorizontal: normalize(7),
    borderRadius: normalize(6),
  },
  chipCard: { backgroundColor: tokens.colors.white },
  chipPlain: {
    height: normalize(20),
    paddingHorizontal: normalize(6),
    backgroundColor: '#F3F4F6',
  },
  chipText: {
    fontSize: normalize(12),
    fontFamily: tokens.fontFamily.bold,
  },
  chipTextPlain: { fontFamily: tokens.fontFamily.semibold },
  name: {
    flex: 1,
    marginTop: normalize(6),
    fontSize: normalize(16),
    lineHeight: normalize(22),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
    letterSpacing: -0.3,
  },
  // 주소는 한 단 물러난다 — 눈이 이름과 메모에 먼저 가야 한다.
  infoButton: {
    width: normalize(44),
    height: normalize(44),
    marginVertical: normalize(-11),
    marginRight: normalize(-12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  address: {
    marginTop: normalize(2),
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: tokens.fontFamily.regular,
    color: '#6B7280',
  },
  memoRow: {
    marginTop: normalize(8),
    paddingVertical: normalize(8),
    paddingHorizontal: normalize(10),
    borderRadius: normalize(10),
    backgroundColor: tokens.colors.white,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: normalize(6),
  },
  memoRowPlain: {
    marginTop: normalize(8),
    paddingVertical: normalize(8),
    paddingHorizontal: normalize(10),
    borderRadius: normalize(8),
    backgroundColor: '#F8F9FA',
  },
  memo: {
    flex: 1,
    fontSize: normalize(13),
    lineHeight: normalize(19),
    fontFamily: tokens.fontFamily.regular,
    color: '#4B5563',
  },
  mapLink: {
    minHeight: normalize(44),
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
  },
  mapLinkPlain: {
    minHeight: normalize(36),
    marginTop: normalize(2),
    marginBottom: normalize(-6),
  },
  mapLinkText: {
    fontSize: normalize(13),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.primary,
  },
  mapLinkTextPlain: { fontFamily: tokens.fontFamily.semibold },

  photo: {
    width: normalize(64),
    height: normalize(64),
    borderRadius: normalize(10),
  },
  photoEmpty: {
    backgroundColor: tokens.colors.borderLight,
  },

  endRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingBottom: normalize(4),
  },
  endTimeText: {
    width: normalize(46),
    textAlign: 'right',
    fontSize: normalize(14),
    fontFamily: tokens.fontFamily.bold,
    color: '#6B7280',
    fontVariant: ['tabular-nums'],
  },
  endRail: {
    width: RAIL_WIDTH,
    alignItems: 'center',
    marginHorizontal: normalize(6),
    height: normalize(18),
  },
  endRailLine: {
    position: 'absolute',
    top: 0,
    height: normalize(4),
    width: 1,
    backgroundColor: tokens.colors.border,
  },
  endTimeTextPlain: {
    fontSize: normalize(13),
    fontFamily: tokens.fontFamily.regular,
  },
  endDotPlain: { backgroundColor: '#D1D5DB' },
  endLabelPlain: { color: '#4B5563' },
  endDot: {
    marginTop: normalize(4),
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    backgroundColor: tokens.colors.primary,
  },
  endLabel: {
    flex: 1,
    fontSize: normalize(14),
    fontFamily: tokens.fontFamily.semibold,
    color: '#6B7280',
  },

  empty: {
    paddingVertical: normalize(48),
    textAlign: 'center',
    fontSize: normalize(13),
    fontFamily: tokens.fontFamily.medium,
    color: tokens.colors.textTertiary,
  },
});
