import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
} from 'react-native';
import ImageIcon from 'lucide-react-native/dist/esm/icons/image';
import DatePicker from 'react-native-date-picker';
import FallbackImage from '../../../components/common/FallbackImage';
import PopupModal from '../../../components/modals/PopupModal';
import EdgeScrollView from '../../../components/ui/EdgeScrollView';
import { openExternalUrl } from '../../../utils/externalLink';
import {
  dateToTime,
  timeToDate,
  timeToMinutes,
} from '../../../utils/timeUtils';
import { useAlert } from '../../../contexts/AlertContext';
import { CATEGORY_NAMES, resolveCategoryId } from './TimelineItem';
import { CATEGORY_COLORS } from './TimelineItem.styles';
import { toSecureImageUrl } from '../../../utils/imageUrl';
import { normalize } from '../../../utils/normalize';

interface PlaceEditModalProps {
  visible: boolean;
  place: any;
  dayStartTime?: string;
  dayEndTime?: string;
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
  hasNextDay = false,
  onClose,
  onSave,
  onDelete,
  onShowDetail,
}: PlaceEditModalProps) {
  const { showAlert } = useAlert();
  const [memo, setMemo] = useState('');
  const [memoFocused, setMemoFocused] = useState(false);
  const [startTime, setStartTime] = useState(new Date());
  const [endTime, setEndTime] = useState(new Date());
  const [openStartPicker, setOpenStartPicker] = useState(false);
  const [openEndPicker, setOpenEndPicker] = useState(false);

  useEffect(() => {
    if (visible && place) {
      setMemo(place.memo || '');
      setStartTime(timeToDate(place.startTime || '09:00'));
      setEndTime(timeToDate(place.endTime || '10:00'));
    }
  }, [visible, place]);

  const handleClose = () => {
    const changed =
      memo !== (place?.memo || '') ||
      dateToTime(startTime) !==
        dateToTime(timeToDate(place?.startTime || '09:00')) ||
      dateToTime(endTime) !== dateToTime(timeToDate(place?.endTime || '10:00'));
    if (!changed) {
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
    const formatMinutes = (minutes: number) =>
      `${Math.floor(minutes / 60)
        .toString()
        .padStart(2, '0')}:${(minutes % 60).toString().padStart(2, '0')}:00`;

    let startMinutes = startTime.getHours() * 60 + startTime.getMinutes();
    let endMinutes = endTime.getHours() * 60 + endTime.getMinutes();
    // 마치는 시간의 00:00은 다음 날이 아니라 그날의 끝(24:00)이다.
    if (endMinutes === 0 && startMinutes > 0) endMinutes = 24 * 60;
    const requestedStart = startMinutes;
    const requestedEnd = endMinutes;

    // 종료가 시작보다 이르면 자정을 넘기는 장소다. 오늘은 24:00까지, 나머지는
    // 다음 일차 00:00부터 이어서 넣는다. 하루 범위는 저장하는 쪽에서 넓힌다.
    if (endMinutes < startMinutes) {
      if (!hasNextDay) {
        showAlert({
          title: '마지막 일차예요',
          message:
            '자정을 넘기려면 일차를 추가해 주세요.\n아니면 종료 시간을 시작 시간보다 늦춰 주세요.',
        });
        return;
      }
      const tail = formatMinutes(endMinutes).slice(0, 5);
      const head = formatMinutes(startMinutes).slice(0, 5);
      showAlert({
        title: '다음 일차로 이어서 넣을까요?',
        message: `오늘은 ${head}–24:00, 다음 일차에는\n00:00–${tail}으로 나눠 넣어요.\n따로 수정하고 삭제할 수 있어요.`,
        buttons: [
          { text: '다시 설정', style: 'cancel' },
          {
            text: '이어서 넣기',
            onPress: () => {
              onSave({
                ...place,
                memo,
                startTime: formatMinutes(startMinutes),
                endTime: '24:00:00',
                overnightEndTime: formatMinutes(endMinutes),
              });
              onClose();
            },
          },
        ],
      });
      return;
    }

    // 시간대를 하루 범위 밖으로 잡으면 타임라인 그리드 밖으로 밀려나 화면에서
    // 사라지므로, 저장 전에 그 날의 시작·종료 범위 안으로 당겨온다. 두 조건을
    // 독립된 if로 순서대로 적용하면 지속시간이 하루 범위보다 긴 경우 한쪽을
    // 맞추다 반대쪽이 다시 범위를 벗어날 수 있어, 지속시간부터 범위 안으로
    // 줄인 뒤 시작 시간을 그 안에서만 움직이도록 한 번에 계산한다.
    if (dayStartTime || dayEndTime) {
      const minMinutes = timeToMinutes(dayStartTime || '00:00');
      const maxMinutes = dayEndTime ? timeToMinutes(dayEndTime) : 24 * 60;
      const windowSize = Math.max(0, maxMinutes - minMinutes);
      const duration = Math.max(
        0,
        Math.min(endMinutes - startMinutes, windowSize),
      );
      startMinutes = Math.max(
        minMinutes,
        Math.min(startMinutes, maxMinutes - duration),
      );
      endMinutes = startMinutes + duration;
    }

    if (startMinutes >= endMinutes) {
      showAlert({
        title: '시간을 다시 정해 주세요',
        message: '종료 시간은 시작 시간보다 늦어야 해요.',
      });
      return;
    }

    const save = () => {
      onSave({
        ...place,
        memo,
        startTime: formatMinutes(startMinutes),
        endTime: formatMinutes(endMinutes),
      });
      onClose();
    };
    if (startMinutes !== requestedStart || endMinutes !== requestedEnd) {
      showAlert({
        title: '시간을 조정해서 저장할까요?',
        message: `하루 일정 시간에 맞춰 ${formatMinutes(startMinutes).slice(
          0,
          5,
        )}–${formatMinutes(endMinutes).slice(0, 5)}으로 바꿔요.`,
        buttons: [
          { text: '다시 설정', style: 'cancel' },
          { text: '조정해서 저장', onPress: save },
        ],
      });
      return;
    }
    save();
  };

  const handleDelete = () => {
    showAlert({
      title: '장소를 삭제할까요?',
      message: `${
        place.name ? `'${place.name}'` : '이 장소'
      }의 시간과 메모도 함께 사라져요.`,
      buttons: [
        { text: '취소', style: 'cancel' },
        {
          text: '삭제',
          style: 'destructive',
          onPress: () => {
            onDelete(place.id || place.placeId);
            onClose();
          },
        },
      ],
    });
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
            style={styles.saveButton}
            onPress={handleSave}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="저장"
          >
            <Text style={styles.saveText}>저장</Text>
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
            </View>
          </View>

          {(!!onShowDetail || canOpenMap) && (
            <View style={styles.linkRow}>
              {!!onShowDetail && (
                <TouchableOpacity
                  style={styles.linkPill}
                  onPress={onShowDetail}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel="장소 정보 보기"
                >
                  <Text style={styles.linkPillText}>장소 정보</Text>
                </TouchableOpacity>
              )}
              {canOpenMap && (
                <TouchableOpacity
                  style={styles.linkPill}
                  onPress={handleOpenMap}
                  activeOpacity={0.7}
                  accessibilityRole="link"
                  accessibilityLabel="지도에서 보기"
                >
                  <Text style={styles.linkPillText}>지도에서 보기</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        <View style={[styles.section, styles.timeSection]}>
          {(dayStartTime || dayEndTime) && (
            <Text style={styles.timeRangeHint}>
              설정 가능한 시간 {dayStartTime?.slice(0, 5) || '00:00'}–
              {dayEndTime?.slice(0, 5) || '24:00'}
            </Text>
          )}
          <View style={styles.timeRow}>
            <View style={styles.timeCell}>
              <Text style={styles.label}>시작</Text>
              <TouchableOpacity
                onPress={() => setOpenStartPicker(true)}
                style={styles.timeButton}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={`시작 시간 ${dateToTime(startTime)}`}
              >
                <Text style={styles.timeText}>{dateToTime(startTime)}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.timeCell}>
              <Text style={styles.label}>종료</Text>
              <TouchableOpacity
                onPress={() => setOpenEndPicker(true)}
                style={styles.timeButton}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={`종료 시간 ${dateToTime(endTime)}`}
              >
                <Text style={styles.timeText}>{dateToTime(endTime)}</Text>
              </TouchableOpacity>
            </View>
          </View>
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
            placeholder="일정에 대한 메모를 남겨보세요."
            placeholderTextColor={'#6B7280'}
            multiline
          />
        </View>

        <DatePicker
          modal
          open={openStartPicker}
          date={startTime}
          mode="time"
          onConfirm={date => {
            setOpenStartPicker(false);
            setStartTime(date);
          }}
          onCancel={() => setOpenStartPicker(false)}
        />
        <DatePicker
          modal
          open={openEndPicker}
          date={endTime}
          mode="time"
          onConfirm={date => {
            setOpenEndPicker(false);
            setEndTime(date);
          }}
          onCancel={() => setOpenEndPicker(false)}
        />
      </EdgeScrollView>
    </PopupModal>
  );
}

const styles = StyleSheet.create({
  timeRangeHint: {
    fontVariant: ['tabular-nums'],
    color: '#6B7280',
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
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
    alignItems: 'center',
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

  // 장소를 보는 두 길은 같은 모양으로 짝지어 둔다.
  linkRow: {
    flexDirection: 'row',
    gap: normalize(8),
    marginTop: normalize(12),
  },
  linkPill: {
    flex: 1,
    minWidth: 0,
    height: normalize(44),
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkPillText: {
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
  // 지우기는 되돌릴 수 없어 파란 면이 아닌 회색 면에 빨간 글자로 둔다.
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
  saveText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
  },
});
