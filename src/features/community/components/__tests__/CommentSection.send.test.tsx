import React from 'react';
import { StyleSheet, TextInput } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import CommentSection from '../CommentSection';

const mockMutation = () => ({ isPending: false, mutateAsync: jest.fn() });

jest.mock('../../hooks/queries', () => ({
  useComments: () => ({ data: { pages: [] }, isLoading: false }),
  useCreateComment: () => mockMutation(),
  useUpdateComment: () => mockMutation(),
  useDeleteComment: () => mockMutation(),
}));
jest.mock('../../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: jest.fn() }),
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
