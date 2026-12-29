import React, { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Touch from '../ui/Touch';
import ChevronLeft from 'lucide-react-native/dist/esm/icons/chevron-left';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const TOP_BAR_METRICS = {
  height: 56,
  horizontalPadding: 16,
  actionSize: 48,
  titleFontSize: 17,
  titleLineHeight: 24,
} as const;

interface BackTopBarProps {
  title: string;
  onBack: () => void;
  backDisabled?: boolean;
  right?: ReactNode;
  /**
   * 화면 맨 위에 놓일 때 켠다. 상태바 자리까지 상단바 색(흰색)으로 채워서
   * 화면 배경이 회색이어도 상태바 뒤가 회색으로 비치지 않는다.
   */
  safeTop?: boolean;
  /** 아래 선. 바로 밑 내용과 한 덩어리로 보여야 하는 화면에서만 끈다. */
  showDivider?: boolean;
  /** 주면 제목 옆에 화살표가 붙고 제목을 누를 수 있다. */
  onTitlePress?: () => void;
  titleAccessibilityLabel?: string;
}

const BackTopBar = ({
  title,
  onBack,
  backDisabled = false,
  right,
  safeTop = false,
  showDivider = true,
  onTitlePress,
  titleAccessibilityLabel,
}: BackTopBarProps) => {
  const insets = useSafeAreaInsets();
  const topInset = safeTop ? insets.top : 0;

  return (
    <View
      style={[
        styles.container,
        !showDivider && styles.noDivider,
        topInset > 0 && {
          height: TOP_BAR_METRICS.height + topInset,
          paddingTop: topInset,
        },
      ]}
    >
      <Touch
        style={styles.backButton}
        onPress={onBack}
        disabled={backDisabled}
        accessibilityRole="button"
        accessibilityLabel="뒤로 가기"
        accessibilityState={{ disabled: backDisabled }}
      >
        <ChevronLeft size={24} color={'#1A1A1A'} />
      </Touch>

      <View
        pointerEvents={onTitlePress ? 'box-none' : 'none'}
        style={[styles.titleWrap, { top: topInset }]}
      >
        {onTitlePress ? (
          <Touch
            style={styles.titleButton}
            onPress={onTitlePress}
            accessibilityRole="button"
            accessibilityLabel={titleAccessibilityLabel ?? title}
          >
            <Text numberOfLines={1} style={[styles.title, styles.titleShrink]}>
              {title}
            </Text>
            <ChevronRight size={16} color={'#6B7280'} />
          </Touch>
        ) : (
          <Text numberOfLines={1} style={styles.title}>
            {title}
          </Text>
        )}
      </View>

      <View style={styles.rightSlot}>{right}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: TOP_BAR_METRICS.height,
    paddingHorizontal: 8,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  noDivider: { borderBottomWidth: 0 },
  backButton: {
    width: TOP_BAR_METRICS.actionSize,
    height: TOP_BAR_METRICS.actionSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: TOP_BAR_METRICS.horizontalPadding + TOP_BAR_METRICS.actionSize,
    right: TOP_BAR_METRICS.horizontalPadding + TOP_BAR_METRICS.actionSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: TOP_BAR_METRICS.titleFontSize,
    lineHeight: TOP_BAR_METRICS.titleLineHeight,
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
    textAlign: 'center',
  },
  titleButton: {
    maxWidth: '100%',
    minHeight: TOP_BAR_METRICS.actionSize,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  titleShrink: { flexShrink: 1 },
  // 고정 폭이면 "등록"처럼 글자가 든 단추가 48dp 안에 눌려 줄이 꺾인다.
  rightSlot: {
    minWidth: TOP_BAR_METRICS.actionSize,
    height: TOP_BAR_METRICS.actionSize,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});

export default BackTopBar;
