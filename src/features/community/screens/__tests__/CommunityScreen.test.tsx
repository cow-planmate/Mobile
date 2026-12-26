import React from 'react';
import renderer, { act } from 'react-test-renderer';
import CommunityScreen from '../CommunityScreen';
import CommunityScreenView from '../CommunityScreen.view';

const mockFetchNextPage = jest.fn();
let mockPosts: any;
jest.mock('../../hooks/queries', () => ({
  usePosts: () => mockPosts,
  useHotPosts: () => ({ data: [], refetch: jest.fn() }),
  postsQueryKey: () => ['posts'],
}));
let mockBlur: () => void;
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: jest.fn() }),
  useRoute: () => ({ params: { category: 'qna' } }),
  useFocusEffect: (effect: () => () => void) =>
    require('react').useEffect(() => {
      mockBlur = effect();
    }, [effect]),
}));
jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ resetQueries: jest.fn() }),
}));
jest.mock('../../../notification', () => ({ useNotificationCount: () => 0 }));
jest.mock('../../../../store/useAuthStore', () => ({
  useAuthStore: (selector: any) => selector({ user: null }),
}));
jest.mock('../../../../hooks/useRequireLogin', () => ({
  useRequireLogin: () => jest.fn(),
}));
jest.mock('../CommunityScreen.view', () => {
  const CommunityScreenView = () => null;
  return { __esModule: true, default: CommunityScreenView };
});

let tree: renderer.ReactTestRenderer;
const filterWaiting = () =>
  act(() => {
    tree.root
      .findByType(CommunityScreenView as any)
      .props.onApplyFilters('latest', 'waiting');
  });
const render = () =>
  act(() => {
    tree = renderer.create(<CommunityScreen />);
  });

beforeEach(() => {
  jest.useFakeTimers();
  mockFetchNextPage.mockClear();
  mockPosts = {
    data: { pages: [{ items: [] }] },
    hasNextPage: true,
    isFetchingNextPage: false,
    isFetchNextPageError: false,
    fetchNextPage: mockFetchNextPage,
    refetch: jest.fn(),
  };
});
afterEach(() => {
  act(() => tree.unmount());
  jest.useRealTimers();
});

describe('답변 상태로 거른 목록 이어 받기', () => {
  it('한 화면을 못 채우면 다음 쪽을 받는다', () => {
    render();
    expect(mockFetchNextPage).not.toHaveBeenCalled();
    filterWaiting();
    expect(mockFetchNextPage).toHaveBeenCalledTimes(1);
  });

  it('다음 쪽을 못 받았으면 되풀이하지 않는다', () => {
    mockPosts.isFetchNextPageError = true;
    render();
    filterWaiting();
    expect(mockFetchNextPage).not.toHaveBeenCalled();
  });

  it('화면을 떠나 목록을 비운 동안에는 받지 않는다', () => {
    const items = Array.from({ length: 20 }, (_, id) => ({ id }));
    mockPosts.data = { pages: [{ items }] };
    render();
    filterWaiting();
    act(() => {
      mockBlur();
      jest.advanceTimersByTime(5000);
    });
    expect(
      tree.root.findByType(CommunityScreenView as any).props.posts,
    ).toEqual([]);
    expect(mockFetchNextPage).not.toHaveBeenCalled();
  });
});
