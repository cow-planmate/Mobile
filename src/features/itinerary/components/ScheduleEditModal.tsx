import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Touch from '../../../components/ui/Touch';
import Plus from 'lucide-react-native/dist/esm/icons/plus';
import Minus from 'lucide-react-native/dist/esm/icons/minus';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import PopupModal from '../../../components/common/PopupModal';
import { normalize } from '../../../utils/normalize';
import { useAlert } from '../../../contexts/AlertContext';
import { keepWords } from '../../../utils/keepWords';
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
import DayList from './scheduleEdit/DayList';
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

type Step = 'main' | 'start';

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
  const [opened, setOpened] = useState(() => toPeriodDays(initialDays));
  const initial = withCurrentPlaces(opened, initialDays);
  const [draft, setDraft] = useState(() => emptyDraft(initialDays.length));
  const [notices, setNotices] = useState<Record<number, string | null>>({});
  const [step, setStep] = useState<Step>('main');

  const initialDaysRef = useRef(initialDays);
  initialDaysRef.current = initialDays;

  // 열 때의 일정으로 시작한다. 창이 열린 동안 다른 사람이 고쳐도 고르던 값은 지킨다.
  useEffect(() => {
    if (!visible) return;
    setOpened(toPeriodDays(initialDaysRef.current));
    setDraft(emptyDraft(initialDaysRef.current.length));
    setNotices({});
    setStep('main');
  }, [visible]);

  // 빠지는 날도 줄을 그어 남겨 두므로 목록은 저장할 날보다 길 수 있다.
  const rows = applyPeriodDraft(initial, {
    ...draft,
    count: Math.max(draft.count, initial.length),
  });
  const days = rows.slice(0, draft.count);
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
    ? `${changes.count || changes.times ? '' : '날짜만 '}${Math.abs(shift)}일 ${
        shift > 0 ? '뒤로' : '앞으로'
      } 옮겨요`
    : '전체 일정이 함께 움직여요';

  const isMin = count <= 1;
  const isMax = count >= MAX_TRIP_DAYS;
  const addLabel = isMax ? `최대 ${MAX_TRIP_DAYS}일` : '하루 추가';

  return (
    <>
      <PopupModal
        visible={visible && step === 'main'}
        title="여행 기간 변경"
        titleSize="small"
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
        <View style={styles.content}>
          <Touch
            style={styles.startCard}
            onPress={() => setStep('start')}
            accessibilityRole="button"
            accessibilityLabel={`출발일 바꾸기, ${formatShortMonthDayWeekday(
              start,
            )}`}
          >
            <View style={styles.startText}>
              <Text style={styles.startTitle}>출발일</Text>
              <Text style={[styles.note, changes.start && styles.noteChanged]}>
                {keepWords(startNote)}
              </Text>
            </View>
            <View style={styles.startDate}>
              {changes.start && (
                <Text style={styles.oldDate}>
                  {formatShortMonthDayWeekday(initial[0].date)}
                </Text>
              )}
              <Text style={styles.date}>
                {formatShortMonthDayWeekday(start)}
              </Text>
            </View>
            <ChevronRight
              size={normalize(18)}
              color="#646B78"
              strokeWidth={2}
            />
          </Touch>

          <DayList
            rows={rows}
            count={count}
            initial={initial}
            notices={notices}
            onChangeTimes={(index, times, notice) => {
              setDraft(prev => ({
                ...prev,
                times: { ...prev.times, [index]: times },
              }));
              setNotices(prev => ({ ...prev, [index]: notice }));
            }}
            onRestore={restored =>
              setDraft(prev => ({ ...prev, count: restored }))
            }
          />

          <View style={styles.countButtons}>
            <Touch
              style={[styles.countButton, isMin && styles.countButtonOff]}
              onPress={() => changeCount(-1)}
              disabled={isMin}
              accessibilityRole="button"
              accessibilityLabel="마지막 날 빼기"
              accessibilityState={{ disabled: isMin }}
            >
              <Minus
                size={normalize(16)}
                color={isMin ? '#8A919C' : '#1A1A1A'}
                strokeWidth={2.2}
              />
              <Text style={[styles.countText, isMin && styles.countTextOff]}>
                마지막 날 빼기
              </Text>
            </Touch>
            <Touch
              style={[styles.countButton, isMax && styles.countButtonOff]}
              onPress={() => changeCount(1)}
              disabled={isMax}
              accessibilityRole="button"
              accessibilityLabel={addLabel}
              accessibilityState={{ disabled: isMax }}
            >
              <Plus
                size={normalize(16)}
                color={isMax ? '#8A919C' : '#1A1A1A'}
                strokeWidth={2.2}
              />
              <Text style={[styles.countText, isMax && styles.countTextOff]}>
                {addLabel}
              </Text>
            </Touch>
          </View>
        </View>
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
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    flexShrink: 1,
    paddingHorizontal: normalize(16),
  },
  startCard: {
    minHeight: normalize(64),
    marginBottom: normalize(4),
    paddingVertical: normalize(8),
    paddingLeft: normalize(16),
    paddingRight: normalize(12),
    borderRadius: normalize(14),
    backgroundColor: '#F1F3F5',
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
  },
  startText: {
    flex: 1,
    minWidth: 0,
    gap: normalize(1),
  },
  startTitle: {
    fontSize: normalize(16),
    lineHeight: normalize(22),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  note: {
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
    fontVariant: ['tabular-nums'],
    color: '#646B78',
  },
  noteChanged: {
    fontFamily: 'Pretendard-Bold',
    color: '#1344FF',
  },
  startDate: { alignItems: 'flex-end' },
  oldDate: {
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
    fontVariant: ['tabular-nums'],
    textDecorationLine: 'line-through',
    color: '#646B78',
  },
  date: {
    fontSize: normalize(16),
    lineHeight: normalize(22),
    fontFamily: 'Pretendard-Bold',
    fontVariant: ['tabular-nums'],
    color: '#1A1A1A',
  },
  countButtons: {
    flexDirection: 'row',
    gap: normalize(8),
    paddingTop: normalize(10),
    paddingBottom: normalize(12),
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  countButton: {
    flex: 1,
    height: normalize(44),
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: normalize(12),
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(6),
  },
  countButtonOff: {
    borderColor: '#E5E7EB',
    backgroundColor: '#F8F9FA',
  },
  countText: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-SemiBold',
    color: '#1A1A1A',
  },
  countTextOff: { color: '#8A919C' },
});
