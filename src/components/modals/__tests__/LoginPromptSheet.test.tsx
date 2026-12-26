import React from 'react';
import renderer, { act } from 'react-test-renderer';
import LoginPromptSheet from '../LoginPromptSheet';
import { useLoginPromptStore } from '../../../store/useLoginPromptStore';

const mockReact = React;
const mockNavigate = jest.fn();

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
}));

let mockGoogleOptions: any;
const mockStartGoogle = jest.fn();
jest.mock('../../../features/auth/hooks/useGoogleLogin', () => ({
  useGoogleLogin: (options: unknown) => {
    mockGoogleOptions = options;
    return { snsAuthUrl: null, startGoogleLogin: mockStartGoogle };
  },
}));

jest.mock('../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: jest.fn() }),
}));

jest.mock('../../../features/auth/components/SnsLoginModal', () => () => null);

jest.mock('../../../features/auth', () => ({
  ProfileLoginSheet: jest.requireActual(
    '../../../features/auth/components/ProfileLoginSheet',
  ).default,
}));

jest.mock('../SheetModal', () => ({
  __esModule: true,
  default: ({ visible, title, children, footer, onClose }: any) =>
    visible ? (
      <>
        {title}
        {children}
        {footer}
        {mockReact.createElement('mock-close', { onPress: onClose })}
      </>
    ) : null,
}));

const render = () => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(<LoginPromptSheet />);
  });
  return tree;
};

describe('LoginPromptSheet', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    useLoginPromptStore.getState().dismiss();
  });

  it('이유에 맞는 문구를 보여 준다', () => {
    act(() => useLoginPromptStore.getState().open('savePlan', jest.fn()));
    const tree = render();
    expect(JSON.stringify(tree.toJSON())).toContain(
      '로그인하면 일정을 저장할 수 있어요',
    );
  });

  it('이유가 없으면 아무것도 보이지 않는다', () => {
    const tree = render();
    expect(tree.toJSON()).toBeNull();
  });

  it('이메일로 로그인은 행동을 대기시키고 로그인 화면으로 보낸다', () => {
    const action = jest.fn();
    act(() => useLoginPromptStore.getState().open('fork', action));
    const tree = render();

    act(() =>
      tree.root
        .findAllByProps({ accessibilityLabel: '이메일로 로그인' })[0]
        .props.onPress(),
    );

    expect(mockNavigate).toHaveBeenCalledWith('Login');
    expect(useLoginPromptStore.getState().reason).toBeNull();
    expect(useLoginPromptStore.getState().takePendingAction()).toBe(action);
  });

  it('Google로 계속하면 행동을 대기시키고, 취소하면 버린다', () => {
    const action = jest.fn();
    act(() => useLoginPromptStore.getState().open('fork', action));
    const tree = render();

    act(() =>
      tree.root
        .findAllByProps({ accessibilityLabel: 'Google로 계속하기' })[0]
        .props.onPress(),
    );
    expect(mockStartGoogle).toHaveBeenCalledTimes(1);
    expect(useLoginPromptStore.getState().pendingAction).toBe(action);

    act(() => mockGoogleOptions.onCancel());
    expect(useLoginPromptStore.getState().takePendingAction()).toBeNull();
  });

  it('닫으면 행동을 버린다', () => {
    act(() => useLoginPromptStore.getState().open('react', jest.fn()));
    const tree = render();

    act(() => tree.root.findByType('mock-close' as any).props.onPress());

    expect(mockNavigate).not.toHaveBeenCalled();
    expect(useLoginPromptStore.getState().reason).toBeNull();
    expect(useLoginPromptStore.getState().takePendingAction()).toBeNull();
  });
});
