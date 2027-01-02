import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import NetInfo from '@react-native-community/netinfo';
import { useAlert } from '../../../contexts/AlertContext';
import Toast from 'react-native-toast-message';
import { showToastAfterClose } from '../../../utils/toast';
import FastImage from 'react-native-fast-image';
import {
  launchImageLibrary,
  type ImagePickerResponse,
} from 'react-native-image-picker';
import axios from 'axios';
import { useAuthStore } from '../../../store/useAuthStore';
import { useWebSocket } from '../../../contexts/WebSocketContext';
import ProfileScreenView from './ProfileScreen.view';
import { resolveApiUrl } from '../../../utils/apiUrl';
import { changePassword } from '../../../api/auth';
import { getDisplayErrorMessage } from '../../../utils/errorHandler';
import {
  deleteProfileImage,
  updateProfileVisibility,
  uploadProfileImage,
} from '../../../api/user';
import {
  useUserProfile,
  UserProfile,
  USER_PROFILE_QUERY_KEY,
} from '../../../hooks/useUserProfile';
import { useSubmitLock } from '../../../hooks/useSubmitLock';
import { buildProfileImageUploadFile } from '../utils/profileImage';
import { retryButtons } from '../../../utils/retryButtons';
const EMPTY_PROFILE: UserProfile = {
  name: '',
  email: '',
  profileImageUrl: '',
  profilePublic: false,
  birthdate: '',
  gender: '',
  preferredThemes: [],
  socialLogin: false,
  myPlans: [],
};

export default function ProfileScreen({ route }: any) {
  const { showAlert } = useAlert();
  const { disconnect } = useWebSocket();
  const queryClient = useQueryClient();
  const { data, isLoading, isError, isPending, isPaused, refetch } =
    useUserProfile();
  const user = data ?? EMPTY_PROFILE;
  // 오프라인이면 요청이 멈춰 있어 isLoading·isError가 모두 false다. 처음 받는
  // 프로필이 멈춘 경우만 따로 짚지 않으면 빈 프로필이 그대로 보인다.
  const offline = !!isPending && !!isPaused;
  const wasOffline = useRef(false);

  useEffect(() => {
    if (offline) {
      wasOffline.current = true;
      return;
    }
    if (wasOffline.current) {
      wasOffline.current = false;
      Toast.show({
        type: 'success',
        text1: '다시 연결됐어요',
        text2: '최신 내용을 불러오고 있어요',
        position: 'top',
        visibilityTime: 2500,
      });
    }
  }, [offline]);

  const handleRetryOffline = useCallback(async () => {
    const state = await NetInfo.fetch();
    if (state.isConnected) {
      void refetch();
      return;
    }
    Toast.show({
      type: 'info',
      text1: '아직 인터넷에 연결되지 않았어요',
      position: 'top',
      visibilityTime: 2500,
    });
  }, [refetch]);
  const authUser = useAuthStore(state => state.user);
  const updateNickname = useAuthStore(state => state.updateNickname);
  const updateProfileImage = useAuthStore(state => state.updateProfileImage);
  const nickname = data?.name;
  const profileImageUrl = data?.profileImageUrl;

  // 상단바 메뉴는 로그인할 때 저장한 닉네임을 쓴다. 여기서 바꾸거나 웹에서 바꾼 이름을 맞춰 둔다.
  useEffect(() => {
    if (nickname) void updateNickname(nickname);
  }, [nickname, updateNickname]);

  // 사진도 같은 이유로 맞춰 둔다. 지웠으면 빈 값이 온다.
  useEffect(() => {
    if (profileImageUrl !== undefined) void updateProfileImage(profileImageUrl);
  }, [profileImageUrl, updateProfileImage]);

  const [isThemeModalVisible, setThemeModalVisible] = useState(false);
  const [isPasswordModalVisible, setPasswordModalVisible] = useState(false);
  const [isProfileImageUpdating, setIsProfileImageUpdating] = useState(false);

  const patchProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      queryClient.setQueryData<UserProfile>(USER_PROFILE_QUERY_KEY, prev =>
        prev ? { ...prev, ...patch } : prev,
      );
      // 커뮤니티 게시글에서 본인 프로필 카드를 열 때 이름·사진이 변경 전 상태로
      // 5분간 캐시되어 보이지 않도록, 본인 publicProfile 캐시도 함께 무효화한다.
      if (authUser?.userId) {
        void queryClient.invalidateQueries({
          queryKey: ['publicProfile', authUser.userId],
        });
      }
    },
    [queryClient, authUser?.userId],
  );

  const refetchProfile = useCallback(
    () => queryClient.invalidateQueries({ queryKey: USER_PROFILE_QUERY_KEY }),
    [queryClient],
  );

  useFocusEffect(
    useCallback(() => {
      void queryClient.refetchQueries({
        queryKey: USER_PROFILE_QUERY_KEY,
        type: 'active',
        stale: true,
      });
    }, [queryClient]),
  );

  const handleUpdateNickname = async (newNickname: string) => {
    await axios.patch(resolveApiUrl('/api/user/nickname'), {
      nickname: newNickname,
    });
    patchProfile({ name: newNickname });
  };

  const handleUpdateBirthdate = async (newBirthdate: string) => {
    await axios.patch(resolveApiUrl('/api/user/birthdate'), {
      birthdate: newBirthdate,
    });
    patchProfile({ birthdate: newBirthdate });
  };

  const handleUpdateGender = async (newGender: string) => {
    let genderEnum = 'OTHER';
    if (newGender === '남성') genderEnum = 'MALE';
    else if (newGender === '여성') genderEnum = 'FEMALE';

    await axios.patch(resolveApiUrl('/api/user/gender'), {
      gender: genderEnum,
    });
    patchProfile({ gender: newGender });
  };

  const profilePublicLock = useSubmitLock();

  // 누르면 바로 바뀌어 보이고, 저장하지 못하면 원래대로 되돌린다.
  const handleToggleProfilePublic = () =>
    profilePublicLock.runExclusive(async () => {
      const next = !user.profilePublic;
      patchProfile({ profilePublic: next });
      try {
        await updateProfileVisibility(next);
        patchProfile({ profilePublic: next });
      } catch {
        patchProfile({ profilePublic: !next });
        Toast.show({
          type: 'error',
          text1: '프로필 공개를 바꾸지 못했어요',
          text2: '잠시 후 다시 시도해 주세요',
          position: 'top',
        });
      }
    });

  const handleUpdateTheme = async () => {
    await refetchProfile();
    showToastAfterClose({
      type: 'success',
      text1: '취향을 저장했어요',
      position: 'top',
      visibilityTime: 2500,
    });
    setThemeModalVisible(false);
  };

  const handleUpdatePassword = async (current: string, newPass: string) => {
    try {
      await changePassword(current, newPass, newPass);

      showToastAfterClose({
        type: 'success',
        text1: '비밀번호를 변경했어요',
        position: 'top',
        visibilityTime: 2500,
      });
      setPasswordModalVisible(false);
    } catch (e) {
      Toast.show({
        type: 'error',
        text1: '비밀번호를 변경하지 못했어요',
        text2: getDisplayErrorMessage(e, '잠시 후 다시 시도해 주세요'),
        position: 'top',
        visibilityTime: 2500,
      });
      throw e;
    }
  };

  const handleResign = () => {
    const finishResign = async () => {
      const { clearSession } = useAuthStore.getState();
      disconnect();
      await clearSession({ forgetLoginMethod: true });
    };

    const resignNow = async () => {
      try {
        const response = await axios.delete(
          resolveApiUrl('/api/user/account'),
        );

        if (response.status >= 200 && response.status < 300) {
          await useAuthStore.getState().revokeRefreshToken();
          await finishResign();

          showAlert({
            title: '탈퇴를 마쳤어요',

            buttons: [{ text: '확인' }],
          });
        }
      } catch (error) {
        console.error('Resign Error:', error);
        showAlert({
          title: '탈퇴하지 못했어요',
          message: '잠시 후 다시 시도해 주세요.',
          buttons: retryButtons(() => void resignNow()),
        });
      }
    };

    showAlert({
      title: '정말 탈퇴할까요?',
      message: user.socialLogin
        ? '작성한 데이터는 삭제돼요.\n같은 소셜 계정으로 로그인하면 계정은 복구돼요.'
        : '모든 데이터가 삭제되고 복구할 수 없어요.',
      buttons: [
        { text: '취소', style: 'cancel' },
        {
          text: '탈퇴하기',
          style: 'destructive',
          onPress: () => void resignNow(),
        },
      ],
    });
  };

  const logout = useAuthStore(state => state.logout);

  const handleLogout = () => {
    showAlert({
      title: '로그아웃할까요?',

      buttons: [
        { text: '취소', style: 'cancel' },
        {
          text: '로그아웃',
          onPress: async () => {
            disconnect();
            await logout();
          },
        },
      ],
    });
  };

  const handleRenamePlan = useCallback(
    async (planId: string, newName: string) => {
      const trimmed = newName.trim();
      if (!trimmed) return;

      try {
        await axios.patch(resolveApiUrl(`/api/plan/${planId}/name`), {
          planName: trimmed,
        });
        queryClient.setQueryData<UserProfile>(USER_PROFILE_QUERY_KEY, prev =>
          prev
            ? {
                ...prev,
                myPlans: prev.myPlans.map(p =>
                  p.planId === planId ? { ...p, planName: trimmed } : p,
                ),
              }
            : prev,
        );
        showToastAfterClose({
          type: 'success',
          text1: '제목을 저장했어요',
          position: 'top',
          visibilityTime: 2500,
        });
      } catch (e) {
        // 실패해도 제목 창은 닫힌다.
        showToastAfterClose({
          type: 'error',
          text1: '제목을 저장하지 못했어요',
          text2: '잠시 후 다시 시도해 주세요',
          position: 'top',
          visibilityTime: 2500,
        });

        throw e;
      }
    },
    [queryClient],
  );

  const handleChangeProfileImage = useCallback(async () => {
    let result: ImagePickerResponse;
    try {
      result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
        includeExtra: false,
      });
    } catch {
      Toast.show({
        type: 'error',
        text1: '사진을 고르지 못했어요',
        text2: '잠시 후 다시 시도해 주세요',
        position: 'top',
      });
      return;
    }

    if (result.didCancel) return;

    if (result.errorCode) {
      Toast.show({
        type: 'error',
        text1: '사진을 고르지 못했어요',
        text2: result.errorMessage || '잠시 후 다시 시도해 주세요',
        position: 'top',
      });
      return;
    }

    const selected = buildProfileImageUploadFile(result.assets?.[0]);
    if ('error' in selected) {
      Toast.show({
        type: 'error',
        text1: '이 사진은 등록할 수 없어요',
        text2: selected.error,
        position: 'top',
      });
      return;
    }

    setIsProfileImageUpdating(true);
    try {
      const uploadedUrl = await uploadProfileImage(selected.file);
      await FastImage.clearMemoryCache();
      patchProfile({ profileImageUrl: uploadedUrl });
      Toast.show({
        type: 'success',
        text1: '프로필 사진을 변경했어요',
        position: 'top',
      });
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? error.response?.data?.message
        : undefined;
      Toast.show({
        type: 'error',
        text1: '프로필 사진을 변경하지 못했어요',
        text2: message || '잠시 후 다시 시도해 주세요',
        position: 'top',
      });
    } finally {
      setIsProfileImageUpdating(false);
    }
  }, [patchProfile]);

  const handleDeleteProfileImage = useCallback(async () => {
    setIsProfileImageUpdating(true);
    try {
      await deleteProfileImage();
      await FastImage.clearMemoryCache();
      patchProfile({ profileImageUrl: '' });
      Toast.show({
        type: 'success',
        text1: '프로필 사진을 삭제했어요',
        position: 'top',
      });
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? error.response?.data?.message
        : undefined;
      Toast.show({
        type: 'error',
        text1: '프로필 사진을 삭제하지 못했어요',
        text2: message || '잠시 후 다시 시도해 주세요',
        position: 'top',
      });
    } finally {
      setIsProfileImageUpdating(false);
    }
  }, [patchProfile]);

  return (
    <ProfileScreenView
      loading={isLoading}
      loadError={isError}
      onRetryLoad={refetch}
      offline={offline}
      onRetryOffline={handleRetryOffline}
      user={user}
      onRenamePlan={handleRenamePlan}
      onChangeProfileImage={handleChangeProfileImage}
      onDeleteProfileImage={handleDeleteProfileImage}
      isProfileImageUpdating={isProfileImageUpdating}
      isThemeModalVisible={isThemeModalVisible}
      setThemeModalVisible={setThemeModalVisible}
      isPasswordModalVisible={isPasswordModalVisible}
      setPasswordModalVisible={setPasswordModalVisible}
      handleUpdateNickname={handleUpdateNickname}
      handleUpdateBirthdate={handleUpdateBirthdate}
      handleUpdateGender={handleUpdateGender}
      onToggleProfilePublic={handleToggleProfilePublic}
      isProfilePublicUpdating={profilePublicLock.isSubmitting}
      handleUpdateTheme={handleUpdateTheme}
      handleUpdatePassword={handleUpdatePassword}
      handleResign={handleResign}
      handleLogout={handleLogout}
      scrollToItinerary={route?.params?.scrollToItinerary}
    />
  );
}
