import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuthStore } from '../useAuthStore';

jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(() => Promise.resolve()),
}));

jest.mock('../../api/axiosConfig', () => ({
  observeAccessToken: jest.fn(),
}));

const user = { userId: 'u1', nickname: '예전이름', email: 'a@b.c' };

describe('updateNickname', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({ user });
  });

  it('화면에 보이는 이름과 기기에 저장한 이름을 함께 바꾼다', async () => {
    await useAuthStore.getState().updateNickname('새이름');

    const next = { ...user, nickname: '새이름' };
    expect(useAuthStore.getState().user).toEqual(next);
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      'user',
      JSON.stringify(next),
    );
  });

  it('이름이 같거나 로그아웃했으면 저장하지 않는다', async () => {
    await useAuthStore.getState().updateNickname('예전이름');
    useAuthStore.setState({ user: null });
    await useAuthStore.getState().updateNickname('새이름');

    expect(useAuthStore.getState().user).toBeNull();
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
  });
});

describe('updateProfileImage', () => {
  it('사진을 바꾸거나 지우면 화면과 기기에 저장한 값을 함께 바꾼다', async () => {
    useAuthStore.setState({ user });
    for (const profileImageUrl of ['https://img.test/a.jpg', '']) {
      await useAuthStore.getState().updateProfileImage(profileImageUrl);
      const next = { ...user, profileImageUrl };
      expect(useAuthStore.getState().user).toEqual(next);
      expect(AsyncStorage.setItem).toHaveBeenLastCalledWith(
        'user',
        JSON.stringify(next),
      );
    }
  });
});
