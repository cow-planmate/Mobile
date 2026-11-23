import React, { useRef } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import SheetModal from './SheetModal';
import { navigationRef } from '../../navigation/navigationRef';
import {
  LOGIN_PROMPT_MESSAGES,
  LoginPromptReason,
  useLoginPromptStore,
} from '../../store/useLoginPromptStore';
import { normalize } from '../../utils/normalize';
import { tokens } from '../../theme/tokens';

/**
 * 비회원이 로그인이 필요한 행동을 눌렀을 때 뜨는 시트.
 * 앱 전체에서 하나만 두고 useLoginPromptStore의 reason으로 연다.
 */
export default function LoginPromptSheet() {
  const reason = useLoginPromptStore(state => state.reason);
  const confirm = useLoginPromptStore(state => state.confirm);
  const dismiss = useLoginPromptStore(state => state.dismiss);

  // 닫히는 동안 문구가 비어 보이지 않도록 마지막 이유를 기억한다.
  const lastReasonRef = useRef<LoginPromptReason>('savePlan');
  if (reason) lastReasonRef.current = reason;

  const handleLogin = () => {
    confirm();
    navigationRef.navigate('Login');
  };

  return (
    <SheetModal
      visible={reason !== null}
      title="로그인이 필요해요"
      onClose={dismiss}
      footer={
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleLogin}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="로그인하기"
          >
            <Text style={styles.primaryText}>로그인하기</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.laterButton}
            onPress={dismiss}
            activeOpacity={0.6}
            accessibilityRole="button"
            accessibilityLabel="다음에 할게요"
          >
            <Text style={styles.laterText}>다음에 할게요</Text>
          </TouchableOpacity>
        </View>
      }
    >
      <View style={styles.body}>
        <Text style={styles.message}>
          {LOGIN_PROMPT_MESSAGES[lastReasonRef.current]}
        </Text>
      </View>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: normalize(16),
    paddingTop: normalize(4),
    paddingBottom: normalize(12),
  },
  message: {
    fontSize: normalize(15),
    lineHeight: normalize(22),
    fontFamily: tokens.fontFamily.medium,
    color: tokens.colors.textSecondary,
    letterSpacing: -0.2,
  },
  footer: {
    gap: normalize(4),
  },
  primaryButton: {
    height: normalize(52),
    borderRadius: normalize(14),
    backgroundColor: tokens.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    fontSize: normalize(16),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.white,
  },
  laterButton: {
    height: normalize(44),
    alignItems: 'center',
    justifyContent: 'center',
  },
  laterText: {
    fontSize: normalize(14),
    fontFamily: tokens.fontFamily.medium,
    color: tokens.colors.textMuted,
  },
});
