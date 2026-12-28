import React, { useEffect, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Plus from 'lucide-react-native/dist/esm/icons/plus';
import Minus from 'lucide-react-native/dist/esm/icons/minus';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import PopupModal from '../../../components/common/PopupModal';
import { normalize } from '../../../utils/normalize';
import { useAlert } from '../../../contexts/AlertContext';
import { keepWords } from '../../../utils/keepWords';
import { useTextScale } from '../../../utils/textScale';
import { formatShortMonthDayWeekday } from '../../../utils/timeUtils';
import {
  applyPeriodDraft,
  diffDays,
  getPeriodChanges,
  getRemovedPlaces,
  getSaveLabel,
  MAX_TRIP_DAYS,
  PeriodDay,
  PeriodDraft,
  toPeriodDays,
  withCurrentPlaces,
} from '../utils/scheduleEditDraft';
import DayTimesSheet from './scheduleEdit/DayTimesSheet';
import DepartureDateSheet from './scheduleEdit/DepartureDateSheet';
import SheetButton from './scheduleEdit/SheetButton';

type ScheduleEditModalProps = {
  visible: boolean;
  initialDays: {
    timetableId?: number | null;
    date: Date;
    startTime?: string;
    endTime?: string;
    places?: any[];
  }[];
  onClose: () => void;
  onConfirm: (days: (PeriodDay & { dayNumber: number })[]) => void;
};

type Step = 'main' | 'start' | 'times';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const emptyDraft = (count: number): PeriodDraft => ({
  shift: 0,
  count,
  times: {},
});

/** 여행 기간 변경. 바꾼 내용을 모아 두었다가 아래 버튼을 누를 때 한 번에 저장한다. */
export default function ScheduleEditModal({
  visible,
  initialDays,
  onClose,
  onConfirm,
}: ScheduleEditModalProps) {
  const { showAlert } = useAlert();
  const isLargeText = useTextScale() > 1;
  const [opened, setOpened] = useState(() => toPeriodDays(initialDays));
  const initial = withCurrentPlaces(opened, initialDays);
  const [draft, setDraft] = useState(() => emptyDraft(initialDays.length));
  const [step, setStep] = useState<Step>('main');

  const initialDaysRef = useRef(initialDays);
  initialDaysRef.current = initialDays;

  // 열 때의 일정으로 시작한다. 창이 열린 동안 다른 사람이 고쳐도 고르던 값은 지킨다.
  useEffect(() => {
    if (!visible) return;
    setOpened(toPeriodDays(initialDaysRef.current));
    setDraft(emptyDraft(initialDaysRef.current.length));
    setStep('main');
  }, [visible]);

  const days = applyPeriodDraft(initial, draft);
  if (initial.length === 0 || days.length === 0) return null;

  const start = days[0].date;
  const end = days[days.length - 1].date;
  const { count, shift } = draft;
  const changes = getPeriodChanges(initial, draft);
  const hasChanges = changes.start || changes.count || changes.times;
  const removed = getRemovedPlaces(initial, count);

  const changeCount = (amount: number) =>
    setDraft(prev => ({
      ...prev,
      // 이미 최대 일수를 넘긴 일정도 줄일 때는 하루씩만 줄인다.
      count:
        amount > 0
          ? Math.max(prev.count, Math.min(MAX_TRIP_DAYS, prev.count + amount))
          : Math.max(1, prev.count + amount),
    }));

  const save = () =>
    onConfirm(days.map((day, index) => ({ ...day, dayNumber: index + 1 })));

  const handleSave = () => {
    if (!removed) {
      save();
      return;
    }
    showAlert({
      title: `${removed.label}를 삭제할까요?`,
      message: `${removed.label}에 넣은 장소도 함께 사라져요.`,
      buttons: [
        { text: '취소', style: 'cancel' },
        { text: '삭제', style: 'destructive', onPress: save },
      ],
    });
  };

  const startNote = changes.start
    ? `${changes.count ? '' : '날짜만 '}${Math.abs(shift)}일 ${
        shift > 0 ? '뒤로' : '앞으로'
      } 옮겨요`
    : '옮기면 전체 일정이 함께 움직여요';

  const countNote = removed
    ? `${removed.label} 장소 ${removed.placeCount}곳 삭제`
    : count >= MAX_TRIP_DAYS
    ? `최대 ${MAX_TRIP_DAYS}일까지 만들 수 있어요`
    : `${end.getMonth() + 1}월 ${end.getDate()}일(${
        WEEKDAYS[end.getDay()]
      })까지`;

  const isMin = count <= 1;
  const isMax = count >= MAX_TRIP_DAYS;

  return (
    <>
      <PopupModal
        visible={visible && step === 'main'}
        accessibilityLabel="여행 기간 변경"
        compactHeader
        onClose={onClose}
        footerDivider
        footer={
          <SheetButton
            label={getSaveLabel(initial, draft)}
            disabled={!hasChanges}
            onPress={handleSave}
          />
        }
      >
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity
            style={[styles.row, isLargeText && styles.rowLargeText]}
            onPress={() => setStep('start')}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`출발일 바꾸기, ${formatShortMonthDayWeekday(
              start,
            )}`}
          >
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>출발일</Text>
              <Text style={[styles.note, changes.start && styles.noteChanged]}>
                {isLargeText ? keepWords(startNote) : startNote}
              </Text>
            </View>
            {changes.start ? (
              <View style={styles.movedDate}>
                <Text style={styles.oldDate}>
                  {formatShortMonthDayWeekday(initial[0].date)}
                </Text>
                <Text style={styles.newDate}>
                  {formatShortMonthDayWeekday(start)}
                </Text>
              </View>
            ) : (
              <Text style={styles.date}>
                {formatShortMonthDayWeekday(start)}
              </Text>
            )}
            <ChevronRight
              size={normalize(18)}
              color="#6B7280"
              strokeWidth={2}
            />
          </TouchableOpacity>

          <View style={[
              styles.row,
              styles.divided,
              isLargeText && styles.rowLargeText,
            ]}>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>여행 일수</Text>
              <Text
                style={[
                  styles.note,
                  (changes.count || isMax) && styles.noteChanged,
                  removed && styles.noteDanger,
                ]}
              >
                {countNote}
              </Text>
            </View>
            <View style={styles.counter}>
              <TouchableOpacity
                style={[styles.counterButton, isMin && styles.counterButtonOff]}
                onPress={() => changeCount(-1)}
                disabled={isMin}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="하루 줄이기"
                accessibilityState={{ disabled: isMin }}
              >
                <Minus
                  size={normalize(16)}
                  color={isMin ? '#B8BFC9' : '#1A1A1A'}
                  strokeWidth={2.2}
                />
              </TouchableOpacity>
              <Text style={styles.count}>{count}일</Text>
              <TouchableOpacity
                style={[styles.counterButton, isMax && styles.counterButtonOff]}
                onPress={() => changeCount(1)}
                disabled={isMax}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="하루 늘리기"
                accessibilityState={{ disabled: isMax }}
              >
                <Plus
                  size={normalize(16)}
                  color={isMax ? '#B8BFC9' : '#1A1A1A'}
                  strokeWidth={2.2}
                />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.row,
              styles.divided,
              isLargeText && styles.rowLargeText,
            ]}
            onPress={() => setStep('times')}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="하루 시간 바꾸기"
          >
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>하루 시간</Text>
              <Text style={styles.note}>일차마다 시작하고 마치는 시간</Text>
            </View>
            <ChevronRight
              size={normalize(18)}
              color="#6B7280"
              strokeWidth={2}
            />
          </TouchableOpacity>
        </ScrollView>
      </PopupModal>

      <DepartureDateSheet
        visible={visible && step === 'start'}
        currentStart={initial[0].date}
        selectedStart={start}
        span={diffDays(start, end)}
        dayCount={count}
        onClose={() => setStep('main')}
        onSelect={date => {
          setDraft(prev => ({
            ...prev,
            shift: diffDays(initial[0].date, date),
          }));
          setStep('main');
        }}
      />

      <DayTimesSheet
        visible={visible && step === 'times'}
        days={days}
        onClose={() => setStep('main')}
        onDone={times => {
          setDraft(prev => ({ ...prev, times: { ...prev.times, ...times } }));
          setStep('main');
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(18),
  },
  row: {
    minHeight: normalize(72),
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
  },
  rowLargeText: { paddingVertical: normalize(10) },
  divided: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  rowTitle: {
    fontSize: normalize(16),
    lineHeight: normalize(22),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  note: {
    marginTop: normalize(2),
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
    fontVariant: ['tabular-nums'],
    color: '#6B7280',
  },
  noteChanged: {
    fontFamily: 'Pretendard-Bold',
    color: '#1344FF',
  },
  noteDanger: {
    fontFamily: 'Pretendard-Bold',
    color: '#DC2626',
  },
  date: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-SemiBold',
    fontVariant: ['tabular-nums'],
    color: '#1A1A1A',
  },
  movedDate: { alignItems: 'flex-end' },
  oldDate: {
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
    fontVariant: ['tabular-nums'],
    textDecorationLine: 'line-through',
    color: '#6B7280',
  },
  newDate: {
    marginTop: normalize(2),
    fontSize: normalize(16),
    lineHeight: normalize(22),
    fontFamily: 'Pretendard-Bold',
    fontVariant: ['tabular-nums'],
    color: '#1A1A1A',
  },
  counter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
  },
  counterButton: {
    width: normalize(44),
    height: normalize(44),
    borderRadius: normalize(22),
    backgroundColor: '#F1F3F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterButtonOff: { backgroundColor: '#F8F9FA' },
  count: {
    minWidth: normalize(40),
    textAlign: 'center',
    fontSize: normalize(18),
    fontFamily: 'Pretendard-Bold',
    fontVariant: ['tabular-nums'],
    color: '#1A1A1A',
  },
});
