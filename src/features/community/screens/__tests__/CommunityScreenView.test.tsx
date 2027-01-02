import React from 'react';
import renderer, { act } from 'react-test-renderer';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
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

// 상단바가 안 읽은 쪽지 수를 서버에서 가져오므로 이 화면 시험에서는 0으로 둔다.
jest.mock('../../../social', () => ({
  useUnreadMessageCount: () => ({ data: 0 }),
}));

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
  answerFilter: 'all',
  onApplyFilters: jest.fn(),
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
  pendingRequestsCount: 0,
  onNotificationPress: jest.fn(),
  onNavigateProfile: jest.fn(),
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

// 앞머리가 글자에서 불꽃 아이콘으로 바뀌어, 줄은 화면 낭독 이름으로 찾는다.
const hasHotBar = (tree: renderer.ReactTestRenderer) =>
  tree.root.findAll(
    node =>
      typeof node.props.accessibilityLabel === 'string' &&
      node.props.accessibilityLabel.startsWith('지금 뜨는 글'),
  ).length > 0;

describe('지금 뜨는 글', () => {
  it('인기 글이 있으면 머리와 순위를 그린다', () => {
    const tree = render({
      hotPosts: [
        post(9, { title: '제주 3일' }),
        post(8, { title: '부산 맛집' }),
      ],
    });

    const texts = allText(tree);
    expect(hasHotBar(tree)).toBe(true);
    expect(texts).toContain('제주 3일');
    expect(texts).toContain('1');
    expect(texts).toContain('2');

    act(() => tree.unmount());
  });

  it('인기 글이 비면 섹션 자체를 그리지 않는다', () => {
    const tree = render({ hotPosts: [] });

    expect(hasHotBar(tree)).toBe(false);

    act(() => tree.unmount());
  });

  it('네 번째부터는 자르고 세 장만 돌린다', () => {
    // 목록의 추천·댓글 숫자가 순위 '4'와 겹치지 않게 목록은 비운다.
    const tree = render({
      posts: [],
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
    expect(hasHotBar(none)).toBe(false);
    act(() => none.unmount());
  });
});

describe('게시글 한 줄', () => {
  it('댓글 수는 정보 줄에 말풍선과 숫자로 보여주고 0개면 생략한다', () => {
    const tree = render({
      posts: [
        post(1, { title: '댓글 있음', comments: 6 }),
        post(2, { title: '댓글 없음', comments: 0 }),
      ],
    });

    const labels = tree.root
      .findAll(node => typeof node.props.accessibilityLabel === 'string')
      .map(node => node.props.accessibilityLabel as string);
    expect(labels).toContain(
      '댓글 있음, 한서준, 3시간 전, 추천 4, 댓글 6개',
    );
    expect(labels.some(label => label.includes('댓글 0'))).toBe(false);

    const texts = allText(tree);
    expect(texts).toContain('6');
    expect(texts.some(text => text.includes('['))).toBe(false);

    act(() => tree.unmount());
  });

  it('제목은 띄어쓰기에서만 줄이 바뀌게 낱말 안에 붙임 표시를 끼운다', () => {
    const spy = jest
      .spyOn(require('../../../../utils/keepWords'), 'keepWords')
      .mockImplementation(
        jest.requireActual('../../../../utils/keepWords').keepWords,
      );
    const tree = render({
      posts: [post(1, { title: '부탁드려요 감사', comments: 0 })],
    });

    const title = tree.root
      .findAllByType(Text)
      .find(node => String(node.props.children).includes('감'));
    expect(title).toBeDefined();
    expect(String(title!.props.children)).toBe(
      '부\u2060탁\u2060드\u2060려\u2060요 감\u2060사',
    );

    act(() => tree.unmount());
    spy.mockRestore();
  });

  it('글쓴이·등록일·추천·댓글은 한 줄에 아이콘과 줄인 숫자로 둔다', () => {
    const tree = render({
      posts: [
        post(1, {
          author: '한서준',
          createdAt: '3시간 전',
          views: 1840,
          likes: 42,
          comments: 12,
        }),
      ],
    });

    const labels = tree.root
      .findAll(node => typeof node.props.accessibilityLabel === 'string')
      .map(node => node.props.accessibilityLabel as string);
    expect(labels).toContain('글 1, 한서준, 3시간 전, 추천 42, 댓글 12개');

    const rows = tree.root.findAll(
      node =>
        StyleSheet.flatten(node.props.style)?.flexDirection === 'row' &&
        node.findAllByType(Text).length >= 2,
    );
    const textsOf = (node: renderer.ReactTestInstance) =>
      node
        .findAllByType(Text)
        .flatMap(t => [t.props.children].flat())
        .map(String);
    const infoRows = rows.filter(node => textsOf(node).includes('한서준'));
    const infoRow = infoRows[infoRows.length - 1];
    expect(infoRow).toBeDefined();
    expect(textsOf(infoRow!)).toEqual(['한서준', '3시간 전', '42', '12']);

    act(() => tree.unmount());
  });

  it('글 사이마다 흰 면 위에 선을 하나 그린다', () => {
    const tree = render({ posts: [post(1), post(2), post(3)] });

    const faces = tree.root.findAllByType(View).filter(
      node =>
        StyleSheet.flatten(node.props.style)?.backgroundColor === '#FFFFFF' &&
        node.findAllByType(View).some(child => {
          const style = StyleSheet.flatten(child.props.style);
          return style?.height === 1 && style?.backgroundColor === '#E5E7EB';
        }),
    );
    expect(faces.length).toBeGreaterThanOrEqual(2);

    act(() => tree.unmount());
  });
});

describe('필터', () => {
  const filterButton = (tree: renderer.ReactTestRenderer) =>
    tree.root
      .findAllByType(TouchableOpacity)
      .find(node => String(node.props.accessibilityLabel).startsWith('필터'));

  it('상단바 필터 단추에 걸어 둔 조건 수를 적는다', () => {
    const none = render({});
    expect(filterButton(none)?.props.accessibilityLabel).toBe('필터');
    act(() => none.unmount());

    const two = render({ selectedSort: 'likes', answerFilter: 'waiting' });
    expect(filterButton(two)?.props.accessibilityLabel).toBe(
      '필터, 2개 적용됨',
    );
    act(() => two.unmount());
  });

  // 필터 시트의 선택 칩
  const chips = (tree: renderer.ReactTestRenderer, labels: string[]) =>
    tree.root
      .findAllByType(TouchableOpacity)
      .filter(
        node =>
          node.props.accessibilityState?.selected !== undefined &&
          labels.some(label =>
            node.findAllByType(Text).some(t => t.props.children === label),
          ),
      );
  const chip = (tree: renderer.ReactTestRenderer, label: string) =>
    chips(tree, [label])[0];

  it('자유 게시판 시트는 정렬 칩 세 개만 있다', () => {
    const tree = render({});
    act(() => filterButton(tree)!.props.onPress());
    expect(chips(tree, ['최신순', '추천순', '조회순'])).toHaveLength(3);
    expect(chips(tree, ['답변대기', '답변완료'])).toHaveLength(0);
    act(() => tree.unmount());
  });

  it('질문 게시판 시트에는 답변 상태 칩이 더 있다', () => {
    const tree = render({ selectedCategory: 'qna' });
    act(() => filterButton(tree)!.props.onPress());
    expect(chips(tree, ['전체', '답변대기', '답변완료'])).toHaveLength(3);
    act(() => tree.unmount());
  });

  it('고르기만 해서는 적용하지 않고 보기를 눌러야 적용한다', () => {
    const onApplyFilters = jest.fn();
    const tree = render({ selectedCategory: 'qna', onApplyFilters });
    act(() => filterButton(tree)!.props.onPress());

    act(() => chip(tree, '조회순').props.onPress());
    act(() => chip(tree, '답변대기').props.onPress());
    expect(onApplyFilters).not.toHaveBeenCalled();

    const apply = tree.root
      .findAllByType(TouchableOpacity)
      .find(node => node.props.accessibilityLabel === '필터 적용');
    act(() => apply!.props.onPress());
    expect(onApplyFilters).toHaveBeenCalledWith('views', 'waiting');

    act(() => tree.unmount());
  });

  it('초기화하면 최신순·전체로 되돌린 뒤 적용한다', () => {
    const onApplyFilters = jest.fn();
    const tree = render({
      selectedCategory: 'qna',
      selectedSort: 'likes',
      answerFilter: 'done',
      onApplyFilters,
    });
    act(() => filterButton(tree)!.props.onPress());
    const reset = tree.root
      .findAllByType(TouchableOpacity)
      .find(node => node.props.accessibilityLabel === '필터 초기화');
    act(() => reset!.props.onPress());
    const apply = tree.root
      .findAllByType(TouchableOpacity)
      .find(node => node.props.accessibilityLabel === '필터 적용');
    act(() => apply!.props.onPress());
    expect(onApplyFilters).toHaveBeenCalledWith('latest', 'all');
    act(() => tree.unmount());
  });

  it('질문 글은 답변 상태를 아이콘과 글자로 보여 주고 조회·추천은 뺀다', () => {
    const tree = render({
      selectedCategory: 'qna',
      posts: [
        post(1, { category: 'qna', isAnswered: true }),
        post(2, { category: 'qna', isAnswered: false }),
      ],
    });
    const labels = tree.root
      .findAll(node => typeof node.props.accessibilityLabel === 'string')
      .map(node => node.props.accessibilityLabel as string);
    expect(labels).toEqual(expect.arrayContaining(['답변완료', '답변대기']));
    expect(labels.some(label => label.startsWith('추천'))).toBe(false);
    act(() => tree.unmount());
  });
});

describe('상단바', () => {
  const byLabel = (tree: renderer.ReactTestRenderer, label: string) =>
    tree.root
      .findAllByType(TouchableOpacity)
      .find(node => node.props.accessibilityLabel === label);

  it('게시판 토글은 자유·질문 두 칸이고 고른 칸만 흰 면에 굵게 쓴다', () => {
    const tree = render({ selectedCategory: 'qna' });

    const texts = allText(tree);
    expect(texts).toContain('자유');
    expect(texts).toContain('질문');

    const free = byLabel(tree, '자유게시판')!;
    const qna = byLabel(tree, '질문게시판')!;
    expect(free.props.accessibilityState.selected).toBe(false);
    expect(qna.props.accessibilityState.selected).toBe(true);
    expect(StyleSheet.flatten(qna.props.style).backgroundColor).toBe('#FFFFFF');
    expect(
      StyleSheet.flatten(free.props.style).backgroundColor,
    ).toBeUndefined();

    act(() => tree.unmount());
  });

  it('토글을 누르면 그 게시판으로 바꾼다', () => {
    const onSelectCategory = jest.fn();
    const tree = render({ onSelectCategory });

    act(() => byLabel(tree, '질문게시판')!.props.onPress());
    expect(onSelectCategory).toHaveBeenCalledWith('qna');

    act(() => tree.unmount());
  });

  it('검색은 평소 아이콘 단추이고 누르면 검색칸이 토글 자리를 차지한다', () => {
    const tree = render({});

    expect(tree.root.findAllByType(TextInput)).toHaveLength(0);
    expect(byLabel(tree, '자유게시판')).toBeDefined();

    act(() => byLabel(tree, '검색')!.props.onPress());

    expect(tree.root.findAllByType(TextInput)).toHaveLength(1);
    expect(byLabel(tree, '자유게시판')).toBeUndefined();
    // 필터 단추는 그대로 남는다.
    expect(byLabel(tree, '필터')).toBeDefined();

    act(() => tree.unmount());
  });

  it('검색칸을 닫으면 검색어를 지우고 토글이 돌아온다', () => {
    const onSearchChange = jest.fn();
    const tree = render({ searchQuery: '제주', onSearchChange });

    // 검색어가 있으면 펼친 채로 시작한다.
    expect(tree.root.findAllByType(TextInput)).toHaveLength(1);

    act(() => byLabel(tree, '검색 닫기')!.props.onPress());

    expect(onSearchChange).toHaveBeenCalledWith('');
    expect(tree.root.findAllByType(TextInput)).toHaveLength(0);
    expect(byLabel(tree, '자유게시판')).toBeDefined();

    act(() => tree.unmount());
  });

  it('필터·검색 단추는 높이 44, 토글 칸은 높이 36에 모서리 8이다', () => {
    expect(styles.filterButton.height).toBe(normalize(44));
    expect(styles.searchPill.height).toBe(normalize(44));
    expect(styles.boardToggle.height).toBe(normalize(44));
    expect(styles.toggleTab.height).toBe(normalize(36));
    expect(styles.toggleTab.borderRadius).toBe(normalize(8));
    expect(styles.filterButton.borderRadius).toBe(normalize(12));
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
    expect(texts).toContain('첫 글을 작성해 보세요.');

    act(() => tree.unmount());
  });

  it('검색 중이면 검색 결과 문구로 바꾼다', () => {
    const tree = render({ posts: [], searchQuery: '부산' });

    const texts = allText(tree);
    expect(texts).toContain('검색 결과가 없어요');
    expect(texts).not.toContain('첫 글을 작성해 보세요.');

    act(() => tree.unmount());
  });

  it('불러오지 못하면 웹 문구에 다시 시도 안내를 더한다', () => {
    const tree = render({ posts: [], isError: true });

    const texts = allText(tree);
    expect(texts).toContain('게시글을 불러오지 못했어요');
    expect(texts).toContain('인터넷 연결을 확인하고 다시 시도해 주세요.');

    act(() => tree.unmount());
  });
});
