import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Text, TouchableOpacity } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import RouteSegmentSheet, {
  RouteSegmentSheetProps,
} from '../RouteSegmentSheet';

const PATH = [
  { lat: 37.1, lng: 127.1 },
  { lat: 37.2, lng: 127.2 },
];

const DATA: NonNullable<RouteSegmentSheetProps['data']> = {
  driving: {
    profile: 'driving',
    durations: [
      [0, 840],
      [null, 0, 2280],
    ],
    distances: [
      [0, 6200],
      [null, 0, 31000],
    ],
    legs: [
      {
        fromIndex: 0,
        toIndex: 1,
        duration: 840,
        distance: 6200,
        alternatives: [{ duration: 1020, distance: 6800, path: PATH }],
      },
    ],
  },
  foot: null,
  transit: [
    null,
    {
      available: true,
      message: null,
      busCount: 1,
      subwayCount: 0,
      subwayBusCount: 0,
      routes: [
        {
          pathType: 2,
          totalTime: 52,
          payment: 1200,
          totalWalk: 640,
          totalDistance: null,
          busTransitCount: 2,
          subwayTransitCount: 0,
          firstStartStation: null,
          lastEndStation: null,
          steps: [],
          mapObj: 'map-object',
        },
      ],
    },
  ],
};

const render = (props: Partial<RouteSegmentSheetProps> = {}) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <RouteSegmentSheet
        collapsed={false}
        onChangeCollapsed={jest.fn()}
        height={{ value: 0 } as SharedValue<number>}
        placeNames={['성산일출봉', '섭지코지', '자매국수']}
        data={DATA}
        isLoading={false}
        isError={false}
        onRetry={jest.fn()}
        modes={{}}
        onChangeMode={jest.fn()}
        alternativeIndexes={{}}
        onSelectAlternative={jest.fn()}
        activeLaneKey={null}
        onToggleLane={jest.fn()}
        {...props}
      />,
    );
  });
  return tree;
};

const texts = (tree: renderer.ReactTestRenderer) =>
  tree.root
    .findAllByType(Text)
    .map(node => [node.props.children].flat().join(''));

const button = (tree: renderer.ReactTestRenderer, label: string) =>
  tree.root
    .findAllByType(TouchableOpacity)
    .find(
      node =>
        node.props.accessibilityLabel === label ||
        node.findAllByType(Text).some(text => text.props.children === label),
    )!;

describe('RouteSegmentSheet', () => {
  it('이동 방법 탭에 시간을 함께 보여 주고 고른 방법을 알린다', () => {
    const onChangeMode = jest.fn();
    const tree = render({ onChangeMode });

    expect(
      button(tree, '1구간 대중교통 경로 없음').props.accessibilityState,
    ).toEqual({ selected: true });
    expect(button(tree, '2구간 대중교통 52분')).toBeDefined();
    act(() => button(tree, '1구간 자동차 14분').props.onPress());
    expect(onChangeMode).toHaveBeenCalledWith(0, 'driving');
    expect(texts(tree)).toEqual(
      expect.arrayContaining([
        '자동차나 도보로 확인해 보세요',
        '1,200원 · 환승 1회',
      ]),
    );
    act(() => tree.unmount());
  });

  it('요금을 모르면 0원이라고 적지 않는다', () => {
    const transit = DATA.transit![1]!;
    const tree = render({
      data: {
        ...DATA,
        transit: [
          null,
          { ...transit, routes: [{ ...transit.routes[0], payment: 0 }] },
        ],
      },
    });
    act(() => button(tree, '2구간 경로 자세히').props.onPress());
    expect(texts(tree)).toContain('환승 1회');
    expect(texts(tree).some(text => text.includes('0원'))).toBe(false);
    act(() => tree.unmount());
  });

  it('고른 방법으로 합계를 내고, 모르는 구간이 있으면 이상이라고 적는다', () => {
    let tree = render({ modes: { 0: 'driving' } });
    expect(texts(tree)).toContain('총 1시간 6분');
    act(() => tree.unmount());

    tree = render({ modes: { 0: 'driving', 1: 'foot' } });
    expect(texts(tree)).toContain('총 14분 이상');
    act(() => tree.unmount());

    tree = render({ modes: { 0: 'driving' }, alternativeIndexes: { 0: 0 } });
    expect(texts(tree)).toContain('총 1시간 9분');
    act(() => tree.unmount());
  });

  it('불러오는 동안과 실패했을 때를 구분하고 다시 시도할 수 있다', () => {
    let tree = render({ data: undefined, isLoading: true });
    expect(texts(tree)).toContain('불러오는 중…');
    expect(texts(tree)).toContain('성산일출봉');
    act(() => tree.unmount());

    const onRetry = jest.fn();
    tree = render({ data: undefined, isError: true, onRetry });
    expect(texts(tree)).toContain('구간 정보를 불러오지 못했어요');
    act(() => button(tree, '다시 시도').props.onPress());
    expect(onRetry).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });

  it('일부만 실패하면 띠로 알리고 그 구간에 조회 실패라고 적는다', () => {
    const onRetry = jest.fn();
    const tree = render({
      onRetry,
      data: {
        ...DATA,
        failures: { driving: false, foot: false, transit: [true, false] },
      },
    });
    expect(texts(tree)).toContain('일부 이동 정보를 불러오지 못했어요');
    expect(button(tree, '1구간 대중교통 조회 실패')).toBeDefined();
    expect(texts(tree)).toContain('대중교통 정보를 불러오지 못했어요');
    act(() => button(tree, '다시 시도').props.onPress());
    expect(onRetry).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });

  it('장소가 모자라면 접기 없이 장소 추가하기를 보여 준다', () => {
    const onAddPlace = jest.fn();
    let tree = render({ placeNames: ['성산일출봉'], onAddPlace });
    expect(texts(tree)).toContain('아직 이동할 구간이 없어요');
    expect(button(tree, '구간별 이동 접기')).toBeUndefined();
    act(() => button(tree, '장소 추가하기').props.onPress());
    expect(onAddPlace).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());

    // 보기 화면에서는 장소를 넣을 수 없으므로 버튼을 두지 않는다
    tree = render({ placeNames: [] });
    expect(button(tree, '장소 추가하기')).toBeUndefined();
    act(() => tree.unmount());
  });

  it('접기 단추로 접고 편다', () => {
    const onChangeCollapsed = jest.fn();
    const tree = render({ onChangeCollapsed });
    act(() => button(tree, '구간별 이동 접기').props.onPress());
    expect(onChangeCollapsed).toHaveBeenCalledWith(true);
    act(() => tree.unmount());
  });

  it('경로 자세히를 열면 다른 길을 고를 수 있다', () => {
    const onSelectAlternative = jest.fn();
    const tree = render({ modes: { 0: 'driving' }, onSelectAlternative });
    act(() => button(tree, '1구간 경로 자세히').props.onPress());
    expect(button(tree, '추천 경로').props.accessibilityState).toEqual({
      checked: true,
    });
    expect(texts(tree)).toContain('17분 · 6.8km');
    act(() => button(tree, '대안 경로 1').props.onPress());
    expect(onSelectAlternative).toHaveBeenCalledWith(0, 0);
    act(() => tree.unmount());
  });

  it('대중교통 경로를 지도에서 보도록 알린다', () => {
    const onToggleLane = jest.fn();
    const tree = render({ onToggleLane });
    act(() => button(tree, '2구간 경로 자세히').props.onPress());
    act(() => button(tree, '지도에서 보기').props.onPress());
    expect(onToggleLane).toHaveBeenCalledWith('map-object', '1-0');
    act(() => tree.unmount());
  });
});
