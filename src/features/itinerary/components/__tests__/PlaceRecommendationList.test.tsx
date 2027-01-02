import React from 'react';
import { FlatList, Text, TouchableOpacity } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import PlaceRecommendationList from '../PlaceRecommendationList';
import { searchPlacesByKeyword } from '../../../../api/trips';

const mockLoadMorePlaces = jest.fn();
const mockFetchAll = jest.fn();
let mockHasError = false;
const mockSearchPlacesByKeyword = searchPlacesByKeyword as jest.Mock;

jest.mock('../../../../api/trips', () => {
  const actual = jest.requireActual('../../../../api/trips');
  return { ...actual, searchPlacesByKeyword: jest.fn() };
});

jest.mock('../../contexts/PlacesContext', () => ({
  usePlaces: () => ({
    tour: [
      {
        placeId: 'place-1',
        name: '장소',
        categoryId: 0,
        formatted_address: '',
        rating: 0,
        xLocation: 127,
        yLocation: 37,
        photoUrl: '',
        iconUrl: '',
      },
    ],
    lodging: [],
    restaurant: [],
    tourHasNext: true,
    lodgingHasNext: false,
    restaurantHasNext: false,
    isLoading: false,
    hasError: mockHasError,
    loadMorePlaces: mockLoadMorePlaces,
    fetchAllRecommendations: mockFetchAll,
    isPetFriendly: false,
    setPetFriendly: jest.fn(),
  }),
}));

jest.mock('../../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: jest.fn() }),
}));

jest.mock('../KakaoMapView', () => () => null);
jest.mock('../../../../components/common/FallbackImage', () => () => null);
jest.mock('../../../../components/common', () => ({
  GoogleMapsIcon: () => null,
}));

describe('PlaceRecommendationList pagination', () => {
  it('목록 끝에 도달하면 현재 탭의 다음 페이지를 불러온다', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <PlaceRecommendationList travelId={1} onAddPlace={jest.fn()} />,
      );
    });

    act(() => {
      tree!.root.findByType(FlatList).props.onEndReached();
    });

    expect(mockLoadMorePlaces).toHaveBeenCalledWith('tour');
    act(() => tree!.unmount());
  });

  it('꾹 눌러 집는 줄도 화면 읽기에서 눌러 놓을 자리를 고를 수 있다', () => {
    const onPressPlace = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <PlaceRecommendationList
          travelId={1}
          onAddPlace={jest.fn()}
          onPressPlace={onPressPlace}
          onPickUpPlace={jest.fn()}
        />,
      );
    });

    act(() => {
      tree!.root
        .findAllByProps({ accessibilityLabel: '장소 일정에 넣기' })[0]
        .props.onAccessibilityAction({
          nativeEvent: { actionName: 'activate' },
        });
    });

    expect(onPressPlace).toHaveBeenCalledWith(
      expect.objectContaining({ name: '장소' }),
    );
    act(() => tree!.unmount());
  });

  it('검색 탭에서 새 키워드 검색 API 결과를 장소 카드로 보여준다', async () => {
    mockSearchPlacesByKeyword.mockResolvedValue({
      places: [
        {
          placeId: '2932888',
          name: '전주콩나물해장국',
          categoryId: 2,
          formatted_address: '서울특별시 종로구 자하문로 3',
          rating: 0,
          xLocation: 126.97,
          yLocation: 37.58,
          photoUrl: '',
          iconUrl: '',
        },
      ],
      totalCount: 1,
      page: 1,
      size: 20,
      hasNext: false,
    });
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <PlaceRecommendationList travelId={1} onAddPlace={jest.fn()} />,
      );
    });

    const searchTab = tree.root
      .findAllByType(TouchableOpacity)
      .find(button =>
        button.findAllByType(Text).some(text => text.props.children === '검색'),
      );
    act(() => searchTab!.props.onPress());
    act(() =>
      tree.root
        .findByProps({ accessibilityLabel: '장소 검색어' })
        .props.onChangeText('콩나물'),
    );
    await act(async () => {
      tree.root
        .findByProps({ accessibilityLabel: '장소 검색어' })
        .props.onSubmitEditing();
    });

    expect(mockSearchPlacesByKeyword).toHaveBeenCalledWith('콩나물');
    expect(
      tree.root.findAllByType(Text).some(text => text.props.children === '전주콩나물해장국'),
    ).toBe(true);
    act(() => tree.unmount());
  });

  const openSearch = () => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <PlaceRecommendationList
          travelId={1}
          onAddPlace={jest.fn()}
          selectedTab="검색"
          hideTabs
        />,
      );
    });
    return tree;
  };
  const shown = (tree: renderer.ReactTestRenderer) =>
    tree.root.findAllByType(Text).map(node => node.props.children);
  const type = (tree: renderer.ReactTestRenderer, text: string) =>
    act(() =>
      tree.root
        .findByProps({ accessibilityLabel: '장소 검색어' })
        .props.onChangeText(text),
    );
  const search = (tree: renderer.ReactTestRenderer) =>
    act(async () => {
      tree.root
        .findByProps({ accessibilityLabel: '장소 검색어' })
        .props.onSubmitEditing();
    });

  it('찾아보기 전에는 없다고 하지 않고, 찾은 뒤에만 알린다', async () => {
    mockSearchPlacesByKeyword.mockResolvedValue({ places: [] });
    const tree = openSearch();
    type(tree, '성');
    expect(shown(tree)).toContain('두 글자 이상 입력해 주세요.');
    type(tree, '성산일추봉');
    expect(shown(tree)).not.toContain('찾는 장소가 없어요');
    expect(shown(tree)).toContain('키보드의 검색을 눌러 주세요.');

    await search(tree);
    expect(shown(tree)).toContain('찾는 장소가 없어요');
    expect(shown(tree)).toContain('직접 추가하기');
    act(() => tree.unmount());
  });

  it('초점이 남은 입력칸을 다시 눌러도 시트를 올리라고 알린다', () => {
    const onInputFocus = jest.fn();
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <PlaceRecommendationList
          travelId={1}
          onAddPlace={jest.fn()}
          selectedTab="검색"
          hideTabs
          onInputFocus={onInputFocus}
        />,
      );
    });
    const input = tree.root.findByProps({ accessibilityLabel: '장소 검색어' });
    act(() => input.props.onFocus());
    act(() => input.props.onPressIn());
    expect(onInputFocus).toHaveBeenCalledTimes(2);
    act(() => tree.unmount());
  });

  it('불러오는 중에 지우면 늦게 온 결과를 보이지 않는다', async () => {
    let finish!: (value: unknown) => void;
    mockSearchPlacesByKeyword.mockReturnValue(
      new Promise(resolve => {
        finish = resolve;
      }),
    );
    const tree = openSearch();
    type(tree, '성산');
    await search(tree);
    act(() => {
      tree.root
        .findAll(
          node =>
            node.props.accessibilityLabel === '입력 지우기' &&
            !!node.props.onPress,
        )[0]
        .props.onPress();
    });
    await act(async () => finish({ places: [{ placeId: 'x', name: '성산일출봉' }] }));
    expect(shown(tree)).not.toContain('성산일출봉');
    act(() => tree.unmount());
  });

  it('검색에 실패하면 다시 시도를 보여 준다', async () => {
    mockSearchPlacesByKeyword.mockRejectedValue(new Error('network'));
    const tree = openSearch();
    type(tree, '성산');
    await search(tree);
    expect(shown(tree)).toContain('장소를 불러오지 못했어요');
    expect(shown(tree)).toContain('다시 시도');
    act(() => tree.unmount());
  });

  it('추천을 받지 못하면 없다고 하지 않고 다시 시도를 보여 준다', () => {
    mockHasError = true;
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <PlaceRecommendationList
          travelId={3}
          onAddPlace={jest.fn()}
          selectedTab="식당"
          hideTabs
        />,
      );
    });
    mockHasError = false;
    expect(shown(tree)).toContain('장소를 불러오지 못했어요');
    expect(shown(tree)).not.toContain('추천할 식당이 없어요');
    act(() =>
      tree.root
        .findAll(
          node =>
            node.props.accessibilityLabel === '다시 시도' &&
            !!node.props.onPress,
        )[0]
        .props.onPress(),
    );
    expect(mockFetchAll).toHaveBeenCalledWith(3, true);
    act(() => tree.unmount());
  });

  it('검색 결과를 이어 받고, 실패하면 누를 때만 다시 받는다', async () => {
    const found = (id: string) => ({ placeId: id, name: id, rating: 0 });
    mockSearchPlacesByKeyword.mockReset();
    mockSearchPlacesByKeyword.mockResolvedValueOnce({
      places: [found('가'), found('나')],
      hasNext: true,
    });
    const tree = openSearch();
    type(tree, '성산');
    await search(tree);
    const reachEnd = () =>
      act(async () => tree.root.findByType(FlatList).props.onEndReached());

    mockSearchPlacesByKeyword.mockRejectedValueOnce(new Error('network'));
    await reachEnd();
    await reachEnd();
    expect(mockSearchPlacesByKeyword).toHaveBeenCalledTimes(2);
    expect(shown(tree)).toContain('더 불러오기');

    mockSearchPlacesByKeyword.mockResolvedValueOnce({
      places: [found('나'), found('다')],
      hasNext: false,
    });
    await act(async () =>
      tree.root
        .findAllByType(TouchableOpacity)
        .find(button =>
          button
            .findAllByType(Text)
            .some(text => text.props.children === '더 불러오기'),
        )!
        .props.onPress(),
    );
    expect(mockSearchPlacesByKeyword).toHaveBeenLastCalledWith('성산', 2);
    expect(
      tree.root
        .findByType(FlatList)
        .props.data.map((item: { placeId: string }) => item.placeId),
    ).toEqual(['가', '나', '다']);
    expect(shown(tree)).not.toContain('더 불러오기');
    act(() => tree.unmount());
  });

  it('직접 추가도 목록의 장소를 누를 때처럼 시트를 접는 길로 넘긴다', () => {
    const onAddPlace = jest.fn();
    const onPressPlace = jest.fn();
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <PlaceRecommendationList
          travelId={1}
          onAddPlace={onAddPlace}
          onPressPlace={onPressPlace}
          selectedTab="직접 추가"
          hideTabs
        />,
      );
    });
    const input = tree.root.findAll(
      n => !!n.props.onChangeText && !!n.props.onSubmitEditing,
    )[0];
    act(() => input.props.onChangeText('우리 집'));
    act(() =>
      tree.root
        .findAll(n => !!n.props.onChangeText && !!n.props.onSubmitEditing)[0]
        .props.onSubmitEditing(),
    );
    expect(onPressPlace).toHaveBeenCalledWith(
      expect.objectContaining({ name: '우리 집' }),
    );
    expect(onAddPlace).not.toHaveBeenCalled();
    act(() => tree.unmount());
  });
});
