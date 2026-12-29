import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  useWindowDimensions,
} from 'react-native';

import PopupModal from './PopupModal';
import ChevronLeft from 'lucide-react-native/dist/esm/icons/chevron-left';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import { normalize } from '../../utils/normalize';
import { useTextScale } from '../../utils/textScale';
import { styles, COLORS } from './CalendarModal.styles';

type CalendarModalProps = {
  visible: boolean;
  onClose: () => void;
  onConfirm: (dates: { startDate: Date; endDate: Date }) => void;
  initialStartDate?: Date;
  initialEndDate?: Date;
  onDone?: () => void;
  /** 'next'는 다음 창이 이어질 때 "다음", 'last'는 여기서 끝날 때 "완료". */
  doneAction?: 'next' | 'last';
  /** 여행 일수가 이미 정해져 있을 때 준다. 출발일만 고르면 끝 날은 따라 정해진다. */
  fixedDays?: number;
  /** 아래 버튼에 적을 동작. */
  doneLabel?: string;
};

interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean;
  dayNumber: number;
}

const WEEK_DAYS = ['일', '월', '화', '수', '목', '금', '토'];

const MAX_RANGE_DAYS = 30;

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

const daysBetween = (from: Date, to: Date) =>
  Math.round((to.getTime() - from.getTime()) / 86400000) + 1;

export default function CalendarModal({
  visible,
  onClose,
  onConfirm,
  initialStartDate,
  initialEndDate,
  onDone,
  doneAction = 'last',
  fixedDays,
  doneLabel,
}: CalendarModalProps) {
  const isLargeText = useTextScale() > 1;
  const { height: winHeight } = useWindowDimensions();
  // 작은 화면에서는 마지막 주가 잘리지 않게 창을 키운다.
  const heightRatio = isLargeText
    ? 0.79
    : Math.min(0.8, Math.max(0.67, normalize(536) / winHeight));
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);

  const [notice, setNotice] = useState<string | null>(null);

  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());

  const todayStart = useMemo(() => startOfDay(new Date()), []);

  useEffect(() => {
    if (visible) {
      const start = initialStartDate || null;
      const end = initialEndDate || null;
      setStartDate(start);
      setEndDate(end);
      setNotice(null);

      const baseDate = start || new Date();
      setCurrentYear(baseDate.getFullYear());
      setCurrentMonth(baseDate.getMonth());
    }
  }, [visible, initialStartDate, initialEndDate]);

  const daysGrid = useMemo<CalendarDay[]>(() => {
    const grid: CalendarDay[] = [];
    const firstDay = new Date(currentYear, currentMonth, 1);
    const startDayOfWeek = firstDay.getDay(); 
    const totalDays = new Date(currentYear, currentMonth + 1, 0).getDate();
    const prevTotalDays = new Date(currentYear, currentMonth, 0).getDate();

    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const prevDayNum = prevTotalDays - i;
      const date = new Date(currentYear, currentMonth - 1, prevDayNum);
      grid.push({
        date,
        isCurrentMonth: false,
        dayNumber: prevDayNum,
      });
    }

    for (let i = 1; i <= totalDays; i++) {
      const date = new Date(currentYear, currentMonth, i);
      grid.push({
        date,
        isCurrentMonth: true,
        dayNumber: i,
      });
    }

    const remaining = 42 - grid.length;
    for (let i = 1; i <= remaining; i++) {
      const date = new Date(currentYear, currentMonth + 1, i);
      grid.push({
        date,
        isCurrentMonth: false,
        dayNumber: i,
      });
    }

    return grid;
  }, [currentYear, currentMonth]);

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(prev => prev - 1);
    } else {
      setCurrentMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(prev => prev + 1);
    } else {
      setCurrentMonth(prev => prev + 1);
    }
  };

  const onDayPress = useCallback(
    (date: Date, isCurrentMonth: boolean) => {

      const targetDate = startOfDay(date);

      if (!isCurrentMonth) {
        setCurrentYear(targetDate.getFullYear());
        setCurrentMonth(targetDate.getMonth());
      }

      setNotice(null);

      if (fixedDays) {
        setStartDate(targetDate);
        setEndDate(
          new Date(
            targetDate.getFullYear(),
            targetDate.getMonth(),
            targetDate.getDate() + fixedDays - 1,
          ),
        );
        return;
      }

      if (!startDate || (startDate && endDate)) {
        setStartDate(targetDate);
        setEndDate(null);
        return;
      }

      if (targetDate < startDate) {
        setStartDate(targetDate);
        setEndDate(null);
        return;
      }

      if (daysBetween(startDate, targetDate) > MAX_RANGE_DAYS) {
        setNotice(`한 번에 최대 ${MAX_RANGE_DAYS}일까지 선택할 수 있어요`);
        return;
      }

      setEndDate(targetDate);
    },
    [startDate, endDate, fixedDays],
  );

  // 날짜는 아래 버튼을 눌렀을 때만 정해진다. 닫기·배경·뒤로 가기는 고르던 것을 버린다.
  const handleDone = () => {
    if (!startDate) return;
    onConfirm({ startDate, endDate: endDate ?? startDate });
    onDone?.();
  };

  // 고른 기간을 "12월 23일(수) ~ 28일(월)"과 "5박 6일"로 나눠 만든다.
  // 출발일만 골랐으면 뒤쪽에 다음에 할 일을 적는다.
  const formatSelectedRange = () => {
    if (!startDate) {
      if (!fixedDays) return null;
      return {
        range: '출발일을 골라 주세요',
        note:
          fixedDays === 1
            ? '당일치기 일정'
            : `${fixedDays - 1}박 ${fixedDays}일 일정`,
      };
    }
    const fmt = (d: Date, withMonth: boolean) =>
      `${withMonth ? `${d.getMonth() + 1}월 ` : ''}${d.getDate()}일(${
        WEEK_DAYS[d.getDay()]
      })`;
    if (!endDate) {
      return { range: fmt(startDate, true), note: '돌아오는 날을 골라 주세요' };
    }
    // daysBetween은 시작·끝날을 모두 센 날 수라, 박 수는 하나 적다.
    const nights = daysBetween(startDate, endDate) - 1;
    if (nights === 0) {
      return { range: fmt(startDate, true), note: '당일치기' };
    }
    const sameMonth =
      startDate.getFullYear() === endDate.getFullYear() &&
      startDate.getMonth() === endDate.getMonth();
    return {
      range: `${fmt(startDate, true)} ~ ${fmt(endDate, !sameMonth)}`,
      note: `${nights}박 ${nights + 1}일`,
    };
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const selectedRange = formatSelectedRange();

  return (
    <PopupModal
      visible={visible}
      accessibilityLabel={fixedDays ? '출발일 선택' : '여행 기간 선택'}
      footerDivider
      onClose={onClose}
      onDone={handleDone}
      doneAction={doneAction}
      // 이대로 누르면 하루짜리가 되는 것을 미리 알린다.
      doneLabel={
        doneLabel ?? (startDate && !endDate ? '당일치기로 정하기' : undefined)
      }
      doneDisabled={!startDate}
      size="fixed"
      fixedHeightRatio={heightRatio}
    >
      <View style={styles.headerDivider} />
      {/* 글자 자리는 처음부터 잡아 둔다. 날짜를 고를 때 달력이 밀리지 않게 하기 위해서다.
          아무것도 고르지 않았을 때는 안내 문구를 두지 않는다. 일수가 정해져 있으면
          출발일만 고르면 된다는 것을 미리 알린다. */}
      <View
        style={[styles.rangeSlot, isLargeText && styles.rangeSlotLargeText]}
      >
        {notice != null ? (
          <Text style={[styles.rangeLabel, styles.rangeLabelNotice]}>
            {notice}
          </Text>
        ) : (
          selectedRange && (
            <Text style={styles.rangeLabel}>
              {selectedRange.range}
              <Text style={styles.rangeDuration}>
                {/* 글자를 키우면 한 줄에 들어가지 않아 아랫줄에 적는다. */}
                {isLargeText ? '\n' : ' · '}
                {selectedRange.note}
              </Text>
            </Text>
          )
        )}
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.calendarContainer}>

            <View style={styles.monthNavRow}>
              <TouchableOpacity
                style={styles.monthNavButton}
                onPress={handlePrevMonth}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel="이전 달"
              >
                <ChevronLeft size={20} color={COLORS.subtext} strokeWidth={2} />
              </TouchableOpacity>
              <Text style={styles.monthLabel}>
                {currentYear}년 {currentMonth + 1}월
              </Text>
              <TouchableOpacity
                style={styles.monthNavButton}
                onPress={handleNextMonth}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel="다음 달"
              >
                <ChevronRight size={20} color={COLORS.subtext} strokeWidth={2} />
              </TouchableOpacity>
            </View>

            <View style={styles.weekDaysRow}>
              {WEEK_DAYS.map((day, idx) => (
                <View key={idx} style={styles.weekDayCell}>
                  <Text
                    style={[
                      styles.weekDayText,
                      idx === 0 && { color: COLORS.danger },
                      idx === 6 && { color: COLORS.weekendBlue },
                    ]}
                  >
                    {day}
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.daysGrid}>
              {daysGrid.map((item, index) => {
                const itemTime = new Date(
                  item.date.getFullYear(),
                  item.date.getMonth(),
                  item.date.getDate()
                ).getTime();

                const startTime = startDate ? startDate.getTime() : null;
                const endTime = endDate ? endDate.getTime() : null;

                const isStart = startTime !== null && itemTime === startTime;
                const isEnd = endTime !== null && itemTime === endTime;
                const isBetween =
                  startTime !== null &&
                  endTime !== null &&
                  itemTime > startTime &&
                  itemTime < endTime;

                const isSelected = isStart || isEnd;
                const isRangeActive = startTime !== null && endTime !== null;

                const isPast = itemTime < todayStart.getTime();

                const dayLabel = `${item.date.getFullYear()}년 ${item.date.getMonth() + 1}월 ${item.date.getDate()}일 ${WEEK_DAYS[item.date.getDay()]}요일`;

                return (
                  <TouchableOpacity
                    key={index}
                    style={styles.dayCell}
                    onPress={() => onDayPress(item.date, item.isCurrentMonth)}
                    disabled={isPast}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel={dayLabel}
                    accessibilityState={{ selected: isSelected, disabled: isPast }}
                  >

                    {isRangeActive && (isBetween || isStart || isEnd) && (
                      <View
                        style={[
                          styles.rangeBg,
                          isStart && styles.rangeBgStart,
                          isEnd && styles.rangeBgEnd,
                          index % 7 === 0 && styles.rangeBgWrapLeft,
                          index % 7 === 6 && styles.rangeBgWrapRight,
                        ]}
                      />
                    )}

                    <View
                      style={[
                        styles.dayCircle,
                        isSelected && styles.dayCircleSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayText,
                          isToday(item.date) && !isSelected && styles.dayTextToday,
                          // 앞뒤 달 날짜도 누를 수 있으므로 회색까지만, 누를 수 없는 지난 날짜는 가장 흐리게 둔다.
                          !item.isCurrentMonth && styles.dayTextOutside,
                          isPast && styles.dayTextPast,
                          isSelected && styles.dayTextSelected,
                        ]}
                      >
                        {item.dayNumber}
                      </Text>
                      {isToday(item.date) && !isSelected && (
                        <Text style={styles.todayLabel}>오늘</Text>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
      </ScrollView>
    </PopupModal>
  );
}
