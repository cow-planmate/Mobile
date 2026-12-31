import React from 'react';
import renderer, { act } from 'react-test-renderer';
import CommentSection from '../CommentSection';

const mockUseComments = jest.fn();
const mockMutation = () => ({ isPending: false, mutateAsync: jest.fn() });

jest.mock('../../hooks/queries', () => ({
  useComments: () => mockUseComments(),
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

describe('CommentSection 불러오기 실패', () => {
  it('첫 댓글을 권하지 않고 실패를 알리며 다시 불러온다', () => {
    const refetch = jest.fn();
    mockUseComments.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch,
    });
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<CommentSection postId={1} commentCount={3} />);
    });

    const body = JSON.stringify(tree.toJSON());
    expect(body).toContain('댓글을 불러오지 못했어요');
    expect(body).not.toContain('첫 댓글을 남겨 보세요!');
    act(() =>
      tree.root
        .findByProps({ accessibilityLabel: '다시 시도' })
        .props.onPress(),
    );
    expect(refetch).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });
});
