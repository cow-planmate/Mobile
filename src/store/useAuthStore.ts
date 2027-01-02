import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { resolveApiUrl } from '../utils/apiUrl';
import {
  ACCESS_TOKEN_RECEIVED_AT_KEY,
  LOGOUT_CLEARED_KEYS,
  IDENTITY_CLEARED_KEYS,
  LAST_LOGIN_METHOD_KEY,
  LAST_LOGIN_EMAIL_KEY,
} from '../constants/storageKeys';
import { observeAccessToken } from '../api/axiosConfig';
import { queryClient } from '../api/queryClient';
import { clearWebViewCookies } from '../features/auth/webViewCookies';
import {
  clearRefreshToken,
  getRefreshToken,
  migrateLegacyRefreshToken,
  setRefreshToken,
} from '../utils/refreshTokenStorage';

export interface User {
  userId: string;
  nickname: string;
  email: string;
  /** 올린 프로필 사진. 없으면 빈 값이고, 이 값을 저장하기 전에 로그인한 기기에는 아예 없다. */
  profileImageUrl?: string;
}

export type LoginMethod = 'email' | 'google';

interface AuthState {
  user: User | null;
  isLoading: boolean;

  isInitializing: boolean;
  needsThemeSelection: boolean;

  lastLoginMethod: LoginMethod | null;
  lastLoginEmail: string | null;
  setNeedsThemeSelection: (val: boolean) => void;
  setUser: (user: User | null) => void;
  /** 닉네임이 바뀌었을 때 화면과 기기에 저장해 둔 로그인 정보를 함께 고친다. */
  updateNickname: (nickname: string) => Promise<void>;
  /** 프로필 사진이 바뀌었을 때 화면과 기기에 저장해 둔 로그인 정보를 함께 고친다. */
  updateProfileImage: (profileImageUrl: string) => Promise<void>;

  initialize: () => Promise<void>;

  login: (email: string, password: string) => Promise<void>;

  logout: () => Promise<void>;

  clearSession: (options?: { forgetLoginMethod?: boolean }) => Promise<void>;

  revokeRefreshToken: () => Promise<void>;

  oauthLogin: (
    code: string,
    provider: 'google' | null,
  ) => Promise<void>;

  /** 네이티브 구글 로그인으로 받은 ID 토큰을 서버에 보낸다. 신규 회원이면 가입에 필요한 정보를 돌려준다. */
  googleIdTokenLogin: (idToken: string) => Promise<GoogleIdTokenLoginResult>;

  oauthComplete: (
    data: {
      signupId: string;
      email: string | null;
      birthdate: string;
      gender: string;
    },
    provider?: 'google' | null,
  ) => Promise<void>;
}

export type GoogleIdTokenLoginResult =
  | { status: 'SUCCESS' }
  | { status: 'NEED_ADDITIONAL_INFO'; signupId: string; needEmail: boolean };

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: false,
  isInitializing: true,
  needsThemeSelection: false,
  lastLoginMethod: null,
  lastLoginEmail: null,
  setNeedsThemeSelection: (val) => set({ needsThemeSelection: val }),
  setUser: (user) => set({ user }),

  initialize: async () => {
    try {
      await migrateLegacyRefreshToken();

      const [[, userJson], [, token], [, lastMethod], [, lastEmail], [, tokenReceivedAt]] =
        await AsyncStorage.multiGet([
          'user',
          'accessToken',
          LAST_LOGIN_METHOD_KEY,
          LAST_LOGIN_EMAIL_KEY,
          ACCESS_TOKEN_RECEIVED_AT_KEY,
        ]);

      if (userJson && token) {
        const receivedAtMs = tokenReceivedAt ? Number(tokenReceivedAt) : NaN;
        if (Number.isFinite(receivedAtMs)) {
          observeAccessToken(token, receivedAtMs);
        }
        const savedUser: User = JSON.parse(userJson);
        set({ user: savedUser });
        // 사진 주소를 저장하기 전에 로그인한 기기는 한 번만 받아 채운다.
        if (savedUser.profileImageUrl === undefined) {
          axios
            .get(resolveApiUrl('/api/user/profile'))
            .then(({ data }) => {
              if (get().user?.userId !== savedUser.userId) return undefined;
              return get().updateProfileImage(data?.profileImageUrl || '');
            })
            .catch(() => {});
        }
      }
      if (lastMethod === 'email' || lastMethod === 'google') {
        set({ lastLoginMethod: lastMethod });
      }
      if (lastEmail) {
        set({ lastLoginEmail: lastEmail });
      }
    } catch (error) {
      console.error('Failed to initialize auth store:', error);
    } finally {
      set({ isInitializing: false });
    }
  },

  login: async (email, password) => {
    set({ isLoading: true });

    try {
      const response = await axios.post(
        '/api/auth/login',
        {
          email,
          password,
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      const data = response.data;

      const {
        accessToken,
        refreshToken,
        userId,
        nickname,
        email: userEmail,
        profileImageUrl,
      } = data;

      if (accessToken && refreshToken && userId) {
        const receivedAtMs = Date.now();
        const userData: User = {
          userId,
          nickname: nickname || '사용자',
          email: userEmail || email,
          profileImageUrl: profileImageUrl || '',
        };

        await setRefreshToken(refreshToken);
        await AsyncStorage.multiSet([
          ['user', JSON.stringify(userData)],
          ['accessToken', accessToken],
          [ACCESS_TOKEN_RECEIVED_AT_KEY, String(receivedAtMs)],
          [LAST_LOGIN_METHOD_KEY, 'email'],
          [LAST_LOGIN_EMAIL_KEY, email],
        ]);
        observeAccessToken(accessToken, receivedAtMs);

        set({ user: userData, lastLoginMethod: 'email', lastLoginEmail: email });
      } else {
        throw new Error(data.message || '서버 응답 형식이 올바르지 않아요.');
      }
    } catch (error) {
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  oauthLogin: async (code, provider) => {
    set({ isLoading: true });

    try {

      const response = await axios.post(resolveApiUrl('/api/oauth/exchange'), {
        code,
      });

      const { accessToken, refreshToken, userId, nickname, email } =
        response.data;

      if (!accessToken || !refreshToken || !userId) {
        throw new Error('서버 응답 형식이 올바르지 않아요.');
      }

      const userData: User = {
        userId,
        nickname: nickname || '사용자',
        email: email || '',
        profileImageUrl: response.data.profileImageUrl || '',
      };

      const receivedAtMs = Date.now();
      await setRefreshToken(refreshToken);
      await AsyncStorage.multiSet([
        ['user', JSON.stringify(userData)],
        ['accessToken', accessToken],
        [ACCESS_TOKEN_RECEIVED_AT_KEY, String(receivedAtMs)],
        ...(provider ? [[LAST_LOGIN_METHOD_KEY, provider] as [string, string]] : []),
      ]);
      observeAccessToken(accessToken, receivedAtMs);

      set({ user: userData, ...(provider ? { lastLoginMethod: provider } : {}) });
    } catch (error) {
      console.error('OAuth Login error:', error);
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  googleIdTokenLogin: async idToken => {
    set({ isLoading: true });

    try {
      const response = await axios.post(
        resolveApiUrl('/api/oauth/google/id-token'),
        { idToken },
      );
      const { status, login, signupId, needEmail } = response.data ?? {};

      if (status === 'NEED_ADDITIONAL_INFO' && signupId) {
        return {
          status: 'NEED_ADDITIONAL_INFO',
          signupId,
          needEmail: needEmail === true,
        };
      }

      if (
        status !== 'SUCCESS' ||
        !login?.accessToken ||
        !login?.refreshToken ||
        !login?.userId
      ) {
        throw new Error('서버 응답 형식이 올바르지 않아요.');
      }

      const userData: User = {
        userId: login.userId,
        nickname: login.nickname || '사용자',
        email: login.email || '',
        profileImageUrl: login.profileImageUrl || '',
      };

      const receivedAtMs = Date.now();
      await setRefreshToken(login.refreshToken);
      await AsyncStorage.multiSet([
        ['user', JSON.stringify(userData)],
        ['accessToken', login.accessToken],
        [ACCESS_TOKEN_RECEIVED_AT_KEY, String(receivedAtMs)],
        [LAST_LOGIN_METHOD_KEY, 'google'],
      ]);
      observeAccessToken(login.accessToken, receivedAtMs);

      set({ user: userData, lastLoginMethod: 'google' });
      return { status: 'SUCCESS' };
    } catch (error) {
      console.error('Google ID token login error:', error);
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  oauthComplete: async (data, provider) => {
    set({ isLoading: true });
    try {
      const response = await axios.post(
        resolveApiUrl('/api/oauth/complete'),
        data
      );

      const { accessToken, refreshToken, userId, nickname, email } =
        response.data;

      if (accessToken && refreshToken && userId) {
        const receivedAtMs = Date.now();
        const userData: User = {
          userId,
          nickname: nickname || '사용자',
          email: email || data.email || '',
          profileImageUrl: response.data.profileImageUrl || '',
        };

        await setRefreshToken(refreshToken);
        await AsyncStorage.multiSet([
          ['user', JSON.stringify(userData)],
          ['accessToken', accessToken],
          [ACCESS_TOKEN_RECEIVED_AT_KEY, String(receivedAtMs)],
          ...(provider ? [[LAST_LOGIN_METHOD_KEY, provider] as [string, string]] : []),
        ]);
        observeAccessToken(accessToken, receivedAtMs);

        set({
          user: userData,
          ...(provider ? { lastLoginMethod: provider } : {}),
        });
      } else {
        throw new Error('서버 응답 형식이 올바르지 않아요.');
      }
    } catch (error) {
      console.error('OAuth Complete error:', error);
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  updateNickname: async nickname => {
    const { user } = get();
    if (!user || user.nickname === nickname) return;

    const nextUser = { ...user, nickname };
    set({ user: nextUser });
    try {
      await AsyncStorage.setItem('user', JSON.stringify(nextUser));
    } catch (error) {
      console.error('Failed to save nickname:', error);
    }
  },

  updateProfileImage: async profileImageUrl => {
    const { user } = get();
    if (!user || user.profileImageUrl === profileImageUrl) return;

    const nextUser = { ...user, profileImageUrl };
    set({ user: nextUser });
    try {
      await AsyncStorage.setItem('user', JSON.stringify(nextUser));
    } catch (error) {
      console.error('Failed to save profile image:', error);
    }
  },

  clearSession: async (options) => {
    const forgetLoginMethod = options?.forgetLoginMethod ?? false;

    set({ user: null, ...(forgetLoginMethod ? { lastLoginMethod: null, lastLoginEmail: null } : {}) });
    queryClient.clear();
    try {
      await Promise.all([
        AsyncStorage.multiRemove(
          forgetLoginMethod
            ? [...LOGOUT_CLEARED_KEYS, ...IDENTITY_CLEARED_KEYS]
            : LOGOUT_CLEARED_KEYS,
        ),
        clearRefreshToken(),
      ]);
    } finally {
      await clearWebViewCookies();
    }
  },

  revokeRefreshToken: async () => {
    try {
      const accessToken = await AsyncStorage.getItem('accessToken');
      const refreshToken = await getRefreshToken();
      if (!accessToken || !refreshToken) return;

      await axios.post(
        resolveApiUrl('/api/auth/logout'),
        { refreshToken },
        { headers: { Authorization: `Bearer ${accessToken}` } },
      );
    } catch (error) {

      console.error('리프레시 토큰 폐기 실패:', error);
    }
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      const accessToken = await AsyncStorage.getItem('accessToken');
      const refreshToken = await getRefreshToken();

      if (accessToken) {
        await axios.post(
          resolveApiUrl('/api/auth/logout'),
          { refreshToken: refreshToken || '' },
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          }
        );
      }
    } catch (error) {
      console.error('서버 로그아웃 요청 실패:', error);
    } finally {
      await get().clearSession();
      set({ isLoading: false });
    }
  },
}));
