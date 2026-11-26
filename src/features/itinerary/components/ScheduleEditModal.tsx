import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import DatePicker from 'react-native-date-picker';
import Plus from 'lucide-react-native/dist/esm/icons/plus';
import Minus from 'lucide-react-native/dist/esm/icons/minus';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import PopupModal from '../../../components/common/PopupModal';
import { SectionHeader } from '../../../components/ui';
import { normalize } from '../../../utils/normalize';
import { tokens } from '../../../theme/tokens';
import { useAlert } from '../../../contexts/AlertContext';
import {
  timeToMinutes,
  timeToDate,
  normalizeTime,
} from '../../../utils/timeUtils';
import { findInvalidDateOrder } from '../utils/scheduleEditSync';

type DayConfig = {
  dayNumber: number;
  date: Date;
  startTime: string;
  endTime: string;
  places?: any[];
};

type ScheduleEditModalProps = {
  visible: boolean;
  initialDays: {
    date: Date;
    startTime?: string;
    endTime?: string;
    places?: any[];
  }[];
  onClose: () => void;
  onConfirm: (days: DayConfig[]) => void;
};

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export default function ScheduleEditModal({
  visible,
  initialDays,
  onClose,
  onConfirm,
}: ScheduleEditModalProps) {
  const { showAlert } = useAlert();
  const [days, setDays] = useState<DayConfig[]>([]);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [timePickerOpen, setTimePickerOpen] = useState(false);
  const [targetIndex, setTargetIndex] = useState<number | null>(null);
  const [pickerType, setPickerType] = useState<'date' | 'start' | 'end'>(
    'date',
  );
  const [pickerDate, setPickerDate] = useState(new Date());

  const initialDaysRef = useRef(initialDays);
  initialDaysRef.current = initialDays;

  useEffect(() => {
    if (!visible) return;
    setDays(
      initialDaysRef.current.map((day, index) => ({
        dayNumber: index + 1,
        date: new Date(day.date),
        startTime: day.startTime || '09:00:00',
        endTime: day.endTime || '20:00:00',
        places: day.places || [],
      })),
    );
  }, [visible]);

  const validateAndApply = (candidateDays: DayConfig[]): boolean => {
    const invalidIndex = findInvalidDateOrder(candidateDays);
    if (invalidIndex !== null) {
      showAlert({
        title: '날짜 설정 오류',
        message: `${candidateDays[invalidIndex].dayNumber}일차 날짜가 이전 일차와 같거나 앞서요. 날짜를 순서대로 지정해 주세요.`,
      });
      return false;
    }

    for (const day of candidateDays) {
      const startMinutes = timeToMinutes(day.startTime);
      const endMinutes = timeToMinutes(day.endTime);

      if (startMinutes >= endMinutes) {
        showAlert({
          title: '시간 설정 오류',
          message: `${day.dayNumber}일차의 시작 시간이 종료 시간보다 늦거나 같아요.`,
        });
        return false;
      }

      if (endMinutes - startMinutes < 60) {
        showAlert({
          title: '시간 범위 오류',
          message: `${day.dayNumber}일차의 일정 운영 시간은 최소 1시간 이상이어야 해요.`,
        });
        return false;
      }
    }

    setDays(candidateDays);
    onConfirm(candidateDays);
    return true;
  };

  const handleAddDay = () => {
    if (days.length >= 14) {
      showAlert({
        title: '알림',
        message: '일정은 최대 14일까지 추가할 수 있어요.',
      });
      return;
    }

    const lastDay = days[days.length - 1];
    const newDate = new Date(lastDay ? lastDay.date : new Date());
    if (lastDay) {
      newDate.setDate(newDate.getDate() + 1);
    }

    validateAndApply([
      ...days,
      {
        dayNumber: days.length + 1,
        date: newDate,
        startTime: lastDay ? lastDay.startTime : '09:00:00',
        endTime: lastDay ? lastDay.endTime : '20:00:00',
        places: [],
      },
    ]);
  };

  const handleRemoveDay = () => {
    if (days.length <= 1) return;

    const lastDay = days[days.length - 1];
    if (lastDay.places && lastDay.places.length > 0) {
      showAlert({
        title: '삭제 확인',
        message: `${lastDay.dayNumber}일차에 등록된 장소가 있어요. 정말 삭제할까요?`,
        type: 'confirm',
        buttons: [
          { text: '취소', style: 'cancel' },
          {
            text: '삭제',
            style: 'destructive',
            onPress: () => {
              setDays(days.slice(0, -1));
              validateAndApply(days.slice(0, -1));
            },
          },
        ],
      });
    } else {
      setDays(days.slice(0, -1));
      validateAndApply(days.slice(0, -1));
    }
  };

  const openDatePicker = (index: number) => {
    setTargetIndex(index);
    setPickerType('date');
    setPickerDate(days[index].date);
    setDatePickerOpen(true);
  };

  const openTimePicker = (index: number, type: 'start' | 'end') => {
    setTargetIndex(index);
    setPickerType(type);

    const timeStr =
      type === 'start' ? days[index].startTime : days[index].endTime;
    // 하루 끝 24:00은 setHours에서 다음 날 00:00이 되어 선택기가 00:00으로 열리고,
    // 그대로 확인하면 시작보다 이른 종료가 된다. 선택기가 고를 수 있는 끝(23:59)으로 연다.
    const date = timeToDate(timeStr);

    setPickerDate(date);
    setTimePickerOpen(true);
  };

  const handleConfirm = (date: Date) => {
    if (targetIndex === null) return;

    // 검증이 통과하기 전에는 화면의 값을 건드리지 않도록 일차마다 복사해서 고친다.
    const newDays = days.map(day => ({ ...day }));

    if (pickerType === 'date') {
      newDays[targetIndex].date = date;
      for (let i = targetIndex + 1; i < newDays.length; i++) {
        const prevDate = new Date(newDays[i - 1].date);
        prevDate.setDate(prevDate.getDate() + 1);
        newDays[i].date = prevDate;
      }
    } else {
      const hours = date.getHours().toString().padStart(2, '0');
      const minutes = date.getMinutes().toString().padStart(2, '0');
      const timeStr = `${hours}:${minutes}:00`;

      if (pickerType === 'start') {
        newDays[targetIndex].startTime = timeStr;
      } else {
        newDays[targetIndex].endTime = timeStr;
      }
    }

    setDatePickerOpen(false);
    setTimePickerOpen(false);
    validateAndApply(newDays);
  };

  const formatCompactDate = (date: Date) =>
    `${date.getMonth() + 1}월 ${date.getDate()}일 (${WEEKDAYS[date.getDay()]})`;

  return (
    <PopupModal
      visible={visible}
      title="일정 변경"
      onClose={onClose}
      footer={null}
      size="fixed"
      fixedHeightRatio={0.7}
    >
      <View style={styles.section}>
        <Text style={styles.notice}>바꾸면 바로 저장돼요</Text>
        <SectionHeader
          title="여행 일수"
          size="compact"
          right={
            <View style={styles.counterControls}>
              <TouchableOpacity
                style={[
                  styles.counterButton,
                  days.length <= 1 && styles.counterButtonOff,
                ]}
                onPress={handleRemoveDay}
                disabled={days.length <= 1}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="일수 줄이기"
                accessibilityState={{ disabled: days.length <= 1 }}
                hitSlop={8}
              >
                <Minus
                  size={normalize(15)}
                  color={
                    days.length <= 1
                      ? tokens.colors.textTertiary
                      : tokens.colors.text
                  }
                  strokeWidth={2}
                />
              </TouchableOpacity>
              <Text style={styles.counterValue}>{days.length}일</Text>
              <TouchableOpacity
                style={styles.counterButton}
                onPress={handleAddDay}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="일수 늘리기"
                hitSlop={8}
              >
                <Plus
                  size={normalize(15)}
                  color={tokens.colors.text}
                  strokeWidth={2}
                />
              </TouchableOpacity>
            </View>
          }
        />
      </View>

      {/* 확인 단추가 없고 고르는 즉시 일정에 반영된다. 모르고 닫아도 괜찮다는 것을 알린다. */}
      <View style={styles.section}>
        <View testID="section-divider" style={styles.sectionDivider} />
      </View>

      <ScrollView
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      >
        {days.map((day, index) => (
          <View
            key={index}
            style={[styles.dayRow, index > 0 && styles.dayRowDivider]}
          >
            <Text style={styles.dayLabel}>{day.dayNumber}일차</Text>

            <View style={styles.dayBody}>
              <TouchableOpacity
                style={styles.dateButton}
                onPress={() => openDatePicker(index)}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={`${
                  day.dayNumber
                }일차 날짜 ${formatCompactDate(day.date)}`}
              >
                <Text style={styles.dateText}>
                  {formatCompactDate(day.date)}
                </Text>
                <ChevronRight
                  size={normalize(16)}
                  color={tokens.colors.textMuted}
                  strokeWidth={2}
                />
              </TouchableOpacity>

              <View style={styles.timeRow}>
                <TouchableOpacity
                  style={styles.timeButton}
                  onPress={() => openTimePicker(index, 'start')}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={`${day.dayNumber}일차 시작 시간`}
                >
                  <Text style={styles.timeText}>
                    {normalizeTime(day.startTime)}
                  </Text>
                </TouchableOpacity>
                <Text style={styles.timeDash}>~</Text>
                <TouchableOpacity
                  style={styles.timeButton}
                  onPress={() => openTimePicker(index, 'end')}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={`${day.dayNumber}일차 종료 시간`}
                >
                  <Text style={styles.timeText}>
                    {normalizeTime(day.endTime)}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ))}

        <DatePicker
          modal
          open={datePickerOpen}
          date={pickerDate}
          mode="date"
          onConfirm={handleConfirm}
          onCancel={() => setDatePickerOpen(false)}
          locale="ko"
        />

        <DatePicker
          modal
          open={timePickerOpen}
          date={pickerDate}
          mode="time"
          onConfirm={handleConfirm}
          onCancel={() => setTimePickerOpen(false)}
          locale="ko"
          is24hourSource="locale"
        />
      </ScrollView>
    </PopupModal>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(4),
  },
  // 창 전체에 해당하는 안내라 제목 바로 아래에 한 번만 둔다.
  notice: {
    marginBottom: normalize(10),
    fontSize: normalize(tokens.fontSize.xs),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textSecondary,
  },
  sectionDivider: {
    marginTop: normalize(10),
    borderTopWidth: 1,
    borderTopColor: tokens.colors.border,
  },
  counterControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(12),
  },
  // 테두리 없이 회색 면 원. 시간 칸과 같은 면 규칙이다.
  counterButton: {
    width: normalize(34),
    height: normalize(34),
    borderRadius: normalize(17),
    backgroundColor: tokens.colors.pageGround,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterButtonOff: {
    opacity: 0.45,
  },
  counterValue: {
    minWidth: normalize(38),
    textAlign: 'center',
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.text,
    fontVariant: ['tabular-nums'],
  },

  list: {
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(8),
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: normalize(12),
    paddingVertical: normalize(12),
  },
  dayRowDivider: {
    borderTopWidth: 1,
    borderTopColor: tokens.colors.border,
  },
  // 값이 아니라 이름표라 날짜보다 작고 옅게 둔다.
  dayLabel: {
    width: normalize(46),
    paddingTop: normalize(1),
    fontSize: normalize(tokens.fontSize.xs),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.textMuted,
  },
  dayBody: {
    flex: 1,
    minWidth: 0,
    gap: normalize(8),
  },
  // 날짜도 시간 칸처럼 눌러서 여는 칸이라 같은 면과 높이(44)로 둔다.
  dateButton: {
    height: normalize(44),
    paddingHorizontal: normalize(12),
    borderRadius: normalize(12),
    backgroundColor: tokens.colors.pageGround,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  // 날짜는 시간보다 먼저 눈에 들어오지 않게 회색 보통 글자로 둔다.
  dateText: {
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.medium,
    color: tokens.colors.textLabel,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
  },
  timeButton: {
    flex: 1,
    height: normalize(44),
    borderRadius: normalize(12),
    backgroundColor: tokens.colors.pageGround,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeText: {
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
    fontVariant: ['tabular-nums'],
  },
  timeDash: {
    fontSize: normalize(tokens.fontSize.xs),
    color: tokens.colors.textMuted,
  },
});
