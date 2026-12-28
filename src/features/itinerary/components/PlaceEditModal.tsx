import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
} from 'react-native';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import AlertCircle from 'lucide-react-native/dist/esm/icons/circle-alert';
import ExternalLink from 'lucide-react-native/dist/esm/icons/external-link';
import ImageIcon from 'lucide-react-native/dist/esm/icons/image';
import FallbackImage from '../../../components/common/FallbackImage';
import PopupModal from '../../../components/modals/PopupModal';
import EdgeScrollView from '../../../components/ui/EdgeScrollView';
import { openExternalUrl } from '../../../utils/externalLink';
import { FIXED_SLOT_TEXT_SCALE } from '../../../utils/textScale';
import { timeToMinutes } from '../../../utils/timeUtils';
import { useAlert } from '../../../contexts/AlertContext';
import { CATEGORY_NAMES, resolveCategoryId } from './TimelineItem';
import { CATEGORY_COLORS } from './TimelineItem.styles';
import type { Place } from './TimelineItem';
import TimeWheelModal from './scheduleEdit/TimeWheelModal';
import { formatMinutes as formatStay } from '../utils/formatDuration';
import {
  fitToDay,
  getStayMinutes,
  isOvernight,
  moveEndWithStart,
  previewSave,
  toClock,
  toEndMinutes,
} from '../utils/placeEditTime';
import { toSecureImageUrl } from '../../../utils/imageUrl';
import { normalize } from '../../../utils/normalize';

interface PlaceEditModalProps {
  visible: boolean;
  place: any;
  dayStartTime?: string;
  dayEndTime?: string;
  /** 같은 날의 장소들. 저장하면 함께 밀리는 장소를 미리 알려 준다. */
  dayPlaces?: Place[];
  /** 다음 일차가 있으면 자정을 넘기는 시간(종료가 시작보다 이름)을 이어 넣을 수 있다. */
  hasNextDay?: boolean;
  onClose: () => void;
  onSave: (updatedPlace: any) => void;
  onDelete: (placeId: string) => void;
  /** 장소가 어떤 곳인지 보는 길. 열쇠를 모르는 장소(직접 추가)에는 주지 않는다. */
  onShowDetail?: () => void;
}

export default function PlaceEditModal({
  visible,
  place,
  dayStartTime,
  dayEndTime,
  dayPlaces,
  hasNextDay = false,
  onClose,
  onSave,
  onDelete,
  onShowDetail,
}: PlaceEditModalProps) {
  const { showAlert } = useAlert();
  const [memo, setMemo] = useState<string>(place?.memo || '');
  const [memoFocused, setMemoFocused] = useState(false);
  // 하루의 시작부터 센 분. 종료는 24:00(1440)까지 온다.
  const initialStart = timeToMinutes(place?.startTime || '09:00');
  const initialEnd = toEndMinutes(place?.endTime || '10:00');
  const [start, setStart] = useState(initialStart);
  const [end, setEnd] = useState(initialEnd);
  const [picking, setPicking] = useState<'start' | 'end' | null>(null);

  // 장소 정보를 보고 돌아올 때는 같은 장소라 고치던 내용을 그대로 둔다.
  useEffect(() => {
    if (!place) return;
    setMemo(place.memo || '');
    setStart(timeToMinutes(place.startTime || '09:00'));
    setEnd(toEndMinutes(place.endTime || '10:00'));
  }, [place]);

  const isTimeChanged = start !== initialStart || end !== initialEnd;
  const isChanged = isTimeChanged || memo !== (place?.memo || '');

  const dayStart = timeToMinutes(dayStartTime || '00:00');
  const dayEnd = dayEndTime ? timeToMinutes(dayEndTime) : 24 * 60;
  const overnight = isOvernight(start, end);
  const stay = getStayMinutes(start, end);
  const isOutOfDay =
    stay !== null && !overnight && (start < dayStart || end > dayEnd);
  // 이어 넣으면 오늘은 24:00까지 늘어나고, 범위를 벗어나면 안으로 당겨 저장한다.
  const preview = useMemo(() => {
    if (!isTimeChanged || stay === null || !place || !dayPlaces) return null;
    const saved = overnight
      ? { start, end: 24 * 60 }
      : fitToDay(start, end, dayStart, dayEnd);
    if (saved.end <= saved.start) return null;
    const result = previewSave(
      dayPlaces,
      place.id,
      saved.start,
      saved.end,
      overnight ? 24 * 60 : dayEnd,
      dayStart,
    );
    const { placed } = result;
    const noRoom: 'before' | 'after' | null =
      placed.start > saved.start
        ? 'before'
        : placed.end < saved.end
        ? 'after'
        : null;
    return { ...result, noRoom };
  }, [
    isTimeChanged,
    stay,
    place,
    dayPlaces,
    overnight,
    start,
    end,
    dayStart,
    dayEnd,
  ]);
  const shiftedPlaces = preview?.shifted ?? [];
  // 앞이나 뒤에 자리가 없어 고른 시간과 다르게 놓일 때만 그 시간이 있다.
  const noRoom = preview?.noRoom ?? null;
  const adjusted = preview && noRoom ? preview.placed : null;

  const timeError = isOutOfDay
    ? `이 날은 ${toClock(dayStart)} ~ ${toClock(dayEnd)} 안에서 정할 수 있어요`
    : adjusted
    ? noRoom === 'before'
      ? `앞에 자리가 없어 ${toClock(adjusted.start)}부터 넣을 수 있어요`
      : `뒤에 자리가 없어 ${toClock(adjusted.end)}까지 넣을 수 있어요`
    : stay !== null
    ? null
    : start === end
    ? '종료 시간은 시작 시간보다 늦어야 해요'
    : '종료 시간이 시작 시간보다 빨라요';

  const handlePickTime = (time: string) => {
    if (picking === 'start') {
      const next = timeToMinutes(time);
      setEnd(moveEndWithStart(start, end, next, hasNextDay));
      setStart(next);
    } else {
      setEnd(toEndMinutes(time));
    }
    setPicking(null);
  };

  const handleClose = () => {
    if (!isChanged) {
      onClose();
      return;
    }
    showAlert({
      title: '저장하지 않고 닫을까요?',
      message: '수정한 시간과 메모는 사라져요.',
      buttons: [
        { text: '계속 수정', style: 'cancel' },
        { text: '닫기', style: 'destructive', onPress: onClose },
      ],
    });
  };

  const handleSave = () => {
    // 종료가 새벽이면 자정을 넘기는 장소다. 오늘은 24:00까지, 나머지는
    // 다음 일차 00:00부터 이어서 넣는다. 하루 범위는 저장하는 쪽에서 넓힌다.
    if (overnight) {
      if (!hasNextDay) {
        showAlert({
          title: '마지막 일차예요',
          message:
            '자정을 넘기려면 일차를 추가해 주세요.\n아니면 종료 시간을 시작 시간보다 늦춰 주세요.',
        });
        return;
      }
      showAlert({
        title: '다음 일차로 이어서 넣을까요?',
        message: `오늘은 ${toClock(adjusted?.start ?? start)} ~ ${toClock(
          adjusted?.end ?? 24 * 60,
        )}, 다음 일차에는\n00:00 ~ ${toClock(
          end,
        )}으로 나눠 넣어요.\n따로 수정하고 삭제할 수 있어요.`,
        buttons: [
          { text: '다시 설정', style: 'cancel' },
          {
            text: '이어서 넣기',
            onPress: () => {
              onSave({
                ...place,
                memo,
                startTime: `${toClock(start)}:00`,
                endTime: '24:00:00',
                overnightEndTime: `${toClock(end)}:00`,
              });
              onClose();
            },
          },
        ],
      });
      return;
    }

    // 하루 범위 밖에 두면 시간표에서 사라지므로 저장 전에 안으로 당긴다.
    // 시간을 건드리지 않고 메모만 고쳤으면 있던 시간을 그대로 둔다.
    const saved =
      isTimeChanged && stay !== null
        ? fitToDay(start, end, dayStart, dayEnd)
        : { start, end };
    if (saved.start >= saved.end) {
      showAlert({
        title: '시간을 다시 정해 주세요',
        message: '종료 시간은 시작 시간보다 늦어야 해요.',
      });
      return;
    }

    // 자리에 맞춰 바뀌는 시간은 저장하는 쪽에서 같은 규칙으로 정하므로 고른 시간을 그대로 넘긴다.
    const save = () => {
      onSave({
        ...place,
        memo,
        startTime: `${toClock(saved.start)}:00`,
        endTime: `${toClock(saved.end)}:00`,
      });
      onClose();
    };
    if (adjusted || saved.start !== start || saved.end !== end) {
      const placed = adjusted ?? saved;
      showAlert({
        title: '시간을 조정해서 저장할까요?',
        message: `${
          noRoom === 'before'
            ? '앞에 자리가 없어'
            : noRoom === 'after'
            ? '뒤에 자리가 없어'
            : '하루 일정 시간에 맞춰'
        } ${toClock(placed.start)} ~ ${toClock(placed.end)}으로 바꿔요.`,
        buttons: [
          { text: '다시 설정', style: 'cancel' },
          { text: '조정해서 저장', onPress: save },
        ],
      });
      return;
    }
    save();
  };

  // 바로 지우고, 알림의 되돌리기로 다시 넣을 수 있다.
  const handleDelete = () => {
    onDelete(place.id || place.placeId);
    onClose();
  };

  const handleOpenMap = () => {
    if (openExternalUrl(place.place_url)) {
      return;
    }
    if (place.latitude && place.longitude) {
      openExternalUrl(
        `https://maps.google.com/?q=${place.latitude},${place.longitude}`,
      );
    }
  };

  if (!place) return null;

  const categoryId = resolveCategoryId(place);
  const categoryName = CATEGORY_NAMES[categoryId] || place.type || '기타';
  const categoryColor =
    CATEGORY_COLORS[categoryId as keyof typeof CATEGORY_COLORS] ||
    CATEGORY_COLORS[4];
  const canOpenMap = !!place.place_url || !!(place.latitude && place.longitude);

  return (
    <PopupModal
      visible={visible}
      accessibilityLabel="시간·메모 수정"
      compactHeader
      onClose={handleClose}
      avoidKeyboard
      footerDivider
      footer={
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={handleDelete}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="장소 삭제"
          >
            <Text style={styles.deleteText}>삭제</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.saveButton, !isChanged && styles.saveButtonOff]}
            onPress={handleSave}
            disabled={!isChanged}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="저장"
            accessibilityState={{ disabled: !isChanged }}
          >
            <Text style={[styles.saveText, !isChanged && styles.saveTextOff]}>
              저장
            </Text>
          </TouchableOpacity>
        </View>
      }
    >
      <EdgeScrollView
        hideBottomEdge
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        <View style={styles.section}>
          <View style={styles.head}>
            <FallbackImage
              uri={toSecureImageUrl(place.imageUrl)}
              style={styles.photo}
              fallback={
                <View style={[styles.photo, styles.photoEmpty]}>
                  <ImageIcon
                    size={normalize(22)}
                    color="#9CA3AF"
                    strokeWidth={1.7}
                  />
                </View>
              }
            />
            <View style={styles.headText}>
              <Text
                style={[
                  styles.category,
                  {
                    backgroundColor: categoryColor.badgeBg,
                    color: categoryColor.badgeText,
                  },
                ]}
              >
                {categoryName}
              </Text>
              <Text style={styles.placeName} numberOfLines={2}>
                {place.name}
              </Text>
              {!!place.address && (
                <Text style={styles.address} numberOfLines={2}>
                  {place.address}
                </Text>
              )}
              {(!!onShowDetail || canOpenMap) && (
                <View style={styles.linkRow}>
                  {!!onShowDetail && (
                    <TouchableOpacity
                      style={styles.link}
                      onPress={onShowDetail}
                      activeOpacity={0.6}
                      accessibilityRole="button"
                      accessibilityLabel="장소 정보 보기"
                    >
                      <Text
                        style={styles.linkText}
                        maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
                      >
                        장소 정보
                      </Text>
                      <ChevronRight
                        size={normalize(14)}
                        color="#6B7280"
                        strokeWidth={2}
                      />
                    </TouchableOpacity>
                  )}
                  {canOpenMap && (
                    <TouchableOpacity
                      style={styles.link}
                      onPress={handleOpenMap}
                      activeOpacity={0.6}
                      accessibilityRole="link"
                      accessibilityLabel="지도에서 보기"
                    >
                      <Text
                        style={styles.linkText}
                        maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
                      >
                        지도에서 보기
                      </Text>
                      <ExternalLink
                        size={normalize(14)}
                        color="#6B7280"
                        strokeWidth={2}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          </View>
        </View>

        <View style={[styles.section, styles.timeSection]}>
          <View style={styles.stayRow} accessibilityLiveRegion="polite">
            {!!timeError && (
              <AlertCircle
                size={normalize(14)}
                color="#DC2626"
                strokeWidth={2}
              />
            )}
            <Text style={[styles.stayText, !!timeError && styles.stayError]}>
              {timeError ?? `${formatStay(stay)} 머물러요`}
            </Text>
          </View>
          <View style={styles.timeRow}>
            <View style={styles.timeCell}>
              <Text style={styles.label}>시작</Text>
              <TouchableOpacity
                onPress={() => setPicking('start')}
                style={styles.timeButton}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={`시작 시간 ${toClock(start)}`}
              >
                <Text style={styles.timeText}>{toClock(start)}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.timeCell}>
              <Text style={styles.label}>종료</Text>
              <TouchableOpacity
                onPress={() => setPicking('end')}
                style={styles.timeButton}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={`종료 시간 ${toClock(end)}`}
              >
                <Text style={styles.timeText}>{toClock(end)}</Text>
              </TouchableOpacity>
            </View>
          </View>
          {shiftedPlaces.length > 0 && (
            <View style={styles.shiftRow} accessibilityLiveRegion="polite">
              <AlertCircle
                size={normalize(15)}
                color="#4B5563"
                strokeWidth={2}
              />
              <Text style={styles.shiftText}>
                {shiftedPlaces[0].name}
                {shiftedPlaces.length > 1
                  ? ` 외 ${shiftedPlaces.length - 1}곳`
                  : ''}{' '}
                시간도 함께 바뀌어요
              </Text>
            </View>
          )}
        </View>

        <View>
          <Text style={[styles.label, styles.memoLabel]}>메모</Text>
          <TextInput
            style={[styles.input, memoFocused && styles.inputFocused]}
            onFocus={() => setMemoFocused(true)}
            onBlur={() => setMemoFocused(false)}
            accessibilityLabel="메모"
            value={memo}
            onChangeText={setMemo}
            placeholder="예: 입장권은 현장에서 사요"
            placeholderTextColor={'#6B7280'}
            multiline
          />
        </View>

        <TimeWheelModal
          visible={picking !== null}
          title={picking === 'end' ? '종료 시간' : '시작 시간'}
          initialTime={toClock((picking === 'end' ? end : start) % (24 * 60))}
          onCancel={() => setPicking(null)}
          onConfirm={handlePickTime}
        />
      </EdgeScrollView>
    </PopupModal>
  );
}

const styles = StyleSheet.create({
  stayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(5),
  },
  stayText: {
    flexShrink: 1,
    fontVariant: ['tabular-nums'],
    color: '#4B5563',
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
  },
  stayError: {
    color: '#DC2626',
    fontFamily: 'Pretendard-Medium',
  },
  shiftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
  },
  shiftText: {
    flexShrink: 1,
    color: '#1A1A1A',
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Medium',
  },
  content: {
    paddingHorizontal: normalize(16),
    paddingTop: normalize(4),
    paddingBottom: normalize(18),
    gap: normalize(16),
  },
  // 시안: 구역은 상자 대신 아래 선으로 나눈다.
  section: {
    paddingBottom: normalize(16),
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  head: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: normalize(14),
  },
  photo: {
    width: normalize(64),
    height: normalize(64),
    borderRadius: normalize(12),
  },
  photoEmpty: {
    backgroundColor: '#F1F3F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headText: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  category: {
    height: normalize(22),
    paddingHorizontal: normalize(8),
    borderRadius: normalize(6),
    overflow: 'hidden',
    textAlignVertical: 'center',
    lineHeight: normalize(22),
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Bold',
  },
  placeName: {
    marginTop: normalize(4),
    fontSize: normalize(17),
    lineHeight: normalize(23),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
    letterSpacing: -0.3,
  },
  address: {
    marginTop: normalize(1),
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
  },

  // 장소를 보는 두 길은 누르는 높이만 넓히고 글자로 둔다.
  linkRow: {
    flexDirection: 'row',
    gap: normalize(16),
    marginBottom: -normalize(12),
  },
  link: {
    height: normalize(44),
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(3),
  },
  linkText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-SemiBold',
    color: '#1A1A1A',
  },

  timeSection: { gap: normalize(10) },
  timeRow: {
    flexDirection: 'row',
    gap: normalize(8),
  },
  timeCell: {
    flex: 1,
  },
  label: {
    marginBottom: normalize(4),
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Medium',
    color: '#6B7280',
  },
  memoLabel: { marginBottom: normalize(6) },
  timeButton: {
    height: normalize(56),
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
    justifyContent: 'center',
    paddingHorizontal: normalize(14),
  },
  timeText: {
    fontSize: normalize(22),
    fontFamily: 'Pretendard-Bold',
    letterSpacing: -0.5,
    color: '#1A1A1A',
    fontVariant: ['tabular-nums'],
  },
  input: {
    minHeight: normalize(96),
    // 메모가 길어져도 창이 커지지 않고 칸 안에서 스크롤한다.
    maxHeight: normalize(160),
    borderRadius: normalize(12),
    borderWidth: 1,
    borderColor: '#F1F3F5',
    backgroundColor: '#F1F3F5',
    paddingHorizontal: normalize(16),
    paddingTop: normalize(14),
    paddingBottom: normalize(14),
    fontSize: normalize(15),
    lineHeight: normalize(22),
    fontFamily: 'Pretendard-Regular',
    color: '#1A1A1A',
    textAlignVertical: 'top',
  },
  inputFocused: { borderColor: '#1344FF' },

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
  },
  // 지우기는 저장과 헷갈리지 않게 회색 면에 빨간 글자로 둔다.
  deleteButton: {
    height: normalize(56),
    paddingHorizontal: normalize(24),
    borderRadius: normalize(16),
    backgroundColor: '#F1F3F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#DC2626',
  },
  saveButton: {
    flex: 1,
    height: normalize(56),
    borderRadius: normalize(16),
    backgroundColor: '#1344FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonOff: { backgroundColor: '#E5E7EB' },
  saveTextOff: { color: '#4B5563' },
  saveText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
  },
});
