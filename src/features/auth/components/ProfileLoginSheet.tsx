import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import PopupModal from '../../../components/modals/PopupModal';
import { useAlert } from '../../../contexts/AlertContext';
import { useGoogleLogin } from '../hooks/useGoogleLogin';
import type { AppStackParamList } from '../../../navigation/types';
import { normalize } from '../../../utils/normalize';
import GoogleIcon from './GoogleIcon';
import SnsLoginModal from './SnsLoginModal';

interface ProfileLoginSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  /** 로그인 방법을 고른 순간. 창도 여기서 닫는다. 없으면 onClose를 부른다. */
  onProceed?: () => void;
  /** 구글 로그인을 취소했거나 실패했을 때. */
  onGoogleAbort?: () => void;
}

/** 비회원에게 로그인 방법을 고르게 하는 가운데 창. 구글·이메일 로그인과 가입이 한곳에 모인다. */
export default function ProfileLoginSheet({
  visible,
  onClose,
  title = '로그인하고 여행을 시작해 보세요',
  onProceed = onClose,
  onGoogleAbort,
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
    onError: message => {
      onGoogleAbort?.();
      showAlert({ title: '로그인하지 못했어요', message });
    },
    onCancel: onGoogleAbort,
  });

  const handleGoogle = () => {
    onProceed();
    startGoogleLogin();
  };

  const goTo = (screen: 'Login' | 'Signup') => {
    onProceed();
    navigation.navigate(screen);
  };

  return (
    <>
      <PopupModal
        visible={visible}
        title={title}
        titleSize="small"
        titleLines={2}
        compactHeader
        onClose={onClose}
        footer={null}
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
          <TouchableOpacity
            style={styles.signupButton}
            onPress={() => goTo('Signup')}
            activeOpacity={0.6}
            accessibilityRole="button"
            accessibilityLabel="이메일로 가입"
          >
            <Text style={styles.signupText}>이메일로 가입</Text>
          </TouchableOpacity>
        </View>
      </PopupModal>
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
    paddingTop: normalize(8),
    paddingBottom: normalize(14),
    gap: normalize(10),
  },
  googleButton: {
    height: normalize(56),
    borderRadius: normalize(16),
    backgroundColor: '#1344FF',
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
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
  },
  emailButton: {
    height: normalize(56),
    borderRadius: normalize(16),
    backgroundColor: '#F1F3F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emailText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  signupButton: {
    minHeight: normalize(44),
    alignItems: 'center',
    justifyContent: 'center',
  },
  signupText: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-SemiBold',
    color: '#4B5563',
    textDecorationLine: 'underline',
  },
});
