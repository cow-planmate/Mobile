import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Touch from '../ui/Touch';
import Animated from 'react-native-reanimated';

import X from 'lucide-react-native/dist/esm/icons/x';

import { useDialogMotion } from '../../hooks/useDialogMotion';
import { useModalRootStyle } from '../../hooks/useModalRootStyle';
import { useKeyboardVisible } from '../../hooks/useKeyboardVisible';
import { normalize } from '../../utils/normalize';
import { keepWords } from '../../utils/keepWords';
import AppToast from '../common/AppToast';
type Props = {
  visible: boolean;
  /** 없으면 머릿줄에 오른쪽 단추만 남는다. 이때는 accessibilityLabel로 창 이름을 알린다. */
  title?: string;
  /** 'small'은 이름만 짧게 보여 주는 메뉴 창에 쓴다. */
  titleSize?: 'default' | 'small';
  /** 'small' 제목의 줄 수. 문장형 제목은 2를 주면 글자를 키웠을 때 잘리지 않고 다음 줄로 넘어간다. */
  titleLines?: number;
  /** 'small' 제목 바로 옆에 작게 붙는 글자(단계, 인원 등). */
  titleNote?: string;
  /** 제목을 화면에 쓰지 않는 창의 스크린 리더용 이름. */
  accessibilityLabel?: string;
  /** 제목 아래에 작게 붙는 보조 줄. 무엇에 대한 창인지 알릴 때 쓴다. */
  subtitle?: string;
  /** 제목 앞에 붙는 작은 그림(사진 등). subtitle과 함께 쓴다. */
  leading?: React.ReactNode;
  /**
   * 머릿줄을 없애고 닫기만 오른쪽 위에 띄운다. 사진이 맨 위까지 올라오는 창에 쓴다.
   * 내용을 스크롤해도 닫기는 제자리에 남는다.
   */
  overlayClose?: boolean;
  /** 제목 없이 닫기만 있는 창의 머릿줄 높이를 줄인다. */
  compactHeader?: boolean;
  /** 닫기 X를 없앤다. 아래 버튼에 그만두는 선택이 따로 있는 창에 쓴다. */
  hideClose?: boolean;
  /** 머릿줄 오른쪽, 닫기 왼쪽 자리. 창 전체에 걸리는 일(예: 초기화)만 둔다. */
  headerAction?: React.ReactNode;
  /** 배경 탭·뒤로가기·완료 어느 쪽으로 닫히든 불린다. */
  onClose: () => void;
  /** 완료를 눌렀을 때만 불린다. 다음 단계로 넘기는 자리다. */
  onDone?: () => void;
  /**
   * 버튼이 하는 일.
   *
   * 'next'는 다음 팝업을 여는 자리라 "다음 →", 'last'는 여기서 끝나므로 "완료"다.
   * 같은 말이 서로 다른 일을 하지 않도록 문구를 나눈다.
   */
  doneAction?: 'next' | 'last';
  /** 기본 단추 문구를 바꾸고 싶을 때만. */
  doneLabel?: string;
  /** 아직 확정할 값이 없을 때 기본 단추를 잠근다. */
  doneDisabled?: boolean;
  /**
   * 밑줄을 통째로 갈아끼운다.
   *
   * 고르기만 하는 팝업은 단추 하나면 되지만, 지우기와 저장처럼 둘을
   * 나란히 놓아야 하는 곳도 있다. 그런 곳은 이 자리를 직접 채운다.
   */
  footer?: React.ReactNode;
  /** 아래 버튼 바로 위에 구분선을 긋는다. 선은 버튼 영역 위쪽 여백을 거슬러 올라 내용 끝에 붙는다. */
  footerDivider?: boolean;
  /**
   * 'fit'은 내용만큼(기본), 'fixed'는 내용과 상관없이 같은 크기다.
   * 탭·검색·토글로 내용이 바뀌는 창은 'fixed'로 두어 크기가 출렁이지 않게 한다.
   */
  size?: 'fit' | 'fixed';
  /** 'fixed'일 때 화면 높이에서 차지할 비율(0~1). 창마다 내용에 알맞게 정한다. 기본 0.8. */
  fixedHeightRatio?: number;
  /**
   * 'fixed'일 때 비율 대신 쓸 높이(px). 이 틀을 쓰지 않는 창과 크기를 똑같이
   * 맞춰야 할 때 쓴다. 화면이 작으면 최대 높이(80%) 안으로 줄어든다.
   */
  fixedHeight?: number;
  /**
   * 글을 적는 칸이 있는 창은 켠다. 이 창은 화면 끝까지 그려져 자판이 올라와도
   * 창 크기가 줄지 않으므로, 자판 높이만큼 줄여 입력칸이 가려지지 않게 한다.
   */
  avoidKeyboard?: boolean;
  /** 주면 가운데 대신 화면 아래에서 이만큼 띄워 놓는다. */
  bottomGap?: number;
  children: React.ReactNode;
};

/**
 * 여행지·기간·인원이 공유하는 팝업 껍데기.
 *
 * 배경은 페이드로, 카드는 가운데에서 살짝 커지며 나타난다. reanimated의 레이아웃
 * 애니메이션(FadeIn 등)은 쓰지 않는다 — Modal 안에서 쓰면 애니메이션이 끝난 뒤에도
 * 뷰가 상태바 높이만큼 어긋난 자리에 남는다. transform은 레이아웃을 건드리지 않아
 * 그 문제가 없고, 닫힐 때 언마운트를 늦출 수 있어 퇴장 동작도 실제로 보인다.
 */
export default function PopupModal({
  visible,
  title,
  titleSize = 'default',
  titleLines = 1,
  titleNote,
  accessibilityLabel,
  subtitle,
  leading,
  overlayClose = false,
  compactHeader = false,
  hideClose = false,
  headerAction,
  onClose,
  onDone,
  doneAction = 'last',
  doneLabel,
  doneDisabled = false,
  footer,
  footerDivider = false,
  size = 'fit',
  fixedHeightRatio = 0.8,
  fixedHeight,
  avoidKeyboard = false,
  bottomGap,
  children,
}: Props) {
  const { mounted, backdropStyle, cardStyle } = useDialogMotion(visible);
  const isKeyboardVisible = useKeyboardVisible();
  const rootStyle = useModalRootStyle();

  const isNext = doneAction === 'next';
  const titleText = title && titleLines > 1 ? keepWords(title) : title;

  const Root = avoidKeyboard ? KeyboardAvoidingView : View;
  const rootProps = avoidKeyboard
    ? {
        // 'height'는 창이 뜨는 도중에 잰 높이로 굳어, 자판이 내려간 뒤 바닥이 빈다.
        behavior: 'padding' as const,
        // 안드로이드는 자판이 내려갈 때 시스템 바를 뺀 높이를 알려 준다. 그대로 두면
        // 그만큼 창이 덜 돌아와 어두운 막이 화면 아래에서 끊긴다.
        enabled: Platform.OS === 'ios' || isKeyboardVisible,
      }
    : {};

  const closeButton = (
    <Touch
      style={overlayClose && styles.closeOverlay}
      onPress={onClose}
      hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}
      accessibilityRole="button"
      accessibilityLabel="닫기"
    >
      <View style={styles.closeMark}>
        <View style={overlayClose && styles.closeFace}>
          <X size={normalize(22)} color="#4B5563" strokeWidth={2} />
        </View>
      </View>
    </Touch>
  );

  const handleDone = () => {
    if (doneDisabled) return;
    onDone?.();
    onClose();
  };

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Root
        style={[
          styles.root,
          rootStyle,
          bottomGap !== undefined && {
            justifyContent: 'flex-end',
            paddingBottom: bottomGap,
          },
        ]}
        accessibilityViewIsModal
        {...rootProps}
      >
        <StatusBar barStyle="dark-content" backgroundColor="transparent" />
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable
            testID="popup-backdrop"
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessible={false}
            importantForAccessibility="no"
          />
        </Animated.View>

        <Animated.View
          testID="popup-card"
          accessibilityLabel={title ? undefined : accessibilityLabel}
          style={[
            styles.card,
            size === 'fixed' &&
              (fixedHeight !== undefined
                ? { height: fixedHeight }
                : {
                    height: `${Math.round(fixedHeightRatio * 100)}%` as const,
                    maxHeight: `${Math.round(
                      fixedHeightRatio * 100,
                    )}%` as const,
                  }),
            cardStyle,
          ]}
        >
          {overlayClose ? null : (
            <View style={[styles.header, compactHeader && styles.headerCompact]}>
              {leading}
              {subtitle ? (
                <View style={styles.titleBlock}>
                  <Text
                    style={[styles.title, styles.titleOverSubtitle]}
                    numberOfLines={1}
                  >
                    {title}
                  </Text>
                  <Text style={styles.subtitle} numberOfLines={1}>
                    {subtitle}
                  </Text>
                </View>
              ) : title ? (
                <Text
                  style={[
                    styles.title,
                    titleSize === 'small' && styles.titleSmall,
                  ]}
                  numberOfLines={titleSize === 'small' ? titleLines : undefined}
                  accessibilityRole={titleSize === 'small' ? 'header' : undefined}
                  accessibilityLabel={titleLines > 1 ? title : undefined}
                >
                  {titleNote ? (
                    <>
                      {titleText}
                      <Text style={styles.titleNote}>{` ${titleNote}`}</Text>
                    </>
                  ) : (
                    titleText
                  )}
                </Text>
              ) : null}
              <View
                style={[styles.headerRight, !title && styles.headerRightAlone]}
              >
                {headerAction}
                {!hideClose && closeButton}
              </View>
            </View>
          )}

          <View
            testID="popup-body"
            style={[styles.body, size === 'fixed' && styles.bodyFixed]}
          >
            {children}
          </View>

          {overlayClose ? closeButton : null}

          {footer !== null && (
            <View style={styles.footer}>
              {footerDivider && <View style={styles.footerDivider} />}
              {footer !== undefined ? (
                footer
              ) : (
                <Touch
                  big
                  style={[
                    styles.doneButton,
                    doneDisabled && styles.doneButtonDisabled,
                  ]}
                  onPress={handleDone}
                  disabled={doneDisabled}
                  accessibilityRole="button"
                  accessibilityLabel={
                    doneLabel ?? (isNext ? '다음 단계로' : '선택 완료')
                  }
                  accessibilityState={{ disabled: doneDisabled }}
                >
                  <Text
                    style={[
                      styles.doneButtonText,
                      doneDisabled && styles.doneButtonTextDisabled,
                    ]}
                  >
                    {doneLabel ?? (isNext ? '다음' : '완료')}
                  </Text>
                </Touch>
              )}
            </View>
          )}
        </Animated.View>

        {/* 닫히기 시작하면 치워서, 그 뒤의 토스트는 앱 맨 위에 뜨게 한다. */}
        {visible && <AppToast />}
      </Root>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: normalize(20),
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(12, 15, 20, 0.28)',
  },
  card: {
    width: '100%',
    maxWidth: normalize(420),
    // 내용이 길면 안쪽 스크롤이 받아준다. 화면을 넘기지 않는 선에서 멈춘다.
    maxHeight: '80%',
    flexShrink: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: normalize(20),
    overflow: 'hidden',
    // 떠 있는 창이라 그림자는 이 틀에만 둔다.
    shadowColor: '#1A1A1A',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    // 제목은 아래 내용·버튼과 같은 선에서 시작한다.
    paddingLeft: normalize(16),
    paddingRight: normalize(8),
    paddingTop: normalize(14),
    paddingBottom: normalize(8),
  },
  headerCompact: {
    paddingTop: normalize(6),
    paddingBottom: normalize(4),
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
    marginRight: normalize(12),
  },
  subtitle: {
    marginTop: normalize(2),
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Regular',
    color: '#646B78',
    fontVariant: ['tabular-nums'],
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
  },
  headerRightAlone: {
    marginLeft: 'auto',
  },
  // 내용이 길면 여기가 줄어들면서 안쪽 스크롤을 내준다.
  // 밑줄과 머릿줄은 줄어들지 않아 항상 보인다.
  body: {
    flexShrink: 1,
  },
  bodyFixed: {
    flex: 1,
  },
  // 고른 뒤 눈과 손이 머무는 아래쪽에 둔다. 헤더 구석의 글자보다 겨냥하기 쉽다.
  footer: {
    paddingHorizontal: normalize(16),
    paddingTop: normalize(12),
    paddingBottom: normalize(16),
  },
  footerDivider: {
    height: 1,
    marginTop: normalize(-12),
    marginBottom: normalize(12),
    backgroundColor: '#E5E7EB',
  },
  doneButton: {
    height: normalize(56),
    borderRadius: normalize(16),
    backgroundColor: '#1344FF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(6),
  },
  doneButtonText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    letterSpacing: -0.3,
    color: '#FFFFFF',
  },
  doneButtonDisabled: {
    backgroundColor: '#E5E7EB',
  },
  doneButtonTextDisabled: {
    color: '#4B5563',
  },
  title: {
    ...{
      fontSize: normalize(18),
      fontFamily: 'Pretendard-Bold',
      color: '#1A1A1A',
      letterSpacing: -0.4,
    },
    fontSize: normalize(20),
  },
  titleSmall: {
    flex: 1,
    fontSize: normalize(17),
    letterSpacing: -0.3,
  },
  titleOverSubtitle: { fontSize: normalize(17), letterSpacing: -0.3 },
  titleNote: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Medium',
    letterSpacing: 0,
    color: '#646B78',
    fontVariant: ['tabular-nums'],
  },
  // 시안: 배경 없는 X. 눌리는 자리는 44.
  closeMark: {
    width: normalize(44),
    height: normalize(44),
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeOverlay: {
    position: 'absolute',
    top: normalize(8),
    right: normalize(8),
  },
  // 어떤 사진 위에서도 ×가 보이도록 흰 면을 깐다.
  closeFace: {
    width: normalize(36),
    height: normalize(36),
    borderRadius: normalize(18),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
});
