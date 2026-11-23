import { create } from 'zustand';

interface ProfileLoginSheetState {
  visible: boolean;
  open: () => void;
  close: () => void;
}

/**
 * 비회원이 상단의 '로그인'을 눌렀을 때 여는 프로필 로그인 시트의 열림 상태.
 * 시트는 앱 전체에 하나만 두고, 각 탭의 상단 바는 이 상태만 바꾼다.
 */
export const useProfileLoginSheetStore = create<ProfileLoginSheetState>(set => ({
  visible: false,
  open: () => set({ visible: true }),
  close: () => set({ visible: false }),
}));
