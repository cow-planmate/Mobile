import {
  LOGIN_PROMPT_MESSAGES,
  useLoginPromptStore,
} from '../useLoginPromptStore';

describe('useLoginPromptStore', () => {
  beforeEach(() => useLoginPromptStore.getState().dismiss());

  it('open은 시트를 띄우고 행동을 보관만 한다', () => {
    const action = jest.fn();
    useLoginPromptStore.getState().open('react', action);
    expect(useLoginPromptStore.getState().reason).toBe('react');
    expect(useLoginPromptStore.getState().takePendingAction()).toBeNull();
  });

  it('confirm하면 시트를 닫고 보관한 행동을 대기시킨다', () => {
    const action = jest.fn();
    useLoginPromptStore.getState().open('react', action);
    useLoginPromptStore.getState().confirm();
    expect(useLoginPromptStore.getState().reason).toBeNull();
    expect(useLoginPromptStore.getState().takePendingAction()).toBe(action);
    expect(useLoginPromptStore.getState().takePendingAction()).toBeNull();
  });

  it('dismiss하면 보관·대기 중인 행동을 모두 버린다', () => {
    useLoginPromptStore.getState().open('comment', jest.fn());
    useLoginPromptStore.getState().confirm();
    useLoginPromptStore.getState().dismiss();
    expect(useLoginPromptStore.getState().takePendingAction()).toBeNull();
  });

  it('새로 열면 이전에 대기 중이던 행동을 버린다', () => {
    const stale = jest.fn();
    useLoginPromptStore.getState().open('react', stale);
    useLoginPromptStore.getState().confirm();
    useLoginPromptStore.getState().open('comment');
    expect(useLoginPromptStore.getState().takePendingAction()).toBeNull();
  });

  it('모든 이유에 문구가 있다', () => {
    expect(LOGIN_PROMPT_MESSAGES.savePlan).toBe(
      '로그인하면 일정을 저장할 수 있어요',
    );
    expect(
      Object.values(LOGIN_PROMPT_MESSAGES).every(m => m.length > 0),
    ).toBe(true);
  });
});
