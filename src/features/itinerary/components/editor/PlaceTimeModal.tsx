import React, { useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import PopupModal from '../../../../components/modals/PopupModal';
import { EdgeScrollView } from '../../../../components/ui';
import Touch from '../../../../components/ui/Touch';
import { keepWords } from '../../../../utils/keepWords';
import { normalize } from '../../../../utils/normalize';
import {
  DEFAULT_DAY_END,
  DEFAULT_DAY_START,
  minutesToTime,
  timeToMinutes,
} from '../../../../utils/timeUtils';
import type { Day } from '../../contexts/ItineraryContext';
import { listDropSlots } from '../../utils/dropSlot';

/** 시간표를 눌러 놓을 때와 같은 길이(분). */
const DURATION = 60;

interface PlaceTimeModalProps {
  visible: boolean;
  placeName: string;
  day: Day;
  onSelect: (startTime: string, endTime: string) => void;
  onClose: () => void;
}

/** 이름 끝 글자에 받침이 있으면 '을', 없거나 한글이 아니면 '를'. */
const objectParticle = (name: string) => {
  const code = name.charCodeAt(name.length - 1) - 0xac00;
  return code >= 0 && code < 11172 && code % 28 !== 0 ? '을' : '를';
};

/** 넣을 수 있는 시간마다 보여 줄 글과 덧붙이는 말. */
const describeSlots = (day: Day) => {
  const busy = day.places.map(place => ({
    name: place.name,
    start: timeToMinutes(place.startTime),
    end: timeToMinutes(place.endTime),
  }));
  return listDropSlots(DURATION, busy, {
    min: timeToMinutes(day.startTime || DEFAULT_DAY_START),
    max: timeToMinutes(day.endTime || DEFAULT_DAY_END),
  }).map(({ start, end, isGapStart }) => {
    // 바로 앞에서 끝난 장소. 끝이 눈금 사이(10:05)면 빈칸은 10:15부터다.
    const before = busy.find(b => b.end <= start && start - b.end < 15);
    let note = '';
    if (end - start < DURATION) {
      note = `빈 시간이 ${end - start}분뿐이라 짧게 넣어요`;
    } else if (isGapStart && before) {
      note = `${before.name} 바로 다음`;
    }
    return { startTime: minutesToTime(start), endTime: minutesToTime(end), note };
  });
};

/** 화면 읽기를 쓸 때 시간표를 누르는 대신 넣을 시간을 목록에서 고르는 창. */
export default function PlaceTimeModal({
  visible,
  placeName,
  day,
  onSelect,
  onClose,
}: PlaceTimeModalProps) {
  // 닫히는 동안 고른 장소가 비워져도 창 안의 글이 바뀌지 않게 마지막 모습을 둔다.
  const shown = useRef({ placeName, day });
  if (visible) shown.current = { placeName, day };

  const { dayNumber } = shown.current.day;
  const slots = describeSlots(shown.current.day);
  const isEmpty = slots.length === 0;
  const intro = isEmpty
    ? `${dayNumber}일차에는 빈 시간이 없어요.\n다른 날을 고르거나 장소 시간을 줄여 주세요.`
    : `'${shown.current.placeName}'${objectParticle(
        shown.current.placeName,
      )} ${dayNumber}일차에 넣을 시간을 골라 주세요.`;

  return (
    <PopupModal
      visible={visible}
      title="넣을 시간"
      titleSize="small"
      compactHeader
      onClose={onClose}
      footer={
        isEmpty ? (
          <Touch
            style={styles.closeButton}
            onPress={onClose}
            accessibilityRole="button"
          >
            <Text style={styles.closeText}>닫기</Text>
          </Touch>
        ) : null
      }
    >
      <Text style={styles.intro} accessibilityLabel={intro}>
        {keepWords(intro)}
      </Text>
      {!isEmpty && (
        <EdgeScrollView
          frameStyle={styles.listFrame}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        >
          {slots.map(({ startTime, endTime, note }, index) => {
            const from = startTime.slice(0, 5);
            const to = endTime.slice(0, 5);
            return (
              <Touch
                key={startTime}
                style={[styles.row, index > 0 && styles.rowDivider]}
                onPress={() => onSelect(startTime, endTime)}
                accessibilityRole="button"
                accessibilityLabel={`${from}부터 ${to}까지${
                  note ? `, ${note}` : ''
                }, 넣기`}
              >
                <View style={styles.rowBody}>
                  <Text style={styles.time}>{`${from} ~ ${to}`}</Text>
                  {!!note && <Text style={styles.note}>{keepWords(note)}</Text>}
                </View>
                <Text style={styles.action}>넣기</Text>
              </Touch>
            );
          })}
        </EdgeScrollView>
      )}
    </PopupModal>
  );
}

const styles = StyleSheet.create({
  intro: {
    paddingHorizontal: normalize(16),
    marginBottom: normalize(8),
    fontSize: normalize(14),
    lineHeight: normalize(21),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
  },
  listFrame: {
    marginBottom: normalize(16),
  },
  list: {
    paddingHorizontal: normalize(16),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    minHeight: normalize(52),
    paddingVertical: normalize(10),
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  rowBody: {
    flex: 1,
    gap: normalize(2),
  },
  time: {
    fontSize: normalize(16),
    lineHeight: normalize(22),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
    fontVariant: ['tabular-nums'],
  },
  note: {
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
    color: '#646B78',
  },
  action: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-Bold',
    color: '#1344FF',
  },
  closeButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: normalize(56),
    borderRadius: normalize(16),
    backgroundColor: '#F1F3F5',
  },
  closeText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
});
