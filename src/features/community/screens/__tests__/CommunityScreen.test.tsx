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
let mockFocus: () => void;
const mockInvalidateQueries = jest.fn();
const mockQueryClient = {
  invalidateQueries: mockInvalidateQueries,
};
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: jest.fn() }),
  useRoute: () => ({ params: { category: 'qna' } }),
  useFocusEffect: (effect: () => () => void) =>
    require('react').useEffect(() => {
      mockFocus = effect;
      effect();
    }, [effect]),
}));
jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => mockQueryClient,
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
  mockInvalidateQueries.mockClear();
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

it('다른 화면에 다녀와도 보던 목록을 비우지 않고 뒤에서 새로 받는다', () => {
  mockPosts.data = { pages: [{ items: [{ id: 1 }] }] };
  render();
  const view = () => tree.root.findByType(CommunityScreenView as any).props;
  expect(mockInvalidateQueries).not.toHaveBeenCalled();
  act(() => {
    mockFocus();
    jest.advanceTimersByTime(5000);
  });
  expect(mockInvalidateQueries).toHaveBeenCalledTimes(1);
  expect(view().posts).toEqual([{ id: 1 }]);
  expect(view().isLoading).toBeFalsy();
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
});
