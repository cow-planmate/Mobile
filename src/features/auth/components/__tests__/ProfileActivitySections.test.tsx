import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Text, TouchableOpacity } from 'react-native';
import { ProfileActivityList } from '../ProfileActivitySections';

const mockNavigate = jest.fn();
const mockLiked = jest.fn();
const mockComments = jest.fn();

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
}));
jest.mock('../../../community/hooks/queries', () => ({
  useMyPosts: jest.fn(),
  useLikedPosts: (category?: string) => mockLiked(category),
  useMyComments: (_size: number, feed?: boolean) => mockComments(!!feed),
}));

const ok = (items: unknown[], totalElements = items.length) => ({
  data: { items, totalElements },
  isLoading: false,
  isError: false,
  refetch: jest.fn(),
});
const post = (id: number, title: string, actedAt: string) => ({
  id,
  title,
  category: 'free',
  createdAt: '1일 전',
  createdAtIso: '2026-01-01T00:00:00',
  actedAt,
  likes: 1,
  comments: 0,
});

const render = (tab: 'likes' | 'comments') => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(<ProfileActivityList tab={tab} />);
  });
  return tree;
};
const texts = (tree: renderer.ReactTestRenderer) =>
  tree.root.findAllByType(Text).map(node => node.props.children);
const rows = (tree: renderer.ReactTestRenderer) =>
  tree.root
    .findAllByType(TouchableOpacity)
    .filter(node => / 상세 보기$/.test(node.props.accessibilityLabel));

describe('ProfileActivityList', () => {
  beforeEach(() => jest.clearAllMocks());

  it('추천한 여행기와 게시글을 추천한 순서로 합치고 각자의 상세로 연다', () => {
    mockLiked.mockImplementation(category =>
      category === 'feed'
        ? ok([post(1, '제주 여행기', '2026-12-10T10:00:00')])
        : ok([
            post(1, '렌터카 후기', '2026-12-12T10:00:00'),
            post(2, '배 예약', '2026-12-01T10:00:00'),
          ]),
    );
    const tree = render('likes');

    expect(rows(tree).map(node => node.props.accessibilityLabel)).toEqual([
      '렌터카 후기 상세 보기',
      '제주 여행기 상세 보기',
      '배 예약 상세 보기',
    ]);
    expect(texts(tree)).toContain('여행기');
    act(() => rows(tree)[1].props.onPress());
    expect(mockNavigate).toHaveBeenCalledWith(
      'MainTabs',
      expect.objectContaining({ screen: 'FeedTab' }),
    );
    act(() => tree.unmount());
  });

  it('한쪽이라도 못 받으면 빠진 채 보이지 않고 양쪽을 다시 받게 한다', () => {
    const feed = { ...ok([]), data: undefined, isError: true };
    const community = ok([]);
    mockComments.mockImplementation(isFeed => (isFeed ? feed : community));
    const tree = render('comments');

    expect(texts(tree)).toContain('댓글을 불러오지 못했어요');
    act(() =>
      tree.root
        .findAllByType(TouchableOpacity)
        .find(node => node.props.accessibilityLabel === '다시 시도')!
        .props.onPress(),
    );
    expect(feed.refetch).toHaveBeenCalledTimes(1);
    expect(community.refetch).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });
});
