import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useRef,
  useEffect,
} from 'react';
import { View, Text, Modal, StyleSheet } from 'react-native';
import Touch from '../components/ui/Touch';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  runOnJS,
  Easing,
} from 'react-native-reanimated';
import { useModalRootStyle } from '../hooks/useModalRootStyle';
import { normalize } from '../utils/normalize';

interface AlertButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

interface AlertOptions {
  /** 무슨 일인지 말하는 문장. "오류", "알림"처럼 뜻 없는 제목은 쓰지 않는다. */
  title: string;
  message?: string;
  /** 실행하면 함께 바뀌는 것. 설명 아래에 조금 띄워 진하게 쓴다. */
  note?: string;
  /** 그만두는 버튼을 먼저, 실행하는 버튼을 마지막에 둔다. */
  buttons?: AlertButton[];
  /** 어느 버튼을 눌러도 바뀌는 것이 있을 때. 뒤로 가기는 버튼을 대신 누르지 않고 창만 닫는다. */
  backOnlyCloses?: boolean;
}

interface AlertContextType {
  showAlert: (options: AlertOptions) => void;
}

const AlertContext = createContext<AlertContextType | null>(null);

export function useAlert(): AlertContextType {
  const ctx = useContext(AlertContext);
  if (!ctx) {
    throw new Error('useAlert must be used within <AlertProvider>');
  }
  return ctx;
}

export function AlertProvider({ children }: { children: React.ReactNode }) {
  const [visible, setVisible] = useState(false);
  const [options, setOptions] = useState<AlertOptions | null>(null);
  const queueRef = useRef<AlertOptions[]>([]);
  const pendingCallbackRef = useRef<(() => void) | undefined>(undefined);

  const visibleRef = useRef(false);
  const rootStyle = useModalRootStyle();

  const backdrop = useSharedValue(0);
  const scale = useSharedValue(0.96);
  const opacity = useSharedValue(0);

  const showAlertInternal = useCallback((opts: AlertOptions) => {
    visibleRef.current = true;
    setOptions(opts);
    setVisible(true);
  }, []);

  const onAnimateOutDone = useCallback(() => {
    visibleRef.current = false;
    setVisible(false);
    setOptions(null);
    const cb = pendingCallbackRef.current;
    pendingCallbackRef.current = undefined;
    cb?.();

    if (queueRef.current.length > 0) {
      const next = queueRef.current.shift()!;
      setTimeout(() => showAlertInternal(next), 120);
    }
  }, [showAlertInternal]);

  const animateIn = useCallback(() => {
    backdrop.value = withTiming(1, {
      duration: 200,
      easing: Easing.out(Easing.cubic),
    });
    scale.value = withTiming(1, {
      duration: 200,
      easing: Easing.out(Easing.cubic),
    });
    opacity.value = withTiming(1, {
      duration: 200,
      easing: Easing.out(Easing.cubic),
    });
  }, [backdrop, scale, opacity]);

  const animateOut = useCallback(
    (cb?: () => void) => {
      pendingCallbackRef.current = cb;
      backdrop.value = withTiming(0, {
        duration: 160,
        easing: Easing.in(Easing.cubic),
      });
      scale.value = withTiming(0.96, {
        duration: 160,
        easing: Easing.in(Easing.cubic),
      });
      opacity.value = withTiming(
        0,
        { duration: 160, easing: Easing.in(Easing.cubic) },
        finished => {
          if (finished) {
            runOnJS(onAnimateOutDone)();
          }
        },
      );
    },
    [backdrop, scale, opacity, onAnimateOutDone],
  );

  useEffect(() => {
    if (visible && options) {
      backdrop.value = 0;
      scale.value = 0.96;
      opacity.value = 0;

      const t = setTimeout(animateIn, 50);
      return () => clearTimeout(t);
    }
  }, [visible, options, animateIn, backdrop, scale, opacity]);

  const showAlert = useCallback(
    (opts: AlertOptions) => {
      if (visibleRef.current) {
        queueRef.current.push(opts);
        return;
      }
      showAlertInternal(opts);
    },
    [showAlertInternal],
  );

  const contextValue = useMemo(() => ({ showAlert }), [showAlert]);

  const handlePress = useCallback(
    (button?: AlertButton) => {
      animateOut(() => button?.onPress?.());
    },
    [animateOut],
  );

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdrop.value * 0.28,
  }));

  const cardStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  const buttons: AlertButton[] =
    options?.buttons && options.buttons.length > 0
      ? options.buttons
      : [{ text: '확인', style: 'default' }];

  return (
    <AlertContext.Provider value={contextValue}>
      {children}
      <Modal
        visible={visible}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={() =>
          // 그만두는 버튼이 없으면 잃는 동작을 대신 누르지 않고 닫기만 한다.
          handlePress(
            options?.backOnlyCloses
              ? undefined
              : buttons.find(b => b.style === 'cancel') ??
                  buttons.slice(0, 1).find(b => b.style !== 'destructive'),
          )
        }
      >
        <View style={[s.overlay, rootStyle]}>
          <Animated.View style={[s.backdrop, backdropStyle]} />
          <Animated.View style={[s.card, cardStyle]} accessibilityViewIsModal>
            <View>
              <Text style={s.title} accessibilityRole="header">
                {options?.title}
              </Text>
              {options?.message ? (
                <Text style={s.message}>{options.message}</Text>
              ) : null}
              {options?.note ? (
                <Text style={[s.message, s.note]}>{options.note}</Text>
              ) : null}
            </View>

            <View style={s.buttonRow}>
              {buttons.map((btn, i) => {
                const isDestructive = btn.style === 'destructive';
                // 실행하는 버튼은 늘 오른쪽 끝에 색을 채워 둔다. 잃는 것이 있으면
                // 빨강이다. 왼쪽은 회색이고, 거기서도 잃는 것이 있으면 글자만 빨갛다.
                const isAction = i === buttons.length - 1;

                return (
                  <Touch
                    key={i}
                    testID={`alert-button-${i}`}
                    accessibilityRole="button"
                    accessibilityLabel={btn.text}
                    big={isAction}
                    style={[
                      s.button,
                      isAction && s.buttonAction,
                      isAction && isDestructive && s.buttonDestructive,
                    ]}
                    onPress={() => handlePress(btn)}
                  >
                    <Text
                      style={[
                        s.buttonText,
                        isDestructive && s.buttonTextDestructive,
                        isAction && s.buttonTextAction,
                      ]}
                    >
                      {btn.text}
                    </Text>
                  </Touch>
                );
              })}
            </View>
          </Animated.View>
        </View>
      </Modal>
    </AlertContext.Provider>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: normalize(20),
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0C0F14',
  },
  // 폭·모서리·버튼은 다른 창(PopupModal)과 같게 맞춘다.
  card: {
    width: '100%',
    maxWidth: normalize(420),
    backgroundColor: '#FFFFFF',
    borderRadius: normalize(20),
    paddingTop: normalize(24),
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(16),
    shadowColor: '#1A1A1A',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  title: {
    fontSize: normalize(18),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
    lineHeight: normalize(26),
    letterSpacing: -0.4,
  },
  message: {
    marginTop: normalize(6),
    fontSize: normalize(15),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
    lineHeight: normalize(23),
  },
  note: {
    marginTop: normalize(8),
    color: '#1A1A1A',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: normalize(8),
    marginTop: normalize(24),
  },
  button: {
    flex: 1,
    height: normalize(56),
    borderRadius: normalize(16),
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F1F3F5',
  },
  buttonAction: {
    backgroundColor: '#1344FF',
  },
  buttonDestructive: {
    backgroundColor: '#CF2020',
  },
  buttonText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  buttonTextDestructive: {
    color: '#CF2020',
  },
  buttonTextAction: {
    color: '#FFFFFF',
  },
});
