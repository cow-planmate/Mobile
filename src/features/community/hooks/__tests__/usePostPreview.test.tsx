import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { usePost } from '../queries';

jest.mock('../../services/communityApi', () => ({
  fetchPost: () => new Promise(() => undefined),
}));

const listed = (category: string) => ({
  pages: [{ items: [{ id: 7, category, title: `${category} 글` }] }],
  pageParams: [0],
});

const read = (feed: boolean, preview: boolean) => {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: 0 } } });
  client.setQueryData(['community', 'posts', 'free', 'latest', ''], listed('free'));
  client.setQueryData(['community', 'posts', 'feed', {}, 12], listed('feed'));
  let result!: ReturnType<typeof usePost>;
  const Probe = () => {
    result = usePost('7', feed, preview);
    return null;
  };
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <QueryClientProvider client={client}>
        <Probe />
      </QueryClientProvider>,
    );
  });
  const seen = { title: result.data?.title, waiting: result.isPlaceholderData };
  act(() => tree.unmount());
  client.clear();
  return seen;
};

it('본문이 오기 전에 목록에 있던 제목을 먼저 준다. 번호가 같아도 여행기와 게시글을 섞지 않는다', () => {
  expect(read(true, true)).toEqual({ title: 'feed 글', waiting: true });
  expect(read(false, true)).toEqual({ title: 'free 글', waiting: true });
});

it('수정 화면처럼 켜지 않은 곳에는 본문이 빈 글을 주지 않는다', () => {
  expect(read(true, false)).toEqual({ title: undefined, waiting: false });
});
