import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TextInput } from 'react-native';
import axios from 'axios';

import { StyleSheet } from 'react-native';
import SearchLocationModal, { sortDestinations } from '../SearchLocationModal';

jest.mock('axios');

const mockedGet = axios.get as jest.Mock;

const mount = async (onSelect = jest.fn()) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(
      <QueryClientProvider client={client}>
        <SearchLocationModal visible onClose={jest.fn()} onSelect={onSelect} />
      </QueryClientProvider>,
    );
  });
  // react-query의 상태 알림은 타이머로 한 박자 늦게 온다. 목록이 뜰 때까지 비운다.
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 0));
  });
  return tree;
};

const type = (tree: renderer.ReactTestRenderer, text: string) =>
  act(() => {
    tree.root.findByType(TextInput).props.onChangeText(text);
  });

// 겹친 래퍼 말고 실제로 그려지는 글자 노드만 센다.
const isHostText = (n: renderer.ReactTestInstance) => (n.type as unknown) === 'Text';

const pressRegion = (tree: renderer.ReactTestRenderer, label: string) =>
  act(() => {
    tree.root
      .findAll(
        n =>
          n.props.accessibilityRole === 'tab' &&
          typeof n.props.onPress === 'function' &&
          n.findAll(t => isHostText(t) && t.props.children === label).length > 0,
      )[0]
      .props.onPress();
  });

// 여행지 이름 글자만 한 번씩 센다. numberOfLines={1}은 칸 글자에만 붙어 있다.
const cellNames = (tree: renderer.ReactTestRenderer) =>
  tree.root
    .findAll(n => isHostText(n) && n.props.numberOfLines === 1)
    .map(n => n.props.children);

describe('SearchLocationModal 검색', () => {
  beforeEach(() => {
    // 서버가 실패하면 28곳 기본 목록으로 대체된다.
    mockedGet.mockRejectedValue(new Error('network'));
    (axios.isCancel as unknown as jest.Mock) = jest.fn(() => false);
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('검색어가 없으면 전체 여행지를 보여준다', async () => {
    const tree = await mount();
    expect(cellNames(tree)).toHaveLength(28);
  });

  it('이름에 검색어가 들어 있는 여행지만 남긴다', async () => {
    const tree = await mount();
    type(tree, '강릉');
    expect(cellNames(tree)).toEqual(['강릉']);
  });

  it('검색어는 도시 이름만 본다', async () => {
    const tree = await mount();
    // "강"은 지역명 "강원"에도 들어 있지만 이름에 든 곳만 나와야 한다.
    type(tree, '강');
    expect(cellNames(tree)).toEqual(['강릉']);
  });

  it('지역 칩을 누르면 그 지역 도시만 보인다', async () => {
    const tree = await mount();
    pressRegion(tree, '제주');
    expect(cellNames(tree)).toEqual(['서귀포', '제주']);
  });

  it('지역 칩과 검색어를 함께 적용한다', async () => {
    const tree = await mount();
    pressRegion(tree, '강원');
    type(tree, '속');
    expect(cellNames(tree)).toEqual(['속초']);
    pressRegion(tree, '제주');
    expect(cellNames(tree)).toEqual([]);
  });

  it('전체 칩을 누르면 모든 도시로 돌아온다', async () => {
    const tree = await mount();
    pressRegion(tree, '제주');
    pressRegion(tree, '전체');
    expect(cellNames(tree)).toHaveLength(28);
  });

  it('앞뒤 공백은 무시한다', async () => {
    const tree = await mount();
    type(tree, '  부산 ');
    expect(cellNames(tree)).toEqual(['부산']);
  });

  it('일치하는 곳이 없으면 안내 문구를 보여준다', async () => {
    const tree = await mount();
    type(tree, '없는곳');
    const texts = tree.root.findAllByType('Text' as any).map(n => n.props.children);
    expect(texts).toContain('검색 결과가 없어요');
  });

  it('검색 결과에서 고르면 onSelect가 불린다', async () => {
    const onSelect = jest.fn();
    const tree = await mount(onSelect);
    type(tree, '속초');
    const [cell] = tree.root.findAll(
      n => n.props.accessibilityRole === 'button' && n.props.accessibilityState?.selected !== undefined,
    );
    act(() => {
      cell.props.onPress();
    });
    expect(onSelect).toHaveBeenCalledWith('속초', 6);
  });
  it('가나다 순으로 정렬하고 원본은 바꾸지 않는다', () => {
    const input = [{ travelName: '서울' }, { travelName: '가평' }, { travelName: '강릉' }, { travelName: '기타 섬' }] as any[];
    const copy = [...input];
    expect(sortDestinations(input).map(d => d.travelName)).toEqual(['가평', '강릉', '기타 섬', '서울']);
    expect(input).toEqual(copy);
  });

  it('영문이 섞인 이름도 빠지거나 오류 없이 함께 정렬된다', () => {
    const names = sortDestinations([{ travelName: '서울' }, { travelName: 'K-타운' }, { travelName: '가평' }] as any[]).map(d => d.travelName);
    expect(names).toHaveLength(3);
    expect(names.indexOf('가평')).toBeLessThan(names.indexOf('서울'));
  });

  it('전체 탭과 지역 탭 모두 가나다 순으로 보인다', async () => {
    const tree = await mount();
    const isSorted = (names: string[]) =>
      names.every((n, i) => i === 0 || names[i - 1].localeCompare(n, 'ko') <= 0);
    expect(cellNames(tree)[0]).toBe('가평');
    expect(isSorted(cellNames(tree))).toBe(true);
    pressRegion(tree, '수도권');
    expect(cellNames(tree)).toEqual(['가평', '서울', '수원', '인천']);
  });

  it('창은 고정 크기로 열린다', async () => {
    const tree = await mount();
    expect(StyleSheet.flatten(tree.root.findByProps({ testID: 'popup-card' }).props.style).height).toBe('80%');
  });

  it('검색 결과가 없을 때 안내는 남는 높이 가운데에 있다', async () => {
    const tree = await mount();
    type(tree, '없는곳');
    const empty = tree.root.findAll(
      n =>
        (n.type as unknown) === 'View' &&
        n.findAll(t => isHostText(t) && t.props.children === '검색 결과가 없어요').length > 0,
    );
    const style = StyleSheet.flatten(empty[empty.length - 1].props.style);
    expect(style.flex).toBe(1);
    expect(style.justifyContent).toBe('center');
  });
});
