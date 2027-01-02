import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Check from 'lucide-react-native/dist/esm/icons/check';
import ImageIcon from 'lucide-react-native/dist/esm/icons/image';
import FallbackImage from '../../../../components/common/FallbackImage';
import PopupModal from '../../../../components/modals/PopupModal';
import { EdgeScrollView } from '../../../../components/ui';
import Touch from '../../../../components/ui/Touch';
import { toSecureImageUrl } from '../../../../utils/imageUrl';
import { normalize } from '../../../../utils/normalize';
import {
  FIXED_SLOT_TEXT_SCALE,
  useTextScale,
} from '../../../../utils/textScale';
import {
  DEFAULT_DAY_END,
  DEFAULT_DAY_START,
  minutesToTime,
  timeToMinutes,
} from '../../../../utils/timeUtils';
import type { Day } from '../../contexts/ItineraryContext';
import { listDropSlots } from '../../utils/dropSlot';
import {
  CATEGORY_NAMES,
  resolveCategoryId,
  type Place,
} from '../TimelineItem';
import { CATEGORY_COLORS } from '../TimelineItem.styles';

/** 시간표를 눌러 놓을 때와 같은 길이(분). */
const DURATION = 60;

type PendingPlace = Omit<Place, 'startTime' | 'endTime'>;

interface PlaceTimeModalProps {
  visible: boolean;
  /** 넣을 장소. 닫히는 동안에는 이미 비워져 있을 수 있다. */
  place: PendingPlace | null;
  day: Day;
  onSelect: (startTime: string, endTime: string) => void;
  onClose: () => void;
}

type Slot = { start: number; end: number };
/** 이어진 빈 시간 하나와 그 안에서 고를 수 있는 시간들. */
type Gap = { before?: string; minutes: number; slots: Slot[] };

const clock = (minutes: number) => minutesToTime(minutes).slice(0, 5);

const durationText = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours}시간`, rest && `${rest}분`]
    .filter(Boolean)
    .join(' ');
};

const findGaps = (day: Day): Gap[] => {
  const busy = day.places.map(place => ({
    name: place.name,
    start: timeToMinutes(place.startTime),
    end: timeToMinutes(place.endTime),
  }));
  const max = timeToMinutes(day.endTime || DEFAULT_DAY_END);
  const gaps: Gap[] = [];
  listDropSlots(DURATION, busy, {
    min: timeToMinutes(day.startTime || DEFAULT_DAY_START),
    max,
  }).forEach(({ start, end, isGapStart }) => {
    if (isGapStart) {
      const before = busy
        .filter(b => b.end <= start)
        .sort((a, b) => b.end - a.end)[0];
      const next = Math.min(
        max,
        ...busy.filter(b => b.start >= end).map(b => b.start),
      );
      gaps.push({
        before: before?.name,
        minutes: next - start,
        slots: [],
      });
    }
    gaps[gaps.length - 1].slots.push({ start, end });
  });
  return gaps;
};

/** 화면 읽기를 쓸 때 시간표를 누르는 대신 넣을 시간을 고르는 창. */
export default function PlaceTimeModal({
  visible,
  place,
  day,
  onSelect,
  onClose,
}: PlaceTimeModalProps) {
  const isLargeText = useTextScale() > 1;
  const [selectedStart, setSelectedStart] = useState<number | null>(null);

  // 닫히는 동안 고른 장소가 비워져도 창 안의 글이 바뀌지 않게 마지막 모습을 둔다.
  const shown = useRef({ place, day });
  if (visible) shown.current = { place, day };

  useEffect(() => {
    if (visible) setSelectedStart(null);
  }, [visible]);

  const shownPlace = shown.current.place;
  if (!shownPlace) return null;

  const { dayNumber } = shown.current.day;
  const gaps = findGaps(shown.current.day);
  const slots = gaps.flatMap(gap => gap.slots);
  // 처음에는 맨 앞 시간이 골라져 있다. 고른 자리를 다른 사람이 먼저 채웠을 때도 맨 앞으로 돌아간다.
  const selected = slots.find(slot => slot.start === selectedStart) ?? slots[0];

  const categoryId = resolveCategoryId(shownPlace);
  const color =
    CATEGORY_COLORS[categoryId as keyof typeof CATEGORY_COLORS] ||
    CATEGORY_COLORS[4];
  const categoryName = CATEGORY_NAMES[categoryId] || shownPlace.type;

  const footer = selected ? (
    <Touch
      big
      style={styles.submit}
      onPress={() =>
        onSelect(minutesToTime(selected.start), minutesToTime(selected.end))
      }
      accessibilityRole="button"
      accessibilityLabel={`${clock(selected.start)}부터 ${clock(
        selected.end,
      )}까지 넣기`}
    >
      <Text style={styles.submitText}>
        {`${clock(selected.start)} ~ ${clock(selected.end)}에 넣기`}
      </Text>
    </Touch>
  ) : (
    <Touch
      style={[styles.submit, styles.close]}
      onPress={onClose}
      accessibilityRole="button"
    >
      <Text style={[styles.submitText, styles.closeText]}>닫기</Text>
    </Touch>
  );

  return (
    <PopupModal
      visible={visible}
      title="넣을 시간"
      titleSize="small"
      compactHeader
      onClose={onClose}
      footerDivider={!!selected}
      footer={footer}
    >
      <View
        style={styles.place}
        accessible
        accessibilityLabel={`${shownPlace.name}, ${categoryName}, ${dayNumber}일차에 넣어요`}
      >
        <View style={styles.photo}>
          <FallbackImage
            uri={toSecureImageUrl(shownPlace.imageUrl)}
            style={styles.photoImage}
            fallback={
              <ImageIcon
                size={normalize(20)}
                color="#8B93A0"
                strokeWidth={1.8}
              />
            }
          />
        </View>
        <View style={styles.placeBody}>
          <View style={[styles.badge, { backgroundColor: color.badgeBg }]}>
            <Text style={[styles.badgeText, { color: color.badgeText }]}>
              {categoryName}
            </Text>
          </View>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={isLargeText ? 2 : 1}>
              {shownPlace.name}
            </Text>
            <Text style={styles.dayText}>{`${dayNumber}일차에 넣어요`}</Text>
          </View>
        </View>
      </View>
      <View style={styles.divider} />

      {selected ? (
        <EdgeScrollView
          hideBottomEdge
          contentContainerStyle={styles.gaps}
          showsVerticalScrollIndicator={false}
        >
          {gaps.map(gap => (
            <View key={gap.slots[0].start}>
              <View
                style={styles.gapHeader}
                accessible
                accessibilityLabel={`${
                  gap.before ? `${gap.before} 다음` : '하루 시작'
                }, ${durationText(gap.minutes)} 비어 있어요`}
              >
                {/* 이름이 길면 이름만 줄이고 "다음"은 남긴다. */}
                <View style={styles.gapTitleRow}>
                  <Text
                    style={[styles.gapTitle, styles.gapName]}
                    numberOfLines={1}
                  >
                    {gap.before ?? '하루 시작'}
                  </Text>
                  {!!gap.before && <Text style={styles.gapTitle}> 다음</Text>}
                </View>
                <Text style={styles.gapLength}>
                  {`${durationText(gap.minutes)} 비어 있어요`}
                </Text>
              </View>
              <View style={styles.chips} accessibilityRole="radiogroup">
                {gap.slots.map(slot => {
                  const checked = slot.start === selected.start;
                  return (
                    <View
                      key={slot.start}
                      style={[
                        styles.chipSlot,
                        isLargeText && styles.chipSlotLarge,
                      ]}
                    >
                      <Touch
                        style={[styles.chip, checked && styles.chipChecked]}
                        onPress={() => setSelectedStart(slot.start)}
                        accessibilityRole="radio"
                        accessibilityState={{ checked }}
                        accessibilityLabel={`${clock(slot.start)}부터 ${clock(
                          slot.end,
                        )}까지`}
                      >
                        {checked && (
                          <Check
                            size={normalize(14)}
                            color="#FFFFFF"
                            strokeWidth={3}
                          />
                        )}
                        <Text
                          style={[
                            styles.chipText,
                            checked && styles.chipTextChecked,
                          ]}
                          maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
                        >
                          {clock(slot.start)}
                        </Text>
                      </Touch>
                    </View>
                  );
                })}
              </View>
            </View>
          ))}
        </EdgeScrollView>
      ) : (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>
            {`${dayNumber}일차에는 빈 시간이 없어요`}
          </Text>
          <Text style={styles.emptyText}>
            다른 날을 고르거나 장소 시간을 줄여 주세요.
          </Text>
        </View>
      )}
    </PopupModal>
  );
}

const styles = StyleSheet.create({
  place: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(12),
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(16),
  },
  photo: {
    width: normalize(52),
    height: normalize(52),
    borderRadius: normalize(12),
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E5E7EB',
  },
  photoImage: {
    width: '100%',
    height: '100%',
  },
  placeBody: {
    flex: 1,
    gap: normalize(3),
  },
  badge: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    minHeight: normalize(20),
    paddingHorizontal: normalize(6),
    borderRadius: normalize(6),
  },
  badgeText: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Bold',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
  },
  name: {
    flex: 1,
    fontSize: normalize(16),
    lineHeight: normalize(22),
    letterSpacing: -0.3,
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  dayText: {
    fontSize: normalize(13),
    lineHeight: normalize(22),
    fontFamily: 'Pretendard-Medium',
    color: '#646B78',
  },
  divider: {
    height: 1,
    marginHorizontal: normalize(16),
    backgroundColor: '#E5E7EB',
  },
  gaps: {
    gap: normalize(20),
    padding: normalize(16),
  },
  gapHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: normalize(8),
    marginBottom: normalize(10),
  },
  gapTitleRow: {
    flex: 1,
    flexDirection: 'row',
  },
  gapName: {
    flexShrink: 1,
  },
  gapTitle: {
    fontSize: normalize(15),
    lineHeight: normalize(22),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  gapLength: {
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
    color: '#646B78',
  },
  // 칸 사이 8은 칸마다 좌우 4씩 나눠 갖는다. 바깥쪽 4는 음수 여백으로 되돌린다.
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: normalize(8),
    marginHorizontal: normalize(-4),
  },
  chipSlot: {
    width: '25%',
    paddingHorizontal: normalize(4),
  },
  chipSlotLarge: {
    width: '33.33%',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(4),
    height: normalize(44),
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
  },
  chipChecked: {
    backgroundColor: '#374151',
  },
  chipText: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-SemiBold',
    color: '#1A1A1A',
    fontVariant: ['tabular-nums'],
  },
  chipTextChecked: {
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
  },
  empty: {
    gap: normalize(4),
    paddingHorizontal: normalize(16),
    paddingTop: normalize(16),
    paddingBottom: normalize(8),
  },
  emptyTitle: {
    fontSize: normalize(15),
    lineHeight: normalize(22),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  emptyText: {
    fontSize: normalize(14),
    lineHeight: normalize(21),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
  },
  submit: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: normalize(56),
    borderRadius: normalize(16),
    backgroundColor: '#1344FF',
  },
  submitText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
  },
  close: {
    backgroundColor: '#F1F3F5',
  },
  closeText: {
    color: '#1A1A1A',
  },
});
