import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Touch from '../../../../components/ui/Touch';
import { useAlert } from '../../../../contexts/AlertContext';
import { keepWords } from '../../../../utils/keepWords';
import { normalize } from '../../../../utils/normalize';
import { useTextScale } from '../../../../utils/textScale';
import {
  DAY_END_DISPLAY,
  formatShortMonthDayWeekday,
  normalizeTime,
  toWireTime,
} from '../../../../utils/timeUtils';
import {
  coverPlaces,
  DayTimes,
  getCoverNotice,
  getDayTimeError,
  PeriodDay,
} from '../../utils/scheduleEditDraft';
import TimeWheelModal from './TimeWheelModal';

type Props = {
  /** 빠지는 날까지 담은 목록. */
  rows: PeriodDay[];
  /** 남는 일수. 이 뒤의 줄은 빠지는 날이다. */
  count: number;
  /** 원래 일정. 새로 넣은 날과 시간을 바꾼 날을 가려낸다. */
  initial: PeriodDay[];
  /** 고른 시간을 장소에 맞춰 넓힌 날과 그 이유. */
  notices: Record<number, string | null>;
  onChangeTimes: (
    index: number,
    times: DayTimes,
    notice: string | null,
  ) => void;
  /** 이 일수까지 되살린다. */
  onRestore: (count: number) => void;
};

type Picking = { index: number; startTime: string | null };

const MIDNIGHT = '00:00';
const ROW_HEIGHT = 66;
/** 날이 늘거나 줄어도 창 크기가 그대로이도록 이만큼만 보이고 나머지는 스크롤한다. */
const VISIBLE_ROWS = 4;

const formatRange = ({ startTime, endTime }: DayTimes) =>
  `${normalizeTime(startTime)} ~ ${normalizeTime(endTime)}`;

/** 일차마다 날짜·장소 수·하루 시간을 보여 준다. 시작을 고르면 이어서 종료를 고른다. */
export default function DayList({
  rows,
  count,
  initial,
  notices,
  onChangeTimes,
  onRestore,
}: Props) {
  const { showAlert } = useAlert();
  const textScale = useTextScale();
  const isLargeText = textScale > 1;
  const rowHeight = normalize(
    isLargeText ? Math.round(ROW_HEIGHT * textScale * 0.95) : ROW_HEIGHT,
  );
  const [picking, setPicking] = useState<Picking | null>(null);
  const [isScrolled, setScrolled] = useState(false);

  const scrollRef = useRef<ScrollView>(null);
  const offset = useRef(0);
  const viewport = useRef(0);
  const layouts = useRef<Record<number, { y: number; height: number }>>({});
  /** 아직 그려지지 않아 자리를 잰 뒤에 보여 줄 줄. */
  const pending = useRef<number | null>(null);

  const reveal = (index: number) => {
    const row = layouts.current[index];
    if (!row) return;
    const bottom = row.y + row.height;
    if (row.y < offset.current) {
      scrollRef.current?.scrollTo({ y: row.y, animated: true });
    } else if (bottom > offset.current + viewport.current) {
      scrollRef.current?.scrollTo({
        y: bottom - viewport.current,
        animated: true,
      });
    }
  };

  // 날을 빼거나 더하면 바뀐 줄이 보이게 옮긴다.
  const lastCount = useRef(count);
  const rowCount = rows.length;
  useEffect(() => {
    if (lastCount.current === count) return;
    const removed = count < lastCount.current;
    lastCount.current = count;
    Object.keys(layouts.current).forEach(key => {
      if (Number(key) >= rowCount) delete layouts.current[Number(key)];
    });
    const target = Math.min(removed ? count : count - 1, rowCount - 1);
    pending.current = layouts.current[target] ? null : target;
    reveal(target);
  }, [count, rowCount]);

  const handlePick = (time: string) => {
    if (!picking) return;
    if (picking.startTime === null) {
      setPicking({ ...picking, startTime: `${time}:00` });
      return;
    }
    const next = {
      startTime: picking.startTime,
      // 마치는 시간의 00:00은 그날의 끝(24:00)이다.
      endTime: toWireTime(time === MIDNIGHT ? DAY_END_DISPLAY : time),
    };
    setPicking(null);
    const error = getDayTimeError(picking.index + 1, next);
    if (error) {
      showAlert(error);
      return;
    }
    const { places } = rows[picking.index];
    const notice = getCoverNotice(next, places);
    // 안내가 붙어 줄이 길어지면 그 줄이 다 보이게 한다.
    pending.current = notice && !notices[picking.index] ? picking.index : null;
    onChangeTimes(picking.index, coverPlaces(next, places), notice);
  };

  const isPickingEnd = picking !== null && picking.startTime !== null;
  const pickingTimes = picking ? rows[picking.index] : undefined;
  const endTime = normalizeTime(pickingTimes?.endTime);
  const wheelTime = isPickingEnd
    ? endTime === DAY_END_DISPLAY
      ? MIDNIGHT
      : endTime
    : (pickingTimes?.startTime ?? MIDNIGHT).substring(0, 5);

  const renderRow = (day: PeriodDay, index: number) => {
    const isRemoved = index >= count;
    const original: PeriodDay | undefined = initial[index];
    const range = formatRange(day);
    const isTimeChanged = !!original && formatRange(original) !== range;
    const placeCount = day.places.length;
    const places = placeCount > 0 ? `장소 ${placeCount}곳` : '장소 없음';
    const status = isRemoved
      ? placeCount > 0
        ? `${places} 삭제`
        : '삭제'
      : !original
      ? '새로 추가'
      : isTimeChanged
      ? `${places} · 시간 변경`
      : places;
    const notice = isRemoved ? null : notices[index];
    return (
      <View
        key={index}
        style={index > 0 && styles.divided}
        onLayout={({ nativeEvent: { layout } }) => {
          layouts.current[index] = layout;
          if (pending.current !== index) return;
          pending.current = null;
          reveal(index);
        }}
      >
        <View
          style={[
            styles.row,
            isLargeText && styles.rowLargeText,
            { minHeight: rowHeight },
          ]}
        >
          <View style={styles.rowText} accessible>
            <Text style={[styles.dayLabel, isRemoved && styles.struck]}>
              {index + 1}일차
              <Text style={[styles.date, isRemoved && styles.struckDate]}>
                {`${isLargeText ? ' ' : '  '}${formatShortMonthDayWeekday(
                  day.date,
                )}`}
              </Text>
            </Text>
            <Text
              style={[
                styles.status,
                !isRemoved &&
                  (!original || isTimeChanged) &&
                  styles.statusChanged,
                isRemoved && styles.statusDanger,
              ]}
            >
              {status}
            </Text>
          </View>
          <Touch
            style={[styles.rowButton, isLargeText && styles.rowButtonLargeText]}
            onPress={() =>
              isRemoved
                ? onRestore(index + 1)
                : setPicking({ index, startTime: null })
            }
            accessibilityRole="button"
            accessibilityLabel={
              isRemoved
                ? `${index + 1}일차 되돌리기`
                : `${index + 1}일차 시간 바꾸기, ${range}`
            }
          >
            <Text style={styles.rowButtonText}>
              {isRemoved ? '되돌리기' : range}
            </Text>
          </Touch>
        </View>
        {!!notice && (
          <Text
            style={styles.notice}
            accessibilityLabel={notice}
            accessibilityLiveRegion="polite"
          >
            {keepWords(notice)}
          </Text>
        )}
      </View>
    );
  };

  return (
    <View style={styles.frame}>
      <ScrollView
        ref={scrollRef}
        style={[
          styles.list,
          { height: rowHeight * VISIBLE_ROWS + VISIBLE_ROWS - 1 },
        ]}
        contentContainerStyle={styles.listContent}
        scrollEventThrottle={16}
        onLayout={({ nativeEvent }) => {
          viewport.current = nativeEvent.layout.height;
        }}
        onScroll={({ nativeEvent }) => {
          offset.current = nativeEvent.contentOffset.y;
          setScrolled(nativeEvent.contentOffset.y > 1);
        }}
      >
        {rows.map(renderRow)}
      </ScrollView>
      {isScrolled && <View style={styles.topDivider} pointerEvents="none" />}

      <TimeWheelModal
        visible={picking !== null}
        title={`${(picking?.index ?? 0) + 1}일차 ${
          isPickingEnd ? '종료' : '시작'
        } 시간`}
        initialTime={wheelTime}
        onCancel={() => setPicking(null)}
        onConfirm={handlePick}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // 화면이 낮으면 목록만 줄어들고 위아래 칸은 그대로 남는다.
  frame: { flexShrink: 1 },
  list: {
    flexGrow: 0,
    flexShrink: 1,
    // 스크롤 막대가 시간 버튼에 겹치지 않게 창 여백에 둔다.
    marginRight: normalize(-16),
  },
  listContent: { paddingRight: normalize(16) },
  topDivider: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
  },
  rowLargeText: { paddingVertical: normalize(6) },
  divided: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    gap: normalize(2),
  },
  dayLabel: {
    fontSize: normalize(16),
    lineHeight: normalize(22),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  date: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Regular',
    fontVariant: ['tabular-nums'],
    color: '#4B5563',
  },
  struck: {
    textDecorationLine: 'line-through',
    color: '#646B78',
  },
  struckDate: { color: '#646B78' },
  status: {
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
    fontVariant: ['tabular-nums'],
    color: '#646B78',
  },
  statusChanged: {
    fontFamily: 'Pretendard-Bold',
    color: '#1344FF',
  },
  statusDanger: {
    fontFamily: 'Pretendard-Bold',
    color: '#CF2020',
  },
  notice: {
    marginBottom: normalize(12),
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-SemiBold',
    color: '#B45309',
  },
  rowButton: {
    height: normalize(44),
    paddingHorizontal: normalize(14),
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowButtonLargeText: { paddingHorizontal: normalize(10) },
  rowButtonText: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-SemiBold',
    fontVariant: ['tabular-nums'],
    color: '#1A1A1A',
  },
});
