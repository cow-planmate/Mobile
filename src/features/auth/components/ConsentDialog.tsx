import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Touch from '../../../components/ui/Touch';
import Animated from 'react-native-reanimated';
import X from 'lucide-react-native/dist/esm/icons/x';
import { AUTH_A, COLORS, FONTS } from '../authTokens';
import { useDialogMotion } from '../../../hooks/useDialogMotion';
import { useModalRootStyle } from '../../../hooks/useModalRootStyle';
import { keepWords } from '../../../utils/keepWords';
import { sf, sp } from '../../../utils/normalize';

interface ConsentSection {
  title: string;
  bullets: string[];
}

const SUMMARY =
  '가입과 서비스 제공을 위해 아래 정보를 수집하고, 탈퇴하면 바로 삭제해요.';

const getSections = (collectedItems: string): ConsentSection[] => [
  {
    title: '1. 수집·이용 목적',
    bullets: [
      '회원 관리 및 서비스 제공',
      '문의 대응 및 공지사항 전달',
      '맞춤형 서비스 제공',
    ],
  },
  {
    title: '2. 수집하는 개인정보 항목',
    bullets: [`필수 항목: ${collectedItems}`],
  },
  {
    title: '3. 개인정보 보유·이용 기간',
    bullets: [
      '회원 탈퇴 시 지체 없이 파기',
      '단, 관련 법령에 따라 보존이 필요한 경우 해당 기간 동안 보관',
    ],
  },
  {
    title: '4. 동의 거부 권리 및 불이익 안내',
    bullets: [
      '동의를 거부할 수 있으며, 필수 항목 동의를 거부하면 회원가입이 불가합니다.',
    ],
  },
];

interface ConsentDialogProps {
  visible: boolean;
  /** 수집하는 항목. 예: 이메일, 닉네임, 생년월일, 성별 */
  collectedItems: string;
  onClose: () => void;
}

/** 회원가입 개인정보 수집·이용 동의 내용을 보여 주는 가운데 창. 닫아도 동의는 자동으로 체크되지 않는다. */
export default function ConsentDialog({
  visible,
  collectedItems,
  onClose,
}: ConsentDialogProps) {
  const { width, height } = useWindowDimensions();
  const cardWidth = Math.min(width - sf(20) * 2, sf(420));
  const { mounted, backdropStyle, cardStyle } = useDialogMotion(visible);
  const rootStyle = useModalRootStyle();

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={[styles.overlay, rootStyle]} accessibilityViewIsModal>
        <Animated.View style={[styles.backdrop, backdropStyle]} />
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessible={false}
          importantForAccessibility="no"
        />
        <Animated.View
          style={[
            styles.card,
            { width: cardWidth, maxHeight: height * 0.8 },
            cardStyle,
          ]}
        >
          <View style={styles.header}>
            <Text style={styles.title} accessibilityRole="header">
              개인정보 수집·이용 동의
            </Text>
            <Touch
              onPress={onClose}
              style={styles.closeButton}
              accessibilityRole="button"
              accessibilityLabel="개인정보 수집·이용 동의 닫기"
            >
              <X size={sf(20)} color={AUTH_A.text} />
            </Touch>
          </View>
          <View style={styles.divider} />

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator
          >
            <Text style={styles.summary} accessibilityLabel={SUMMARY}>
              {keepWords(SUMMARY)}
            </Text>
            {getSections(collectedItems).map(section => (
              <View key={section.title} style={styles.section}>
                <Text style={styles.sectionTitle}>{section.title}</Text>
                {section.bullets.map(bullet => (
                  <View
                    key={bullet}
                    style={styles.bulletRow}
                    accessible
                    accessibilityLabel={bullet}
                  >
                    <Text style={[styles.bullet, styles.bulletMark]}>·</Text>
                    <Text style={[styles.bullet, styles.bulletText]}>
                      {keepWords(bullet)}
                    </Text>
                  </View>
                ))}
              </View>
            ))}
          </ScrollView>
          <View style={styles.divider} />
          <View style={styles.bottomSpace} />
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(12, 15, 20, 0.28)',
  },
  card: {
    backgroundColor: COLORS.surfaceRaised,
    borderRadius: sf(20),
    overflow: 'hidden',
    // 떠 있는 창이라 그림자를 쓴다.
    shadowColor: '#1A1A1A',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  header: {
    height: sf(48),
    paddingTop: sf(4),
    paddingLeft: sf(16),
    paddingRight: sf(8),
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    flex: 1,
    fontSize: sp(17),
    letterSpacing: -0.3,
    fontFamily: FONTS.bold,
    color: AUTH_A.text,
  },
  closeButton: {
    width: sf(44),
    height: sf(44),
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: sf(16),
    backgroundColor: AUTH_A.line,
  },
  scroll: { flexShrink: 1, flexGrow: 0 },
  bottomSpace: { height: sf(16) },
  scrollContent: {
    paddingHorizontal: sf(16),
    paddingTop: sf(16),
    paddingBottom: sf(24),
  },
  summary: {
    fontSize: sp(15),
    lineHeight: sf(22),
    fontFamily: FONTS.semibold,
    color: AUTH_A.text,
    marginBottom: sf(20),
  },
  section: { marginBottom: sf(20) },
  sectionTitle: {
    fontSize: sp(15),
    fontFamily: FONTS.bold,
    color: AUTH_A.text,
    marginBottom: sf(6),
  },
  bullet: {
    fontSize: sp(14),
    lineHeight: sf(21),
    fontFamily: FONTS.regular,
    color: AUTH_A.textMuted,
  },
  // 둘째 줄이 첫 줄 글자와 같은 자리에서 시작하도록 점과 글을 나눈다.
  bulletRow: { flexDirection: 'row', marginBottom: sf(4) },
  bulletMark: { width: sf(12) },
  bulletText: { flex: 1 },
});
