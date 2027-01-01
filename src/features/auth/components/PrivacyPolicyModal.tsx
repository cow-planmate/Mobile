import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Touch from '../../../components/ui/Touch';
import EdgeScrollView from '../../../components/ui/EdgeScrollView';
import PopupModal from '../../../components/common/PopupModal';
import { normalize } from '../../../utils/normalize';

type PrivacyVariant = 'policy' | 'consent';

interface PrivacySection {
  title: string;
  bullets: string[];
}

// 문구는 웹(planmate2.0)의 PrivacyPolicyModal / Signup 동의 모달을 그대로 따른다.
const COMMON_SECTIONS: PrivacySection[] = [
  {
    title: '1. 수집·이용 목적',
    bullets: [
      '회원 관리 및 서비스 제공',
      '문의 대응 및 공지사항 전달',
      '맞춤형 서비스 제공 및 이벤트 안내',
    ],
  },
  {
    title: '2. 수집하는 개인정보 항목',
    bullets: ['필수 항목: 이메일, 비밀번호, 닉네임, 나이, 성별'],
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
      '회원가입 시 필수 항목 동의를 거부할 경우 회원가입이 불가합니다.',
      '선택 항목은 동의하지 않아도 회원가입은 가능하며, 일부 서비스 이용이 제한될 수 있습니다.',
    ],
  },
];

const POLICY_SECTIONS: PrivacySection[] = [
  COMMON_SECTIONS[0],
  {
    ...COMMON_SECTIONS[1],
    bullets: [
      ...COMMON_SECTIONS[1].bullets,
      'SNS 계정 로그인 시: 이메일 주소, 프로필 정보(닉네임, 프로필 이미지 등) 및 서비스 제공에 필요한 최소한의 계정 식별자',
    ],
  },
  COMMON_SECTIONS[2],
  COMMON_SECTIONS[3],
  {
    title: '5. SNS 계정 로그인 관련 안내',
    bullets: [
      '구글 등 외부 SNS 제공자는 OAuth 인증을 통해 로그인 기능만 제공하며, 회원님의 비밀번호를 당사에 제공하지 않습니다.',
      '당사는 SNS 제공자로부터 제공받은 최소한의 정보(이메일, 프로필 정보 등)를 회원 식별 및 서비스 제공 목적에 한정하여 이용합니다.',
      'SNS 계정 연동 해제 또는 회원 탈퇴 시, 관련 정보는 법령에 따른 보존 의무가 없는 한 지체 없이 파기됩니다.',
    ],
  },
];

const CONTENT: Record<
  PrivacyVariant,
  {
    title: string;
    subtitle?: string;
    closeLabel: string;
    sections: PrivacySection[];
    contact?: string;
  }
> = {
  policy: {
    title: '개인정보 처리방침',
    subtitle: '시행일: 2026년 9월 20일',
    closeLabel: '확인',
    sections: POLICY_SECTIONS,
    contact: '개인정보 관련 문의: arlawjdqls012@naver.com',
  },
  consent: {
    title: '개인정보 수집·이용 동의',
    closeLabel: '닫기',
    sections: COMMON_SECTIONS,
  },
};

interface PrivacyPolicyModalProps {
  visible: boolean;
  onClose: () => void;
  variant: PrivacyVariant;
}

export default function PrivacyPolicyModal({
  visible,
  onClose,
  variant,
}: PrivacyPolicyModalProps) {
  const content = CONTENT[variant];

  return (
    <PopupModal
      visible={visible}
      title={content.title}
      titleSize="small"
      compactHeader
      size="fixed"
      footerDivider
      onClose={onClose}
      footer={
        <Touch
          big
          style={styles.closeButton}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={content.closeLabel}
        >
          <Text style={styles.closeButtonText}>{content.closeLabel}</Text>
        </Touch>
      }
    >
      <EdgeScrollView
        hideBottomEdge
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator
      >
        {content.subtitle ? (
          <Text style={styles.subtitle}>{content.subtitle}</Text>
        ) : null}
        {content.sections.map(section => (
          <View key={section.title} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            {section.bullets.map(bullet => (
              <View key={bullet} style={styles.bulletRow}>
                <Text
                  style={styles.bullet}
                  accessible={false}
                  importantForAccessibility="no"
                >
                  •
                </Text>
                <Text style={[styles.bullet, styles.bulletText]}>{bullet}</Text>
              </View>
            ))}
          </View>
        ))}
        {content.contact ? (
          <Text style={[styles.bullet, styles.section]}>{content.contact}</Text>
        ) : null}
      </EdgeScrollView>
    </PopupModal>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(18),
  },
  subtitle: {
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
    color: '#646B78',
  },
  section: { marginTop: normalize(18) },
  sectionTitle: {
    fontSize: normalize(15),
    lineHeight: normalize(22),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  bulletRow: {
    flexDirection: 'row',
    gap: normalize(6),
    marginTop: normalize(4),
  },
  bullet: {
    fontSize: normalize(14),
    lineHeight: normalize(21),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
  },
  bulletText: { flex: 1 },
  closeButton: {
    height: normalize(56),
    borderRadius: normalize(16),
    backgroundColor: '#F1F3F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
});
