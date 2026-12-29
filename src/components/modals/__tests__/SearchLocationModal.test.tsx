import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Dimensions, Keyboard, TextInput } from 'react-native';
import axios from 'axios';

import SearchLocationModal from '../SearchLocationModal';

jest.mock('axios');

const mockedGet = axios.get as jest.Mock;

const node = (id: number, name: string, children: any[] = []) => ({
  destinationId: id,
  destinationName: name,
  children,
});

// 백엔드 /api/destination/tree 응답과 같은 모양이다.
const TREE = {
  sidos: [
    node(1, '서울'),
    node(41, '경기', [
      node(101, '수원'),
      node(102, '경기 광주'),
      node(103, '가평'),
    ]),
    node(12, '전남광주', [node(201, '광주'), node(202, '목포')]),
  ],
};

const mount = async (
  props: Partial<React.ComponentProps<typeof SearchLocationModal>> = {},
) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(
      <QueryClientProvider client={client}>
        <SearchLocationModal
          visible
          onClose={jest.fn()}
          onSelect={jest.fn()}
          {...props}
        />
      </QueryClientProvider>,
    );
  });
  // react-query의 상태 알림은 타이머로 한 박자 늦게 온다. 목록이 뜰 때까지 비운다.
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 0));
  });
  return tree;
};

const isHostText = (n: renderer.ReactTestInstance) =>
  (n.type as unknown) === 'Text';

const texts = (tree: renderer.ReactTestRenderer) =>
  tree.root.findAll(isHostText).map(n =>
    [n.props.children]
      .flat()
      .filter(c => typeof c === 'string')
      .join('')
      // 낱말이 갈라지지 않게 끼운, 눈에 보이지 않는 표시는 빼고 비교한다.
      .replace(/\u2060/g, ''),
  );

const type = (tree: renderer.ReactTestRenderer, text: string) =>
  act(() => {
    tree.root.findByType(TextInput).props.onChangeText(text);
  });

// 글자가 label인 누를 수 있는 칸을 찾는다.
const findButton = (tree: renderer.ReactTestRenderer, label: string) =>
  tree.root.findAll(
    n =>
      n.props.accessibilityRole === 'button' &&
      typeof n.props.onPress === 'function' &&
      n.findAll(
        t => isHostText(t) && [t.props.children].flat().join('') === label,
      ).length > 0,
  )[0];

const press = (tree: renderer.ReactTestRenderer, label: string) =>
  act(() => {
    findButton(tree, label).props.onPress();
  });

describe('SearchLocationModal 시·도와 세부 지역', () => {
  beforeEach(() => {
    mockedGet.mockResolvedValue({ data: TREE });
    (axios.isCancel as unknown as jest.Mock) = jest.fn(() => false);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('여행지 트리를 서버에서 받아 시·도를 백엔드 순서대로 보여준다', async () => {
    const tree = await mount();
    expect(mockedGet.mock.calls[0][0]).toContain('/api/destination/tree');
    const all = texts(tree);
    expect(all.indexOf('서울')).toBeLessThan(all.indexOf('경기'));
    expect(all.indexOf('경기')).toBeLessThan(all.indexOf('전남광주'));
  });

  it('창 제목 글자는 없고 스크린 리더용 이름만 있다', async () => {
    const tree = await mount();
    expect(texts(tree)).not.toContain('여행지 선택');
    expect(
      tree.root.findByProps({ testID: 'popup-card' }).props.accessibilityLabel,
    ).toBe('여행지 선택');
  });

  it('시·도를 고르기 전에는 세부 지역이 없고 다음 버튼이 막혀 있다', async () => {
    const tree = await mount();
    expect(texts(tree)).not.toContain('세부 지역');
    const next = tree.root.findByProps({ accessibilityLabel: '다음 단계로' });
    expect(next.props.accessibilityState.disabled).toBe(true);
  });

  it('시·도를 누르면 그 시·도 전체가 선택되고 아래에 세부 지역이 나온다', async () => {
    const onSelect = jest.fn();
    const tree = await mount({ onSelect });
    press(tree, '경기');
    expect(onSelect).toHaveBeenCalledWith('경기', 41, '경기');
    const all = texts(tree);
    expect(all).toContain('세부 지역');
    expect(all).toEqual(
      expect.arrayContaining(['경기 전체', '수원', '경기 광주', '가평']),
    );
    expect(
      findButton(tree, '경기 전체').props.accessibilityState.selected,
    ).toBe(true);
    const next = tree.root.findByProps({ accessibilityLabel: '다음 단계로' });
    expect(next.props.accessibilityState.disabled).toBe(false);
  });

  it('세부 지역을 누르면 그 지역이 선택된다', async () => {
    const onSelect = jest.fn();
    const tree = await mount({ onSelect });
    press(tree, '경기');
    press(tree, '수원');
    expect(onSelect).toHaveBeenLastCalledWith('수원', 101, '경기');
    expect(findButton(tree, '수원').props.accessibilityState.selected).toBe(
      true,
    );
    expect(
      findButton(tree, '경기 전체').props.accessibilityState.selected,
    ).toBe(false);
  });

  it('하위 지역이 없는 시·도는 시·도 전체만 선택된다', async () => {
    const tree = await mount();
    press(tree, '서울');
    expect(texts(tree)).toContain('서울 전체');
    expect(
      findButton(tree, '서울 전체').props.accessibilityState.selected,
    ).toBe(true);
    expect(texts(tree)).not.toContain('수원');
  });

  it('다른 시·도를 누르면 세부 지역이 그 시·도의 것으로 바뀐다', async () => {
    const tree = await mount();
    press(tree, '경기');
    press(tree, '전남광주');
    const all = texts(tree);
    expect(all).toEqual(expect.arrayContaining(['전남광주 전체', '목포']));
    expect(all).not.toContain('수원');
  });
});

describe('SearchLocationModal 검색', () => {
  beforeEach(() => {
    mockedGet.mockResolvedValue({ data: TREE });
    (axios.isCancel as unknown as jest.Mock) = jest.fn(() => false);
  });

  it('검색어가 있으면 시·도 고르기 대신 검색 결과를 보여준다', async () => {
    const tree = await mount();
    type(tree, '수원');
    const all = texts(tree);
    expect(all).toContain('검색 결과 ');
    expect(all).toContain('1곳');
    expect(all).not.toContain('시·도');
  });

  it('이름이 겹치는 곳은 소속 시·도를 함께 보여준다', async () => {
    const tree = await mount();
    type(tree, '광주');
    const all = texts(tree);
    expect(all).toContain('3곳');
    // 시·도 전남광주, 전남광주의 광주, 경기의 경기 광주
    expect(all.filter(t => t === '전남광주')).toHaveLength(2);
    expect(all).toContain('경기');
  });

  it.each([
    ['수원시', '수원'],
    ['서울특별시', '서울'],
    ['경기 광주시', '경기 광주'],
    ['목포시', '목포'],
  ])('%s처럼 행정 이름을 붙여 검색해도 찾는다', async (query, name) => {
    const tree = await mount();
    type(tree, query);
    expect(texts(tree)).toContain(name);
  });

  it('이어서 열 창이 없으면 버튼이 완료다', async () => {
    const tree = await mount({ doneAction: 'last' });
    expect(texts(tree)).toContain('완료');
    expect(texts(tree)).not.toContain('다음');
  });

  it('앞뒤 공백은 무시한다', async () => {
    const tree = await mount();
    type(tree, '  가평 ');
    expect(texts(tree)).toContain('1곳');
  });

  it('결과를 고르면 onSelect가 불리고 다음 버튼이 켜진다', async () => {
    const onSelect = jest.fn();
    const tree = await mount({ onSelect });
    type(tree, '목포');
    press(tree, '목포');
    expect(onSelect).toHaveBeenCalledWith('목포', 202, '전남광주');
    const next = tree.root.findByProps({ accessibilityLabel: '다음 단계로' });
    expect(next.props.accessibilityState.disabled).toBe(false);
  });

  it('작은 화면에서는 글을 쓰는 동안 아래 버튼을 접고, 고르면 자판을 내린다', async () => {
    const original = Dimensions.get('window');
    const listeners: Record<string, Array<() => void>> = {};
    jest.spyOn(Keyboard, 'addListener').mockImplementation(((
      name: string,
      listener: () => void,
    ) => {
      (listeners[name] ??= []).push(listener);
      return { remove: () => {} };
    }) as never);
    const dismiss = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {});
    const emit = (name: string) =>
      act(() => listeners[name].forEach(listener => listener()));
    Dimensions.set({ window: { ...original, height: 800 } });
    const tree = await mount();
    const nextButtons = () =>
      tree.root.findAllByProps({ accessibilityLabel: '다음 단계로' }).length;

    expect(nextButtons()).toBeGreaterThan(0);
    emit('keyboardDidShow');
    expect(nextButtons()).toBe(0);
    type(tree, '목포');
    press(tree, '목포');
    expect(dismiss).toHaveBeenCalled();
    emit('keyboardDidHide');
    expect(nextButtons()).toBeGreaterThan(0);

    act(() => tree.unmount());
    Dimensions.set({ window: original });
  });

  it('맞는 곳이 없으면 검색어를 넣은 안내를 보여준다', async () => {
    const tree = await mount();
    type(tree, '없는곳');
    const all = texts(tree);
    expect(all).toContain('‘없는곳’에 맞는 여행지가 없어요');
    expect(all).toContain(
      '다른 이름으로 검색하거나 시·도에서 직접 골라 보세요.',
    );
  });

  it('검색어를 지우면 시·도 고르기로 돌아온다', async () => {
    const tree = await mount();
    type(tree, '수원');
    act(() => {
      tree.root
        .findByProps({ accessibilityLabel: '검색어 지우기' })
        .props.onPress();
    });
    expect(texts(tree)).toContain('시·도');
  });
});

describe('SearchLocationModal 상태', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('이미 고른 여행지가 있으면 그 시·도와 지역이 미리 선택된다', async () => {
    mockedGet.mockResolvedValue({ data: TREE });
    const tree = await mount({ currentValue: '수원' });
    expect(findButton(tree, '경기').props.accessibilityState.selected).toBe(
      true,
    );
    expect(findButton(tree, '수원').props.accessibilityState.selected).toBe(
      true,
    );
  });

  it("'경기 광주'처럼 시·도 이름이 들어간 지역도 그 지역이 선택된다", async () => {
    mockedGet.mockResolvedValue({ data: TREE });
    const tree = await mount({ currentValue: '경기 광주' });
    expect(findButton(tree, '경기 광주').props.accessibilityState.selected).toBe(
      true,
    );
  });

  it('서버가 실패하면 안내와 다시 시도 단추를 보여주고, 누르면 다시 받는다', async () => {
    mockedGet.mockRejectedValueOnce(new Error('network'));
    (axios.isCancel as unknown as jest.Mock) = jest.fn(() => false);
    const tree = await mount();
    expect(texts(tree)).toContain('여행지를 불러오지 못했어요');
    mockedGet.mockResolvedValue({ data: TREE });
    await act(async () => {
      findButton(tree, '다시 시도').props.onPress();
    });
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });
    expect(texts(tree)).toContain('시·도');
  });

  it('창은 고정 크기로 열린다', async () => {
    mockedGet.mockResolvedValue({ data: TREE });
    const tree = await mount();
    const { StyleSheet } = require('react-native');
    expect(
      StyleSheet.flatten(
        tree.root.findByProps({ testID: 'popup-card' }).props.style,
      ).height,
    ).toBe('80%');
  });
});
