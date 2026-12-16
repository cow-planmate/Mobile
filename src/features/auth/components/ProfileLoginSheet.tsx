import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import SheetModal from '../../../components/modals/SheetModal';
import { useAlert } from '../../../contexts/AlertContext';
import { useGoogleLogin } from '../hooks/useGoogleLogin';
import type { AppStackParamList } from '../../../navigation/types';
import { normalize } from '../../../utils/normalize';
import { tokens } from '../../../theme/tokens';
import GoogleIcon from './GoogleIcon';
import SnsLoginModal from './SnsLoginModal';

interface ProfileLoginSheetProps {
  visible: boolean;
  onClose: () => void;
}

/** 비회원이 상단의 '로그인'을 눌렀을 때 뜨는 시트. 구글·이메일 로그인과 가입이 한곳에 모인다. */
export default function ProfileLoginSheet({
  visible,
  onClose,
}: ProfileLoginSheetProps) {
  const navigation =
    useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { showAlert } = useAlert();
  const {
    snsAuthUrl,
    startGoogleLogin,
    closeSns,
    handleSnsNavigationStateChange,
    handleSnsShouldStartLoad,
  } = useGoogleLogin({
    onError: message => showAlert({ title: '로그인 실패', message }),
  });

  const handleGoogle = () => {
    onClose();
    startGoogleLogin();
  };

  const goTo = (screen: 'Login' | 'Signup') => {
    onClose();
    navigation.navigate(screen);
  };

  return (
    <>
      <SheetModal
        visible={visible}
        title="로그인하고 여행을 시작해 보세요"
        onClose={onClose}
        footer={
          <TouchableOpacity
            style={styles.signupButton}
            onPress={() => goTo('Signup')}
            activeOpacity={0.6}
            accessibilityRole="button"
            accessibilityLabel="이메일로 가입"
          >
            <Text style={styles.signupText}>이메일로 가입</Text>
          </TouchableOpacity>
        }
      >
        <View style={styles.body}>
          <TouchableOpacity
            style={styles.googleButton}
            onPress={handleGoogle}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Google로 계속하기"
          >
            <View style={styles.googleMark}>
              <GoogleIcon size={normalize(20)} />
            </View>
            <Text style={styles.googleText}>Google로 계속하기</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.emailButton}
            onPress={() => goTo('Login')}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="이메일로 로그인"
          >
            <Text style={styles.emailText}>이메일로 로그인</Text>
          </TouchableOpacity>
        </View>
      </SheetModal>
      <SnsLoginModal
        url={snsAuthUrl}
        onClose={closeSns}
        onNavigationStateChange={handleSnsNavigationStateChange}
        onShouldStartLoadWithRequest={handleSnsShouldStartLoad}
      />
    </>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: normalize(16),
    paddingTop: normalize(4),
    paddingBottom: normalize(8),
    gap: normalize(10),
  },
  googleButton: {
    height: normalize(52),
    borderRadius: normalize(14),
    backgroundColor: tokens.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(10),
  },
  // 파란 단추 위에서도 보이게 구글 표시를 흰 원에 얹는다.
  googleMark: {
    width: normalize(28),
    height: normalize(28),
    borderRadius: normalize(14),
    backgroundColor: tokens.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleText: {
    fontSize: normalize(16),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.white,
  },
  emailButton: {
    height: normalize(52),
    borderRadius: normalize(14),
    backgroundColor: tokens.colors.pageGround,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emailText: {
    fontSize: normalize(16),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.text,
  },
  signupButton: {
    minHeight: normalize(44),
    alignItems: 'center',
    justifyContent: 'center',
  },
  signupText: {
    fontSize: normalize(15),
    fontFamily: tokens.fontFamily.semibold,
    color: '#4B5563',
    textDecorationLine: 'underline',
  },
});
