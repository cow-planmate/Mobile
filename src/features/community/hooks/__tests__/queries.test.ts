import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  environmentManager,
  focusManager,
  InfiniteQueryObserver,
  QueryClient,
} from '@tanstack/query-core';
import { fetchFeedPosts, fetchPosts } from '../../services/communityApi';
import {
  useCreateComment,
  useCreatePost,
  useDeletePost,
  useFeedPosts,
  usePosts,
  useUpdateComment,
  useUpdatePost,
} from '../queries';

jest.mock('@tanstack/react-query', () => ({
  useInfiniteQuery: jest.fn(),
  useMutation: jest.fn(),
  useQuery: jest.fn(),
  useQueryClient: jest.fn(),
}));

jest.mock('../../services/communityApi', () => ({
  fetchPosts: jest.fn(),
  fetchFeedPosts: jest.fn(),
}));

const invalidateQueries = jest.fn(() => Promise.resolve());
const removeQueries = jest.fn();
const queryClient = { invalidateQueries, removeQueries };
const mockUseMutation = useMutation as jest.Mock;
const mockUseQueryClient = useQueryClient as jest.Mock;

const mutationOptions = () => mockUseMutation.mock.calls.at(-1)[0];

describe('community mutation cache invalidation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseQueryClient.mockReturnValue(queryClient);
  });

  it('게시글 생성 후 목록, 내 활동, 지역 집계를 갱신한다', () => {
    useCreatePost();
    mutationOptions().onSuccess();

    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['community', 'posts'],
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['community', 'me'],
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['community', 'feed-regions'],
    });
  });

  it('게시글 수정 후 상세, 내 활동, 지역 집계를 갱신한다', () => {
    useUpdatePost(7);
    mutationOptions().onSuccess();

    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['community', 'post', '7'],
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['community', 'me'],
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['community', 'feed-regions'],
    });
  });

  it('여행기 수정 시 같은 번호의 커뮤니티 글 대신 여행기 상세를 갱신한다', () => {
    useUpdatePost(7, true);
    mutationOptions().onSuccess();

    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['feed', 'post', '7'],
    });
    expect(invalidateQueries).not.toHaveBeenCalledWith({
      queryKey: ['community', 'post', '7'],
    });
  });

  it('게시글 삭제 후 활성 상세를 재조회하지 않고 다음 진입만 새로 조회하게 한다', () => {
    useDeletePost();
    mutationOptions().onSuccess(undefined, 7);

    expect(removeQueries).not.toHaveBeenCalled();
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['community', 'post', '7'],
      refetchType: 'none',
    });
  });

  it.each([useCreateComment, useUpdateComment])(
    '댓글 변경 후 내 활동 캐시를 갱신한다',
    useCommentMutation => {
      useCommentMutation(7);
      mutationOptions().onSuccess();

      expect(invalidateQueries).toHaveBeenCalledWith({
        queryKey: ['community', 'me'],
      });
    },
  );
});

it('검색어·정렬을 바꿀 때만 이전 목록을 두고 게시판을 바꾸면 두지 않는다', () => {
  usePosts('qna');
  const { placeholderData } = (useInfiniteQuery as jest.Mock).mock.calls.at(-1)[0];
  const previous = { pages: [], pageParams: [] };
  const from = (category: string) => ({
    queryKey: ['community', 'posts', category, 'latest', ''],
  });
  expect(placeholderData(previous, from('qna'))).toBe(previous);
  expect(placeholderData(previous, from('free'))).toBeUndefined();
  expect(placeholderData(undefined, undefined)).toBeUndefined();
});

// 여행기·커뮤니티 목록은 주기적으로 받지 않는다. 화면이 돌아올 때 직접 새로 받는다.
describe.each([
  ['커뮤니티', () => usePosts('free'), fetchPosts],
  ['여행기', () => useFeedPosts({}), fetchFeedPosts],
] as const)('%s 목록 갱신', (_label, renderList, fetchList) => {
  let client: QueryClient;
  let unsubscribe: (() => void) | undefined;
  let wasServer: boolean;
  const api = fetchList as jest.Mock;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    wasServer = environmentManager.isServer();
    environmentManager.setIsServer(() => false);
    focusManager.setFocused(true);
    client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 300_000 } },
    });
    client.mount();
    api.mockResolvedValue({ items: [{ id: 1 }], page: 0, totalPages: 1 });
  });

  afterEach(() => {
    unsubscribe?.();
    client.unmount();
    client.clear();
    focusManager.setFocused(undefined);
    environmentManager.setIsServer(() => wasServer);
    jest.useRealTimers();
  });

  it('시간이 지나도 앱에 돌아와도 스스로 다시 받지 않는다', async () => {
    renderList();
    const options = (useInfiniteQuery as jest.Mock).mock.calls.at(-1)[0];
    expect(options.refetchInterval).toBe(false);
    expect(options.refetchOnWindowFocus).toBe(false);

    const observer = new InfiniteQueryObserver(client, options);
    unsubscribe = observer.subscribe(() => undefined);
    await jest.advanceTimersByTimeAsync(0);
    expect(api).toHaveBeenCalledTimes(1);

    await jest.advanceTimersByTimeAsync(120_000);
    focusManager.setFocused(false);
    focusManager.setFocused(true);
    await jest.advanceTimersByTimeAsync(0);
    expect(api).toHaveBeenCalledTimes(1);
  });
});
