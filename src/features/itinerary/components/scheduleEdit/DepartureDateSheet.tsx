import React, { useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import ArrowRight from 'lucide-react-native/dist/esm/icons/arrow-right';
import ChevronLeft from 'lucide-react-native/dist/esm/icons/chevron-left';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import PopupModal from '../../../../components/common/PopupModal';
import { normalize } from '../../../../utils/normalize';
import { keepWords } from '../../../../utils/keepWords';
import { useTextScale } from '../../../../utils/textScale';
import { formatShortMonthDayWeekday } from '../../../../utils/timeUtils';
import {
  addDays,
  diffDays,
  formatTripLength,
} from '../../utils/scheduleEditDraft';
import SheetButton from './SheetButton';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const WEEKS = 6;
const MARK_HEIGHT = normalize(32);
const ROUND = MARK_HEIGHT / 2;
/** 다음 줄로 이어지는 쪽은 살짝만 둥글려 끊긴 것처럼 보이지 않게 한다. */
const WRAP_RADIUS = normalize(6);
const DASH_WIDTH = 1.5;

type Range = { start: Date; end: Date };
type Segment = {
  left: number;
  width: number;
  leftRadius: number;
  rightRadius: number;
};

const isWithin = (date: Date, start: Date, span: number) => {
  const offset = diffDays(start, date);
  return offset >= 0 && offset <= span;
};

/** 한 주(줄) 안에서 기간이 차지하는 자리. 그 주에 걸치지 않으면 null. */
export const getWeekSegment = (
  weekStart: Date,
  range: Range,
  cellWidth: number,
): Segment | null => {
  const from = diffDays(weekStart, range.start);
  const to = diffDays(weekStart, range.end);
  if (to < 0 || from > 6) return null;
  const left = from < 0 ? 0 : (from + 0.5) * cellWidth - ROUND;
  const right = to > 6 ? 7 * cellWidth : (to + 0.5) * cellWidth + ROUND;
  return {
    left,
    width: right - left,
    leftRadius: from < 0 ? WRAP_RADIUS : ROUND,
    rightRadius: to > 6 ? WRAP_RADIUS : ROUND,
  };
};

/** 지금 일정을 두르는 회색 점선. 이음매가 어색하지 않게 둘레를 점선 간격으로 나눠떨어지게 한다. */
function DashedOutline({ left, width, leftRadius, rightRadius }: Segment) {
  const inset = DASH_WIDTH / 2;
  const right = width - inset;
  const bottom = MARK_HEIGHT - inset;
  const l = leftRadius - inset;
  const r = rightRadius - inset;
  const path = [
    `M${inset + l} ${inset}`,
    `H${right - r}`,
    `A${r} ${r} 0 0 1 ${right} ${inset + r}`,
    `V${bottom - r}`,
    `A${r} ${r} 0 0 1 ${right - r} ${bottom}`,
    `H${inset + l}`,
    `A${l} ${l} 0 0 1 ${inset} ${bottom - l}`,
    `V${inset + l}`,
    `A${l} ${l} 0 0 1 ${inset + l} ${inset}`,
    'Z',
  ].join(' ');
  const perimeter =
    2 * (right - inset) + 2 * (bottom - inset) - (4 - Math.PI) * (l + r);
  const unit = perimeter / Math.round(perimeter / normalize(10.8));

  return (
    <Svg
      width={width}
      height={MARK_HEIGHT}
      style={[styles.mark, { left }]}
      pointerEvents="none"
    >
      <Path
        d={path}
        fill="none"
        stroke="#6B7280"
        strokeWidth={DASH_WIDTH}
        strokeDasharray={[unit * 0.52, unit * 0.48]}
      />
    </Svg>
  );
}

type Props = {
  visible: boolean;
  /** 저장돼 있는 지금 출발일. */
  currentStart: Date;
  /** 앞서 골라 둔 출발일. 아직 바꾸지 않았으면 지금 출발일과 같다. */
  selectedStart: Date;
  /** 출발일부터 마지막 날까지의 간격(일). */
  span: number;
  dayCount: number;
  onClose: () => void;
  onSelect: (date: Date) => void;
};

/** 일수와 장소는 두고 출발일만 옮기는 시트. */
export default function DepartureDateSheet({
  visible,
  currentStart,
  selectedStart,
  span,
  dayCount,
  onClose,
  onSelect,
}: Props) {
  const { width: windowWidth } = useWindowDimensions();
  // 글자를 키우면 두 기간이 나란히 들어가지 않아 위아래 두 줄로 놓는다.
  const isLargeText = useTextScale() > 1;
  const cellWidth =
    (Math.min(windowWidth - normalize(20) * 2, normalize(420)) -
      normalize(16) * 2) /
    7;

  const wasMoved = diffDays(currentStart, selectedStart) !== 0;
  const [picked, setPicked] = useState<Date | null>(null);
  const [month, setMonth] = useState(selectedStart);

  useEffect(() => {
    if (!visible) return;
    setPicked(wasMoved ? selectedStart : null);
    setMonth(selectedStart);
    // 열 때의 값으로만 시작한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const weeks = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const gridStart = addDays(first, -first.getDay());
    return Array.from({ length: WEEKS }, (_, week) =>
      Array.from({ length: 7 }, (__, day) =>
        addDays(gridStart, week * 7 + day),
      ),
    );
  }, [month]);

  const current = { start: currentStart, end: addDays(currentStart, span) };
  const moved = picked && { start: picked, end: addDays(picked, span) };

  const moveMonth = (amount: number) =>
    setMonth(new Date(month.getFullYear(), month.getMonth() + amount, 1));

  const handleDayPress = (date: Date) => {
    // 지금 출발일을 누르면 옮기지 않는 것이므로 고르기 전으로 돌아간다.
    setPicked(diffDays(currentStart, date) === 0 ? null : date);
    if (date.getMonth() !== month.getMonth()) setMonth(date);
  };

  const formatRange = ({ start, end }: Range) =>
    span === 0
      ? formatShortMonthDayWeekday(start)
      : `${formatShortMonthDayWeekday(start)} ~ ${formatShortMonthDayWeekday(
          end,
        )}`;

  const guideText = `${formatTripLength(
    dayCount,
  )} 일정과 장소는 그대로, 날짜만 바뀌어요`;
  const currentText = formatRange(current);
  const movedText = moved ? formatRange(moved) : '출발일을 골라 주세요';
  // 두 기간이 모두 길면(예: 12월끼리) 한 줄에 들어가지 않아 양쪽을 같은 크기로 줄인다.
  const isLongRange =
    !isLargeText && moved && currentText.length + movedText.length > 34;

  // 앞서 옮겨 둔 출발일을 원래대로 되돌릴 때는 지금 출발일도 고를 수 있어야 한다.
  const target = picked ?? (wasMoved ? currentStart : null);

  return (
    <PopupModal
      visible={visible}
      accessibilityLabel="출발일 선택"
      compactHeader
      onClose={onClose}
      footerDivider
      footer={
        <SheetButton
          label={
            target
              ? `${target.getMonth() + 1}월 ${target.getDate()}일 출발로 선택`
              : '출발일 선택'
          }
          disabled={!target}
          onPress={() => target && onSelect(target)}
        />
      }
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.summary, isLargeText && styles.summaryLargeText]}>
          <View
            style={[styles.summarySide, isLargeText && styles.sideLargeText]}
          >
            <View
              style={[styles.legend, isLargeText && styles.legendLargeText]}
            >
              <View style={[styles.legendMark, styles.legendCurrent]} />
              <Text style={styles.legendText}>지금</Text>
            </View>
            <Text
              style={[
                styles.range,
                isLargeText && styles.rangeLargeText,
                isLongRange && styles.rangeLong,
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {currentText}
            </Text>
          </View>
          {!isLargeText && (
            <View style={styles.arrow}>
              <ArrowRight
                size={normalize(20)}
                color="#4B5563"
                strokeWidth={2}
              />
            </View>
          )}
          <View
            style={[styles.summarySide, isLargeText && styles.sideLargeText]}
          >
            <View
              style={[styles.legend, isLargeText && styles.legendLargeText]}
            >
              <View style={[styles.legendMark, styles.legendMoved]} />
              <Text style={styles.legendText}>옮긴 뒤</Text>
            </View>
            <Text
              style={[
                styles.range,
                isLargeText && styles.rangeLargeText,
                moved && styles.rangeMoved,
                isLongRange && styles.rangeLong,
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {movedText}
            </Text>
          </View>
        </View>
        <Text style={styles.guide} accessibilityLabel={guideText}>
          {isLargeText ? keepWords(guideText) : guideText}
        </Text>

        <View style={styles.monthRow}>
          <TouchableOpacity
            style={styles.monthButton}
            onPress={() => moveMonth(-1)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="이전 달"
          >
            <ChevronLeft size={normalize(20)} color="#4B5563" strokeWidth={2} />
          </TouchableOpacity>
          <Text style={styles.monthLabel}>
            {month.getFullYear()}년 {month.getMonth() + 1}월
          </Text>
          <TouchableOpacity
            style={styles.monthButton}
            onPress={() => moveMonth(1)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="다음 달"
          >
            <ChevronRight
              size={normalize(20)}
              color="#4B5563"
              strokeWidth={2}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.weekdays}>
          {WEEKDAYS.map((day, index) => (
            <Text
              key={day}
              style={[
                styles.weekday,
                index === 0 && styles.sunday,
                index === 6 && styles.saturday,
              ]}
            >
              {day}
            </Text>
          ))}
        </View>

        {weeks.map(week => {
          const currentSegment = getWeekSegment(week[0], current, cellWidth);
          const movedSegment =
            moved && getWeekSegment(week[0], moved, cellWidth);
          // 지금 일정이 이 줄에서 옮긴 뒤 일정에 모두 덮이면 점선 끝이 삐져나오지 않게 뺀다.
          const isCovered =
            moved &&
            week.every(
              date =>
                !isWithin(date, currentStart, span) ||
                isWithin(date, moved.start, span),
            );
          return (
            <View key={week[0].getTime()} style={styles.week}>
              {currentSegment && !isCovered && <DashedOutline {...currentSegment} />}
              {movedSegment && (
                <View
                  pointerEvents="none"
                  style={[
                    styles.mark,
                    styles.movedMark,
                    {
                      left: movedSegment.left,
                      width: movedSegment.width,
                      borderTopLeftRadius: movedSegment.leftRadius,
                      borderBottomLeftRadius: movedSegment.leftRadius,
                      borderTopRightRadius: movedSegment.rightRadius,
                      borderBottomRightRadius: movedSegment.rightRadius,
                    },
                  ]}
                />
              )}
              {week.map(date => {
                const isStart = !!picked && diffDays(picked, date) === 0;
                const isMoved = !!picked && isWithin(date, picked, span);
                return (
                  <TouchableOpacity
                    key={date.getTime()}
                    style={styles.day}
                    onPress={() => handleDayPress(date)}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={`${date.getFullYear()}년 ${
                      date.getMonth() + 1
                    }월 ${date.getDate()}일 ${WEEKDAYS[date.getDay()]}요일`}
                    accessibilityState={{ selected: isStart }}
                  >
                    {/* 이미 그려진 칸에 배경만 더하면 안드로이드에서 네모로 남아, 고를 때 새로 그린다. */}
                    {isStart && <View style={styles.startFace} />}
                    <View>
                      <Text
                        style={[
                          styles.dayText,
                          date.getMonth() !== month.getMonth() &&
                            styles.dayOutside,
                          isMoved && styles.dayMoved,
                          isStart && styles.dayStart,
                        ]}
                      >
                        {date.getDate()}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          );
        })}
      </ScrollView>
    </PopupModal>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: normalize(16),
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: normalize(4),
  },
  summarySide: { flexShrink: 1 },
  summaryLargeText: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 0,
  },
  sideLargeText: {
    minHeight: normalize(30),
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
  },
  legendLargeText: { width: normalize(90) },
  rangeLargeText: { flex: 1 },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
  },
  legendMark: {
    width: normalize(22),
    height: normalize(12),
    borderRadius: normalize(6),
  },
  legendCurrent: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#6B7280',
  },
  legendMoved: {
    borderWidth: 2,
    borderColor: '#1344FF',
    backgroundColor: '#F0F4FF',
  },
  legendText: {
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Medium',
    color: '#4B5563',
  },
  arrow: { marginTop: normalize(18) },
  range: {
    fontSize: normalize(15),
    lineHeight: normalize(22),
    fontFamily: 'Pretendard-Medium',
    fontVariant: ['tabular-nums'],
    color: '#4B5563',
  },
  rangeLong: { fontSize: normalize(13), letterSpacing: -0.4 },
  rangeMoved: {
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  guide: {
    paddingTop: normalize(4),
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Medium',
    color: '#4B5563',
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthButton: {
    width: normalize(44),
    height: normalize(44),
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    fontVariant: ['tabular-nums'],
    color: '#1A1A1A',
  },
  weekdays: {
    flexDirection: 'row',
    marginBottom: normalize(4),
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    fontSize: normalize(13),
    fontFamily: 'Pretendard-SemiBold',
    color: '#4B5563',
  },
  sunday: { color: '#DC2626' },
  saturday: { color: '#1344FF' },
  week: {
    flexDirection: 'row',
    height: normalize(44),
  },
  mark: {
    position: 'absolute',
    top: (normalize(44) - MARK_HEIGHT) / 2,
    height: MARK_HEIGHT,
  },
  movedMark: {
    borderWidth: 2,
    borderColor: '#1344FF',
    backgroundColor: '#F0F4FF',
  },
  day: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startFace: {
    position: 'absolute',
    width: MARK_HEIGHT,
    height: MARK_HEIGHT,
    borderRadius: ROUND,
    backgroundColor: '#1344FF',
  },
  dayText: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-Regular',
    fontVariant: ['tabular-nums'],
    color: '#1A1A1A',
  },
  dayOutside: { color: '#D1D5DB' },
  dayMoved: {
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  dayStart: { color: '#FFFFFF' },
});
