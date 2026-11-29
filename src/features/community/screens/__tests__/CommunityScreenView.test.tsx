import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import CommunityScreenView, {
  CommunityScreenViewProps,
} from '../CommunityScreen.view';
import { styles } from '../CommunityScreen.styles';
import { normalize } from '../../../../utils/normalize';
import { BOARDS } from '../../constants/board';
import { CommunityPostSummary } from '../../types';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn() }),
  useRoute: () => ({ params: {} }),
}));

const post = (
  id: number,
  overrides: Partial<CommunityPostSummary> = {},
): CommunityPostSummary => ({
  id,
  userId: `u${id}`,
  category: 'free',
  title: `글 ${id}`,
  author: '한서준',
  level: 1,
  likes: 4,
  dislikes: 0,
  comments: 2,
  views: 100,
  createdAt: '3시간 전',
  createdAtIso: '2026-09-07T09:00:00Z',
  ...overrides,
});

const baseProps = (
  overrides: Partial<CommunityScreenViewProps> = {},
): CommunityScreenViewProps => ({
  posts: [post(1), post(2)],
  hotPosts: [],
  boards: BOARDS,
  selectedCategory: 'free',
  onSelectCategory: jest.fn(),
  selectedSort: 'latest',
  onSelectSort: jest.fn(),
  searchQuery: '',
  onSearchChange: jest.fn(),
  onWritePost: jest.fn(),
  onPostPress: jest.fn(),
  isLoading: false,
  isRefreshing: false,
  isFetchingNextPage: false,
  isError: false,
  onRefresh: jest.fn(),
  onLoadMore: jest.fn(),
  user: { nickname: '민영', email: 'minyeong@planmate.app' },
  pendingRequests: [],
  isNotificationModalVisible: false,
  setNotificationModalVisible: jest.fn(),
  onNotificationPress: jest.fn(),
  onNavigateProfile: jest.fn(),
  onAcceptInvitation: jest.fn(),
  onRejectInvitation: jest.fn(),
  ...overrides,
});

const render = (props: Partial<CommunityScreenViewProps> = {}) => {
  let tree: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(<CommunityScreenView {...baseProps(props)} />);
  });
  return tree!;
};

/**
 * 화면에 그려진 모든 글자를 모은다.
 * 제목처럼 조각난 children은 펼치고, 순위처럼 숫자로 들어간 것은 글자로 맞춘다.
 */
const allText = (tree: renderer.ReactTestRenderer): string[] =>
  tree.root
    .findAllByType(Text)
    .flatMap(node => {
      const children = node.props.children;
      return Array.isArray(children) ? children : [children];
    })
    .filter(child => typeof child === 'string' || typeof child === 'number')
    .map(String);

describe('지금 뜨는 글', () => {
  it('인기 글이 있으면 머리와 순위를 그린다', () => {
    const tree = render({
      hotPosts: [post(9, { title: '제주 3일' }), post(8, { title: '부산 맛집' })],
    });

    const texts = allText(tree);
    expect(texts).toContain('지금 뜨는 글');
    expect(texts).toContain('제주 3일');
    expect(texts).toContain('1');
    expect(texts).toContain('2');

    act(() => tree.unmount());
  });

  it('인기 글이 비면 섹션 자체를 그리지 않는다', () => {
    const tree = render({ hotPosts: [] });

    expect(allText(tree)).not.toContain('지금 뜨는 글');

    act(() => tree.unmount());
  });

  it('네 번째부터는 자르고 세 장만 돌린다', () => {
    const tree = render({
      hotPosts: [post(1), post(2), post(3), post(4, { title: '넷째 글' })],
    });

    const texts = allText(tree);
    expect(texts).not.toContain('4');
    expect(texts).not.toContain('넷째 글');

    act(() => tree.unmount());
  });

  it('추천 0인 글은 제외하고 모두 0이면 섹션을 숨긴다', () => {
    const partial = render({
      hotPosts: [
        post(1, { title: '인기글', likes: 3 }),
        post(2, { title: '무추천글', likes: 0 }),
      ],
    });
    const partialTexts = allText(partial);
    expect(partialTexts).toContain('인기글');
    expect(partialTexts).not.toContain('무추천글');
    act(() => partial.unmount());

    const none = render({
      hotPosts: [post(1, { likes: 0 }), post(2, { likes: 0 })],
    });
    expect(allText(none)).not.toContain('지금 뜨는 글');
    act(() => none.unmount());
  });
});

describe('게시글 한 줄', () => {
  it('댓글 수는 제목 뒤에 [숫자]로 묶어 보여주고 0개면 생략한다', () => {
    const tree = render({
      posts: [
        post(1, { title: '댓글 있음', comments: 6 }),
        post(2, { title: '댓글 없음', comments: 0 }),
      ],
    });

    const texts = allText(tree);
    expect(texts).toContain(' [6]');
    expect(texts).not.toContain(' [0]');

    act(() => tree.unmount());
  });
});

describe('정렬', () => {
  const sortButton = (tree: renderer.ReactTestRenderer) =>
    tree.root
      .findAllByType(TouchableOpacity)
      .find(node =>
        String(node.props.accessibilityLabel).startsWith('정렬: '),
      );

  it('검색칸 옆 단추에 지금 정렬 이름을 적는다', () => {
    const tree = render({ selectedSort: 'likes' });

    expect(sortButton(tree)?.props.accessibilityLabel).toBe('정렬: 추천순');
    expect(allText(tree)).toContain('추천순');

    act(() => tree.unmount());
  });

  it('정렬 줄 사이는 선으로 나누고 줄 높이는 52 이하다', () => {
    const tree = render({});
    act(() => sortButton(tree)!.props.onPress());
    const radios = tree.root
      .findAllByType(TouchableOpacity)
      .filter(node => node.props.accessibilityRole === 'radio')
      .map(node => StyleSheet.flatten(node.props.style));
    expect(radios[0].borderTopWidth).toBeUndefined();
    expect(radios[1].borderTopWidth).toBe(1);
    expect(radios[2].borderTopWidth).toBe(1);
    expect(radios[0].height).toBeLessThanOrEqual(52);
    expect(radios[0].height).toBeGreaterThanOrEqual(44);
    act(() => tree.unmount());
  });

  it('시트에서 고르면 바로 적용하고 고른 것에만 체크가 붙는다', () => {
    const onSelectSort = jest.fn();
    const tree = render({ selectedSort: 'latest', onSelectSort });

    act(() => sortButton(tree)!.props.onPress());

    const radios = tree.root
      .findAllByType(TouchableOpacity)
      .filter(node => node.props.accessibilityRole === 'radio');
    expect(radios).toHaveLength(3);
    expect(
      radios.filter(node => node.props.accessibilityState.checked),
    ).toHaveLength(1);

    const views = radios.find(node =>
      tree.root
        .findAllByType(Text)
        .some(
          text =>
            text.props.children === '조회순' &&
            node.findAllByType(Text).includes(text),
        ),
    );
    act(() => views!.props.onPress());
    expect(onSelectSort).toHaveBeenCalledWith('views');

    act(() => tree.unmount());
  });

  it('섹션 머릿줄은 52에 아래 진한 선을 긋는다', () => {
    expect(styles.sectionHead.height).toBe(52);
    expect(styles.sectionHead.borderBottomWidth).toBe(1);
    expect(styles.sectionHead.borderBottomColor).toBe('#D1D5DB');
  });

  it('지금 뜨는 글과 검색줄 사이는 선 대신 회색 띠로 가른다', () => {
    expect(styles.band.backgroundColor).toBe('#F1F3F5');
    expect(styles.searchRow).not.toHaveProperty('borderBottomWidth');
  });
});

describe('글쓰기 FAB', () => {
  it('목록 위에 늘 떠 있고 누르면 글쓰기로 간다', () => {
    const onWritePost = jest.fn();
    const tree = render({ onWritePost });

    const fab = tree.root
      .findAllByType(TouchableOpacity)
      .find(node => node.props.accessibilityLabel === '글쓰기');

    expect(fab).toBeDefined();
    act(() => fab!.props.onPress());
    expect(onWritePost).toHaveBeenCalledTimes(1);

    act(() => tree.unmount());
  });
});

describe('빈 목록 문구', () => {
  it('글이 없으면 웹과 같은 문구를 쓴다', () => {
    const tree = render({ posts: [] });

    const texts = allText(tree);
    expect(texts).toContain('아직 게시글이 없어요');
    expect(texts).toContain('첫 글을 작성해보세요!');

    act(() => tree.unmount());
  });

  it('검색 중이면 검색 결과 문구로 바꾼다', () => {
    const tree = render({ posts: [], searchQuery: '부산' });

    const texts = allText(tree);
    expect(texts).toContain('검색 결과가 없습니다.');
    expect(texts).not.toContain('첫 글을 작성해보세요!');

    act(() => tree.unmount());
  });

  it('불러오지 못하면 웹 문구에 다시 시도 안내를 더한다', () => {
    const tree = render({ posts: [], isError: true });

    const texts = allText(tree);
    expect(texts).toContain('게시글을 불러오지 못했습니다');
    expect(texts).toContain('아래로 당겨 다시 시도해 주세요.');

    act(() => tree.unmount());
  });
});
