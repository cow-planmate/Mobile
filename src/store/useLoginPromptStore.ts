import { create } from 'zustand';

export type LoginPromptReason =
  | 'react'
  | 'comment'
  | 'writePost'
  | 'writeFeed'
  | 'report'
  | 'fork'
  | 'profile'
  | 'savePlan'
  | 'share'
  | 'checklist'
  | 'chatbot'
  | 'route';

export const LOGIN_PROMPT_MESSAGES: Record<LoginPromptReason, string> = {
  react: '로그인하면 좋아요를 누를 수 있어요',
  comment: '로그인하면 댓글을 쓸 수 있어요',
  writePost: '로그인하면 글을 쓸 수 있어요',
  writeFeed: '로그인하면 여행기를 쓸 수 있어요',
  report: '로그인하면 신고할 수 있어요',
  fork: '로그인하면 이 일정을 내 일정으로 가져올 수 있어요',
  profile: '로그인하면 다른 여행자의 프로필을 볼 수 있어요',
  savePlan: '로그인하면 일정을 저장할 수 있어요',
  share: '로그인하면 일정을 공유할 수 있어요',
  checklist: '로그인하면 체크리스트를 쓸 수 있어요',
  chatbot: '로그인하면 AI 챗봇을 쓸 수 있어요',
  route: '로그인하면 이동 경로를 볼 수 있어요',
};

/**
 * 로그인 뒤에 이어서 하지 않는 행동. 좋아요는 누를 때마다 켜졌다 꺼지는 토글이라,
 * 예전에 눌러 둔 글이면 이어서 실행한 결과가 사용자가 누른 것과 반대가 된다.
 */
const NOT_RESUMED_REASONS: readonly LoginPromptReason[] = [
  'react',
  'comment',
  // 저장되지 않은 일정에는 공유·체크리스트·챗봇·경로를 쓸 수 없다. 로그인하면 일정이
  // 서버에 저장되므로, 그 뒤에 사용자가 다시 눌러 쓰게 한다.
  'share',
  'checklist',
  'chatbot',
  'route',
];

type Action = () => void;

interface LoginPromptState {
  /** 시트가 떠 있는 동안만 값이 있다. */
  reason: LoginPromptReason | null;
  /** 시트가 떠 있는 동안 보관한, 로그인 뒤에 이어서 할 행동. */
  stashedAction: Action | null;
  /** 로그인 화면으로 넘어간 뒤 로그인이 끝나면 실행할 행동. */
  pendingAction: Action | null;
  open: (reason: LoginPromptReason, action?: Action) => void;
  confirm: () => void;
  dismiss: () => void;
  takePendingAction: () => Action | null;
}

export const useLoginPromptStore = create<LoginPromptState>((set, get) => ({
  reason: null,
  stashedAction: null,
  pendingAction: null,

  // 새로 열면 이전에 대기 중이던 행동은 버린다. 로그인을 포기하고 나온 뒤
  // 다른 경로로 로그인했을 때 예전 행동이 뒤늦게 실행되면 안 된다.
  open: (reason, action) =>
    set({
      reason,
      stashedAction: NOT_RESUMED_REASONS.includes(reason) ? null : action ?? null,
      pendingAction: null,
    }),

  confirm: () =>
    set(state => ({
      reason: null,
      stashedAction: null,
      pendingAction: state.stashedAction,
    })),

  dismiss: () => set({ reason: null, stashedAction: null, pendingAction: null }),

  takePendingAction: () => {
    const action = get().pendingAction;
    if (action) set({ pendingAction: null });
    return action;
  },
}));
