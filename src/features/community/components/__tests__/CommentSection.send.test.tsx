import React from 'react';
import { Keyboard, StyleSheet, TextInput } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import CommentSection from '../CommentSection';

const mockMutation = () => ({ isPending: false, mutateAsync: jest.fn() });
const mockCreate = jest.fn();
const mockShowAlert = jest.fn();

jest.mock('../../hooks/queries', () => ({
  useComments: () => ({ data: { pages: [] }, isLoading: false }),
  useCreateComment: () => ({ isPending: false, mutateAsync: mockCreate }),
  useUpdateComment: () => mockMutation(),
  useDeleteComment: () => mockMutation(),
}));
jest.mock('../../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert }),
}));
jest.mock('../../../../store/useAuthStore', () => ({
  useAuthStore: (selector: any) => selector({ user: { userId: 'me' } }),
}));
jest.mock('../../../../hooks/useRequireLogin', () => ({
  useRequireLogin: () => jest.fn(),
}));
jest.mock('../UserAvatar', () => () => null);
jest.mock('../PublicProfileModal', () => () => null);
jest.mock('../../../social/components/SendMessageButton', () => () => null);

it('댓글이 비어 있으면 보내기 버튼이 회색이고 눌리지 않는다', () => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(<CommentSection postId={1} commentCount={0} />);
  });
  const send = () =>
    tree.root.findByProps({ accessibilityLabel: '댓글 등록' }).props;
  const type = (value: string) =>
    act(() => tree.root.findByType(TextInput).props.onChangeText(value));

  expect(send().disabled).toBe(true);
  expect(StyleSheet.flatten(send().style).backgroundColor).toBe('#E5E7EB');

  type('   ');
  expect(send().disabled).toBe(true);

  type('좋아요');
  expect(send().disabled).toBe(false);
  expect(StyleSheet.flatten(send().style).backgroundColor).toBe('#1344FF');
  act(() => tree.unmount());
});

it('댓글을 등록하면 키보드를 닫고, 실패하면 쓰던 글과 함께 그대로 둔다', async () => {
  const dismiss = jest.spyOn(Keyboard, 'dismiss').mockImplementation();
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(<CommentSection postId={1} commentCount={0} />);
  });
  const input = () => tree.root.findByType(TextInput).props;
  const send = () =>
    act(async () =>
      tree.root.findByProps({ accessibilityLabel: '댓글 등록' }).props.onPress(),
    );
  act(() => input().onChangeText('좋아요'));

  mockCreate.mockRejectedValueOnce(new Error('Network Error'));
  await send();
  expect(dismiss).not.toHaveBeenCalled();
  expect(input().value).toBe('좋아요');

  // 실패 창의 '다시 시도'로 보내도 입력칸이 비워진다.
  mockCreate.mockResolvedValueOnce(undefined);
  const retry = mockShowAlert.mock.calls[0][0].buttons[1];
  expect(retry.text).toBe('다시 시도');
  await act(async () => retry.onPress());
  expect(mockCreate).toHaveBeenLastCalledWith({ content: '좋아요' });
  expect(dismiss).toHaveBeenCalledTimes(1);
  expect(input().value).toBe('');
  act(() => tree.unmount());
  dismiss.mockRestore();
});
