import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import ExternalLink from 'lucide-react-native/dist/esm/icons/external-link';
import PopupModal from '../../../components/modals/PopupModal';
import FallbackImage from '../../../components/common/FallbackImage';
import { toSecureImageUrl } from '../../../utils/imageUrl';
import { normalize } from '../../../utils/normalize';

export type BlockAction = {
  key: string;
  /** 눈에 보이는 글자 */
  label: string;
  /** 스크린 리더와 테스트가 찾는 이름 */
  accessibilityLabel: string;
  /** 항목 아래 회색 한 줄. 눌렀을 때 무엇이 되는지 알린다. */
  description?: string;
  /** 줄 맨 앞 아이콘. */
  icon?: React.ComponentType<{
    size?: number;
    color?: string;
    strokeWidth?: number;
  }>;
  /** 줄 끝 표시. 앱 안의 다른 창은 'inside', 앱 밖으로 나가면 'outside'. */
  opens?: 'inside' | 'outside';
  onPress?: () => void;
  destructive?: boolean;
  disabled?: boolean;
};

type BlockActionSheetProps = {
  visible: boolean;
  title: string;
  /** 제목 아래 줄. 갈래와 시간 같은 장소 요약. */
  subtitle?: string;
  /** 제목 앞의 장소 사진. */
  imageUri?: string | null;
  actions: BlockAction[];
  onClose: () => void;
};

const fontFamily = {
  regular: 'Pretendard-Regular',
  semibold: 'Pretendard-SemiBold',
};

/**
 * 시간표 블록의 ⋯ 를 누르면 열리는 동작 목록.
 * 블록에 아이콘 넷을 늘어놓는 대신 필요할 때만 꺼낸다.
 *
 * 시간·메모 수정과 같은 가운데 창(PopupModal)을 쓴다. 한 줄에 아이콘·이름·설명을
 * 두고 줄 사이는 얇은 선으로 나눈다. 못 누르는 줄은 자리를 지키고 설명으로 이유를 알린다.
 */
export default function BlockActionSheet({
  visible,
  title,
  subtitle,
  imageUri,
  actions,
  onClose,
}: BlockActionSheetProps) {
  return (
    <PopupModal
      visible={visible}
      title={title}
      subtitle={subtitle}
      leading={
        // 사진이 없는 장소는 자리를 비우지 않고 제목을 바로 시작한다.
        imageUri ? (
          <FallbackImage
            uri={toSecureImageUrl(imageUri)}
            style={styles.photo}
            fallback={<View style={[styles.photo, styles.photoEmpty]} />}
          />
        ) : undefined
      }
      onClose={onClose}
      footer={null}
    >
      <View style={styles.list}>
        {actions.map((action, index) => {
          const color = action.disabled
            ? '#9CA3AF'
            : action.destructive
            ? '#DC2626'
            : '#4B5563';
          const Icon = action.icon;
          const EndIcon =
            action.opens === 'outside' ? ExternalLink : ChevronRight;
          return (
            <TouchableOpacity
              key={action.key}
              style={styles.row}
              onPress={action.disabled ? undefined : action.onPress}
              disabled={action.disabled}
              activeOpacity={0.6}
              accessibilityRole="button"
              accessibilityLabel={action.accessibilityLabel}
              accessibilityHint={
                action.disabled ? action.description : undefined
              }
              accessibilityState={{ disabled: !!action.disabled }}
            >
              {Icon ? (
                <Icon size={normalize(21)} color={color} strokeWidth={1.8} />
              ) : null}
              <View style={styles.texts}>
                <Text
                  style={[
                    styles.label,
                    action.destructive && styles.labelDanger,
                    action.disabled && styles.labelDisabled,
                  ]}
                >
                  {action.label}
                </Text>
                {action.description ? (
                  <Text style={styles.description} numberOfLines={1}>
                    {action.description}
                  </Text>
                ) : null}
              </View>
              {action.opens && !action.disabled ? (
                <EndIcon
                  size={normalize(18)}
                  color={'#9CA3AF'}
                  strokeWidth={2}
                />
              ) : null}
              {index < actions.length - 1 ? (
                <View style={styles.divider} />
              ) : null}
            </TouchableOpacity>
          );
        })}
      </View>
    </PopupModal>
  );
}

const styles = StyleSheet.create({
  list: {
    paddingBottom: normalize(10),
  },
  photo: {
    width: normalize(48),
    height: normalize(48),
    marginRight: normalize(12),
    borderRadius: normalize(12),
  },
  photoEmpty: {
    backgroundColor: '#F1F3F5',
  },
  row: {
    minHeight: normalize(64),
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(12),
    paddingHorizontal: normalize(20),
  },
  divider: {
    position: 'absolute',
    left: normalize(20),
    right: normalize(20),
    bottom: 0,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  texts: {
    flex: 1,
    gap: normalize(2),
  },
  label: {
    fontFamily: fontFamily.semibold,
    fontSize: normalize(15),
    color: '#1A1A1A',
  },
  labelDanger: {
    color: '#DC2626',
  },
  labelDisabled: {
    color: '#9CA3AF',
  },
  description: {
    fontFamily: fontFamily.regular,
    fontSize: normalize(13),
    color: '#6B7280',
    fontVariant: ['tabular-nums'],
  },
});
