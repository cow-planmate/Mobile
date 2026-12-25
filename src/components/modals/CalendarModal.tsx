import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';

import PopupModal from './PopupModal';
import ChevronLeft from 'lucide-react-native/dist/esm/icons/chevron-left';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import { useTextScale } from '../../utils/textScale';
import { styles, COLORS } from './CalendarModal.styles';

type CalendarModalProps = {
  visible: boolean;
  onClose: () => void;
  onConfirm: (dates: { startDate: Date; endDate: Date }) => void;
  initialStartDate?: Date;
  initialEndDate?: Date;
  onDone?: () => void;
  /**
   * 고른 즉시 반영할지, 완료를 눌렀을 때만 반영할지.
   *
   * 일정 생성처럼 입력 칸을 채우기만 하는 곳은 'select'가 맞다. 다만 확정이
   * 곧 되돌리기 어려운 동작인 곳(피드 일정 가져오기)에서 즉시 반영하면
   * 사용자가 날짜만 고르다가 일정을 복사해 버린다. 그래서 기본은 'done'이다.
   */
  applyOn?: 'select' | 'done';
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
  applyOn = 'done',
}: CalendarModalProps) {
  const isLargeText = useTextScale() > 1;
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
      if (applyOn === 'select') {
        onConfirm({ startDate, endDate: targetDate });
      }
    },
    [startDate, endDate, onConfirm, applyOn],
  );

  // 완료를 눌러도 PopupModal이 이어서 onClose를 부르므로 확정은 한 쪽에서만 한다.
  const handleDone = () => {
    // 날짜를 하나도 고르지 않았으면 아무 일도 하지 않는다.
    if (!startDate) return;
    if (applyOn === 'done') {
      onConfirm({ startDate, endDate: endDate ?? startDate });
    }
    onDone?.();
  };

  // 즉시 반영일 때만, 시작일만 고른 채로 닫으면 당일치기로 확정한다.
  const handleClose = () => {
    if (applyOn === 'select' && startDate && !endDate) {
      onConfirm({ startDate, endDate: startDate });
    }
    onClose();
  };

  // 고른 기간을 "12월 23일(수) ~ 28일(월)"과 "5박 6일"로 나눠 만든다.
  const formatSelectedRange = () => {
    if (!startDate) return null;
    const fmt = (d: Date, withMonth: boolean) =>
      `${withMonth ? `${d.getMonth() + 1}월 ` : ''}${d.getDate()}일(${
        WEEK_DAYS[d.getDay()]
      })`;
    if (!endDate) return { range: fmt(startDate, true), duration: null };
    // daysBetween은 시작·끝날을 모두 센 날 수라, 박 수는 하나 적다.
    const nights = daysBetween(startDate, endDate) - 1;
    if (nights === 0) {
      return { range: fmt(startDate, true), duration: '당일치기' };
    }
    const sameMonth =
      startDate.getFullYear() === endDate.getFullYear() &&
      startDate.getMonth() === endDate.getMonth();
    return {
      range: `${fmt(startDate, true)} ~ ${fmt(endDate, !sameMonth)}`,
      duration: `${nights}박 ${nights + 1}일`,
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
      accessibilityLabel="여행 기간 선택"
      footerDivider
      onClose={handleClose}
      onDone={handleDone}
      // 일정 생성 흐름(select)에서는 다음 팝업이 이어지고, 피드에서 일정을 가져올
      // 때(done)는 여기서 끝난다. 버튼 문구도 그에 맞춘다.
      doneAction={applyOn === 'select' ? 'next' : 'last'}
      doneDisabled={!startDate}
      size="fixed"
      fixedHeightRatio={isLargeText ? 0.79 : 0.67}
    >
      <View style={styles.headerDivider} />
      {/* 글자 자리는 처음부터 잡아 둔다. 날짜를 고를 때 달력이 밀리지 않게 하기 위해서다.
          아무것도 고르지 않았을 때는 안내 문구를 두지 않는다. */}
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
              {selectedRange.duration && (
                <Text style={styles.rangeDuration}>
                  {/* 글자를 키우면 한 줄에 들어가지 않아 아랫줄에 적는다. */}
                  {isLargeText ? '\n' : ' · '}
                  {selectedRange.duration}
                </Text>
              )}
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
                          isPast && styles.dayTextPast,
                          // 이전·다음 달 날짜는 실제 달력처럼 이어 보이되 흐리게 둔다.
                          !item.isCurrentMonth && styles.dayTextOutside,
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
