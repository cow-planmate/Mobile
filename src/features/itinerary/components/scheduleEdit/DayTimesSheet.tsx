import React, { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import PopupModal from '../../../../components/common/PopupModal';
import { useAlert } from '../../../../contexts/AlertContext';
import { normalize } from '../../../../utils/normalize';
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
import SheetButton from './SheetButton';
import TimeWheelModal from './TimeWheelModal';

type Props = {
  visible: boolean;
  days: PeriodDay[];
  onClose: () => void;
  /** 시간을 바꾼 날만 담아 준다. */
  onDone: (times: Record<number, DayTimes>) => void;
};

type Picking = { index: number; startTime: string | null };

const MIDNIGHT = '00:00';

/** 일차마다 시작하고 마치는 시간을 정하는 시트. 시작을 고르면 이어서 종료를 고른다. */
export default function DayTimesSheet({
  visible,
  days,
  onClose,
  onDone,
}: Props) {
  const { showAlert } = useAlert();
  const [times, setTimes] = useState<Record<number, DayTimes>>({});
  /** 고른 시간을 장소에 맞춰 넓힌 날과 그 이유. */
  const [notices, setNotices] = useState<Record<number, string | null>>({});
  const [picking, setPicking] = useState<Picking | null>(null);

  useEffect(() => {
    if (!visible) return;
    setTimes({});
    setNotices({});
    setPicking(null);
  }, [visible]);

  const timesOf = (index: number): DayTimes => times[index] ?? days[index];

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
    const { places } = days[picking.index];
    setTimes(prev => ({
      ...prev,
      [picking.index]: coverPlaces(next, places),
    }));
    setNotices(prev => ({
      ...prev,
      [picking.index]: getCoverNotice(next, places),
    }));
  };

  const isPickingEnd = picking !== null && picking.startTime !== null;
  const pickingTimes = picking ? timesOf(picking.index) : undefined;
  const endTime = normalizeTime(pickingTimes?.endTime);
  const wheelTime = isPickingEnd
    ? endTime === DAY_END_DISPLAY
      ? MIDNIGHT
      : endTime
    : (pickingTimes?.startTime ?? MIDNIGHT).substring(0, 5);

  return (
    <PopupModal
      visible={visible}
      accessibilityLabel="하루 시간"
      compactHeader
      onClose={onClose}
      footerDivider
      footer={<SheetButton label="완료" onPress={() => onDone(times)} />}
    >
      <ScrollView
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      >
        {days.map((day, index) => {
          const { startTime, endTime: dayEnd } = timesOf(index);
          const range = `${normalizeTime(startTime)} ~ ${normalizeTime(
            dayEnd,
          )}`;
          return (
            <View key={index} style={index > 0 && styles.divided}>
              <View style={styles.row}>
                <Text style={styles.dayLabel}>
                  {index + 1}일차{' '}
                  <Text style={styles.date}>
                    {formatShortMonthDayWeekday(day.date)}
                  </Text>
                </Text>
                <TouchableOpacity
                  style={styles.timeButton}
                  onPress={() => setPicking({ index, startTime: null })}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={`${index + 1}일차 시간 바꾸기, ${range}`}
                >
                  <Text style={styles.timeText}>{range}</Text>
                </TouchableOpacity>
              </View>
              {!!notices[index] && (
                <Text style={styles.notice} accessibilityLiveRegion="polite">
                  {notices[index]}
                </Text>
              )}
            </View>
          );
        })}
      </ScrollView>

      <TimeWheelModal
        visible={visible && picking !== null}
        title={`${(picking?.index ?? 0) + 1}일차 ${
          isPickingEnd ? '종료' : '시작'
        } 시간`}
        initialTime={wheelTime}
        onCancel={() => setPicking(null)}
        onConfirm={handlePick}
      />
    </PopupModal>
  );
}

const styles = StyleSheet.create({
  list: {
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(10),
  },
  row: {
    minHeight: normalize(64),
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
  },
  divided: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  notice: {
    marginTop: normalize(-4),
    marginBottom: normalize(12),
    fontSize: normalize(13),
    lineHeight: normalize(19),
    fontFamily: 'Pretendard-Medium',
    color: '#B45309',
  },
  dayLabel: {
    flex: 1,
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  date: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Regular',
    fontVariant: ['tabular-nums'],
    color: '#4B5563',
  },
  timeButton: {
    height: normalize(44),
    paddingHorizontal: normalize(16),
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeText: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-SemiBold',
    fontVariant: ['tabular-nums'],
    color: '#1A1A1A',
  },
});
