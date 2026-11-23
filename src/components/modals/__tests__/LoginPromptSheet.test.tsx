import React from 'react';
import renderer, { act } from 'react-test-renderer';
import LoginPromptSheet from '../LoginPromptSheet';
import { useLoginPromptStore } from '../../../store/useLoginPromptStore';

const mockNavigate = jest.fn();

jest.mock('../../../navigation/navigationRef', () => ({
  navigationRef: { navigate: (...args: unknown[]) => mockNavigate(...args) },
}));

jest.mock('../SheetModal', () => ({
  __esModule: true,
  default: ({ visible, children, footer, onClose }: any) =>
    visible ? (
      <>
        {children}
        {footer}
        {onClose && null}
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

  it('로그인하기는 행동을 대기시키고 로그인 화면으로 보낸다', () => {
    const action = jest.fn();
    act(() => useLoginPromptStore.getState().open('react', action));
    const tree = render();

    act(() =>
      tree.root.findByProps({ accessibilityLabel: '로그인하기' }).props.onPress(),
    );

    expect(mockNavigate).toHaveBeenCalledWith('Login');
    expect(useLoginPromptStore.getState().reason).toBeNull();
    expect(useLoginPromptStore.getState().takePendingAction()).toBe(action);
  });

  it('다음에 할게요는 행동을 버린다', () => {
    act(() => useLoginPromptStore.getState().open('react', jest.fn()));
    const tree = render();

    act(() =>
      tree.root
        .findByProps({ accessibilityLabel: '다음에 할게요' })
        .props.onPress(),
    );

    expect(mockNavigate).not.toHaveBeenCalled();
    expect(useLoginPromptStore.getState().reason).toBeNull();
    expect(useLoginPromptStore.getState().takePendingAction()).toBeNull();
  });
});
