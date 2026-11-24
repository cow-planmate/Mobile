import { useRef, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuthStore } from '../../../store/useAuthStore';
import { useAlert } from '../../../contexts/AlertContext';
import { resolveApiUrl } from '../../../utils/apiUrl';
import { getDisplayErrorMessage } from '../../../utils/errorHandler';
import { resolveSnsFailMessage } from '../snsFailMessage';
import { isTrustedSnsCallbackUrl } from '../snsCallback';
import { getTrustedSnsOrigins } from '../snsCallbackConfig';
import type { AppStackParamList } from '../../../navigation/types';

type SnsProvider = 'google';

interface UseGoogleLoginOptions {
  /** 로그인 처리 중 생긴 오류 문구를 호출한 쪽이 보여 준다. */
  onError: (message: string) => void;
}

/** 구글 로그인 창을 열고, 서버가 돌려주는 콜백 주소를 읽어 로그인·가입을 이어 간다. */
export function useGoogleLogin({ onError }: UseGoogleLoginOptions) {
  const navigation =
    useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const oauthLogin = useAuthStore(state => state.oauthLogin);
  const { showAlert } = useAlert();

  const [snsAuthUrl, setSnsAuthUrl] = useState<string | null>(null);
  const [snsProvider, setSnsProvider] = useState<SnsProvider | null>(null);
  const handledSnsUrlRef = useRef<string | null>(null);

  const startGoogleLogin = () => {
    handledSnsUrlRef.current = null;
    setSnsProvider('google');
    setSnsAuthUrl(resolveApiUrl('/api/oauth/google'));
  };

  const closeSns = () => setSnsAuthUrl(null);

  // code는 토큰으로 교환되는 자격 증명이므로 우리 API와, 서버가 결과를 돌려보내는
  // 웹 프론트 콜백 출처에서 온 주소만 결과로 읽는다.
  const isSnsResultUrl = (url: string) =>
    isTrustedSnsCallbackUrl(url, getTrustedSnsOrigins()) &&
    (url.includes('status=SUCCESS') ||
      url.includes('status=NEED_ADDITIONAL_INFO') ||
      url.includes('status=FAIL'));

  const handleSnsNavigationStateChange = async (navState: { url: string }) => {
    const url = navState.url;

    if (isSnsResultUrl(url)) {
      if (handledSnsUrlRef.current === url) return;
      handledSnsUrlRef.current = url;

      setSnsAuthUrl(null);

      const queryParams = url.split('?')[1];
      if (!queryParams) return;

      const params = new URLSearchParams(queryParams);
      const status = params.get('status');
      if (status === 'SUCCESS') {
        const code = params.get('code');
        if (code) {
          try {
            await oauthLogin(code, snsProvider);
          } catch (e) {
            onError(
              getDisplayErrorMessage(
                e,
                '소셜 로그인에 실패했어요. 다시 시도해 주세요.',
              ),
            );
          }
        } else {
          showAlert({
            title: '오류',
            message: '소셜 로그인 정보가 올바르지 않아요.',
          });
        }
      } else if (status === 'NEED_ADDITIONAL_INFO') {
        const signupId = params.get('signupId');
        const needEmail = params.get('needEmail') === 'true';
        if (signupId) {
          navigation.navigate('OAuthAdditionalInfo', {
            signupId,
            needEmail,
            provider: snsProvider,
          });
        } else {
          showAlert({
            title: '오류',
            message: '가입 세션 정보가 올바르지 않아요.',
          });
        }
      } else {
        showAlert({
          title: '오류',
          message: resolveSnsFailMessage(params.get('reason')),
        });
      }
    }
  };

  /**
   * 결과 주소로 이동하려는 순간 가로채 앱이 처리한다. 웹 프론트 페이지를 열면
   * 그 페이지가 화면에 보이고, 일회용 code를 먼저 써 버릴 수도 있다.
   */
  const handleSnsShouldStartLoad = (request: { url: string }): boolean => {
    if (!isSnsResultUrl(request.url)) return true;
    void handleSnsNavigationStateChange({ url: request.url });
    return false;
  };

  return {
    snsAuthUrl,
    startGoogleLogin,
    closeSns,
    handleSnsNavigationStateChange,
    handleSnsShouldStartLoad,
  };
}
