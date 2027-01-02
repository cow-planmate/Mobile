import React, {
  useState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { hapticTick } from '../../../utils/haptics';
import FallbackImage from '../../../components/common/FallbackImage';
import { toSecureImageUrl } from '../../../utils/imageUrl';
import {
  View,
  Text,
  TextInput,
  FlatList,
  ScrollView,
  StyleSheet,
  Modal,
  RefreshControl,
} from 'react-native';
import Touch from '../../../components/ui/Touch';
import { Spinner } from '../../../components/common/LoadingSpinner';
import { Bone, EmptyState, Skeleton } from '../../../components/ui';
import X from 'lucide-react-native/dist/esm/icons/x';
import ExternalLink from 'lucide-react-native/dist/esm/icons/external-link';
import Search from 'lucide-react-native/dist/esm/icons/search';
import ImageIcon from 'lucide-react-native/dist/esm/icons/image';
import InfoIcon from 'lucide-react-native/dist/esm/icons/info';
import { Place } from './TimelineItem';
import KakaoMapView from './KakaoMapView';
import {
  SHEET_ACTION_WIDTH,
  SHEET_ROW_PADDING,
} from './editor/editorConstants';
import { usePlaces } from '../contexts/PlacesContext';
import { PlaceVO, searchPlacesByKeyword } from '../../../api/trips';
import type { PlaceDetailTarget } from './PlaceDetailSheet';
import { normalizeCategoryId } from '../utils/placeCategory';
import { buildNaverMapUrl } from '../../../utils/naverMapLink';
import { openExternalUrl } from '../../../utils/externalLink';
import { normalize } from '../../../utils/normalize';
const FONTS = {
  regular: 'Pretendard-Regular',
  medium: 'Pretendard-Medium',
  semibold: 'Pretendard-SemiBold',
  bold: 'Pretendard-Bold',
};

const getCategoryType = (
  id: number,
): '관광지' | '숙소' | '식당' | '직접 추가' | '검색' | '기타' => {
  if ([0, 12, 14, 15, 28].includes(id)) return '관광지';
  if (id === 1 || id === 32) return '숙소';
  if (id === 2 || id === 39) return '식당';
  if (id === 3) return '직접 추가';
  if (id === 4) return '검색';
  return '기타';
};

type PlaceTab = '관광지' | '숙소' | '식당' | '직접 추가' | '검색';

const TAB_TO_PLACES_FIELD: Partial<
  Record<PlaceTab, 'tour' | 'lodging' | 'restaurant'>
> = {
  관광지: 'tour',
  숙소: 'lodging',
  식당: 'restaurant',
};

/** 입력칸 오른쪽 끝의 지우기. */
function ClearButton({ onPress }: { onPress: () => void }) {
  return (
    <Touch
      style={plStyles.clearButton}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="입력 지우기"
    >
      <X size={normalize(18)} color={'#4B5563'} strokeWidth={2} />
    </Touch>
  );
}

/** 목록을 처음 불러오는 동안 보여 줄 자리. 장소 줄과 같은 크기로 짠다. */
function PlaceRowsSkeleton() {
  return (
    <Skeleton label="장소를 불러오는 중" delayMs={0}>
      {[0, 1, 2, 3].map(row => (
        <View key={row} style={plStyles.placeCard}>
          <Bone width={normalize(53)} height={normalize(53)} radius={normalize(11)} />
          <View style={plStyles.boneTexts}>
            <Bone width="52%" height={normalize(15)} />
            <Bone width="78%" height={normalize(12)} />
          </View>
        </View>
      ))}
    </Skeleton>
  );
}

function placeVOToPlace(
  p: PlaceVO,
  tabOverride?: string,
): Omit<Place, 'startTime' | 'endTime'> {
  const type = tabOverride
    ? (tabOverride as Place['type'])
    : getCategoryType(p.categoryId);
  return {
    id: p.placeId,
    placeRefId: p.placeId,
    categoryId: normalizeCategoryId(p.categoryId, type),
    name: p.name,
    type,
    address: p.formatted_address,
    rating: p.rating,
    imageUrl: toSecureImageUrl(p.photoUrl || p.iconUrl),
    latitude: p.yLocation ?? p.ylocation ?? 0,
    longitude: p.xLocation ?? p.xlocation ?? 0,
    contentTypeId: p.contentTypeId || '',
    copyrightDivCd: p.copyrightDivCd || '',
  };
}

const PlaceImage = React.memo(
  ({ photoUrl, iconUrl }: { photoUrl?: string; iconUrl?: string }) => {
    // 사진이 없는 자리임을 그림 아이콘으로 알린다.
    const initials = (
      <View style={[plStyles.placeImage, plStyles.placeholderImage]}>
        <ImageIcon size={normalize(22)} color={'#9CA3AF'} strokeWidth={1.6} />
      </View>
    );

    // 사진 → 아이콘 → 그림 아이콘 3단계. 중첩해야 아이콘까지 실패했을 때도
    // 이니셜로 내려간다 — 플래그 하나로는 2단째 실패를 잡지 못했다.
    return (
      <FallbackImage
        uri={toSecureImageUrl(photoUrl)}
        style={plStyles.placeImage}
        fallback={
          <FallbackImage
            uri={toSecureImageUrl(iconUrl)}
            style={plStyles.placeImage}
            fallback={initials}
          />
        }
      />
    );
  },
);

const PlaceMapModal = React.memo(
  ({
    visible,
    place,
    onClose,
  }: {
    visible: boolean;
    place: PlaceVO | null;
    onClose: () => void;
  }) => {
    if (!place) return null;

    const lat = place.yLocation ?? place.ylocation ?? 0;
    const lng = place.xLocation ?? place.xlocation ?? 0;

    if (lat === 0 && lng === 0) return null;

    const mapPlaces = [
      {
        id: place.placeId,
        name: place.name,
        address: place.formatted_address,
        latitude: lat,
        longitude: lng,
      },
    ];

    return (
      <Modal
        visible={visible}
        animationType="slide"
        transparent={false}
        onRequestClose={onClose}
      >
        <View style={plStyles.mapModalContainer}>
          <View style={plStyles.mapModalHeader}>
            <Text style={plStyles.mapModalTitle} numberOfLines={1}>
              {place.name}
            </Text>
            <Touch
              onPress={onClose}
              style={plStyles.mapModalClose}
              accessibilityRole="button"
              accessibilityLabel="닫기"
              hitSlop={8}
            >
              <X size={normalize(16)} color={'#646B78'} strokeWidth={1.5} />
            </Touch>
          </View>
          <KakaoMapView places={mapPlaces} style={plStyles.mapModalMap} />
        </View>
      </Modal>
    );
  },
);

export type { PlaceTab };

/** 갈래 순서. 시트 손잡이가 같은 줄을 그리므로 한 곳에서 내보낸다. */
export const PLACE_TABS: PlaceTab[] = [
  '관광지',
  '숙소',
  '식당',
  '직접 추가',
  '검색',
];

/** 꾹 누른 것으로 치는 시간. 스크롤을 시작하려던 손가락을 뺏지 않을 만큼은 길어야 한다. */
export const PLACE_PICK_UP_MS = 350;

/**
 * 꾹 눌러 집는 장소 한 줄.
 *
 * 짧게 누르면 아래에서 기다리는 카드가 되고, 0.35초 누르면 집힌다. 집힌 뒤로는 손가락의 화면 좌표를
 * 그대로 넘겨, 어디에 놓을지는 시간표를 아는 쪽에서 계산한다.
 */
const PickUpPlaceRow = React.memo(function PickUpPlaceRow({
  place,
  children,
  onPress,
  onPickUp,
  onDrag,
  onDrop,
  onCancel,
}: {
  place: Omit<Place, 'startTime' | 'endTime'>;
  children: React.ReactNode;
  onPress?: (place: Omit<Place, 'startTime' | 'endTime'>) => void;
  onPickUp: (
    place: Omit<Place, 'startTime' | 'endTime'>,
    absoluteY: number,
    absoluteX: number,
  ) => void;
  onDrag?: (absoluteY: number, absoluteX: number) => void;
  onDrop?: (absoluteY: number, absoluteX: number) => void;
  onCancel?: () => void;
}) {
  const [held, setHeld] = useState(false);
  // 누르는 0.35초 동안 아무 일도 없으면 고장 난 것처럼 느껴진다.
  // 링이나 아이콘 대신 행이 서서히 눌리는 것으로 시간이 흐르는 걸 보여준다.
  const pressScale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value }],
  }));

  // 끄는 도중 제스처 객체가 새로 만들어지면 RNGH가 진행 중인 제스처를 취소한다.
  // 집는 순간 부모가 상태를 바꾸며 콜백 신원이 바뀌므로, 최신 값은 ref로만 읽고
  // 제스처는 한 번 만든 것을 끝까지 쓴다.
  const latest = useRef({ place, onPress, onPickUp, onDrag, onDrop, onCancel });
  latest.current = { place, onPress, onPickUp, onDrag, onDrop, onCancel };

  const gesture = useMemo(() => {
    // runOnJS(true)로 두면 핸들러가 JS 스레드에서 돌아 worklet 제약을 받지 않는다.
    const pan = Gesture.Pan()
      .runOnJS(true)
      .activateAfterLongPress(PLACE_PICK_UP_MS)
      .onBegin(() => {
        pressScale.value = withTiming(0.965, { duration: PLACE_PICK_UP_MS });
      })
      .onStart(e => {
        pressScale.value = withTiming(1, { duration: 120 });
        hapticTick();
        setHeld(true);
        latest.current.onPickUp(latest.current.place, e.absoluteY, e.absoluteX);
      })
      .onUpdate(e => {
        latest.current.onDrag?.(e.absoluteY, e.absoluteX);
      })
      .onEnd(e => {
        latest.current.onDrop?.(e.absoluteY, e.absoluteX);
      })
      .onFinalize((_e, success) => {
        pressScale.value = withTiming(1, { duration: 120 });
        setHeld(false);
        if (!success) latest.current.onCancel?.();
      });

    const tap = Gesture.Tap()
      .runOnJS(true)
      .onEnd(() => latest.current.onPress?.(latest.current.place));

    return Gesture.Exclusive(pan, tap);
  }, [pressScale]);

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        style={[plStyles.placeCard, pressStyle, held && plStyles.placeCardHeld]}
      >
        {children}
      </Animated.View>
    </GestureDetector>
  );
});

interface PlaceRecommendationListProps {
  destination?: string;

  travelId: number | null;
  onAddPlace: (place: Omit<Place, 'startTime' | 'endTime'>) => void;

  /** 갈래 탭을 바깥(시트 손잡이)에서 그릴 때 쓴다. 주면 목록은 탭을 그리지 않는다. */
  selectedTab?: PlaceTab;
  onSelectTab?: (tab: PlaceTab) => void;
  hideTabs?: boolean;

  /** 짧게 누르기 — 시트를 접고 그 장소를 끌어 놓을 카드로 세운다 */
  onPressPlace?: (place: Omit<Place, 'startTime' | 'endTime'>) => void;
  /**
   * 꾹 눌러 집기 — 이후 onDragPlace/onDropPlace가 화면 좌표로 이어진다.
   *
   * 세로가 먼저다. 놓일 자리를 정하는 건 세로뿐이고, 가로는 손끝에 들린
   * 카드가 손을 따라가는 데에만 쓴다.
   */
  onPickUpPlace?: (
    place: Omit<Place, 'startTime' | 'endTime'>,
    absoluteY: number,
    absoluteX: number,
  ) => void;
  onDragPlace?: (absoluteY: number, absoluteX: number) => void;
  onDropPlace?: (absoluteY: number, absoluteX: number) => void;
  onCancelPickUp?: () => void;
  /** 검색·직접 추가 입력칸을 눌렀을 때. 자판에 가리지 않게 시트를 올리는 데 쓴다. */
  onInputFocus?: () => void;
  /** 검색을 시작할 때. 자판이 내려가도 시트를 올려 둔 채 결과를 보여 주는 데 쓴다. */
  onSearch?: () => void;
  /** ⓘ를 눌렀을 때. 주지 않으면 단추 자체를 그리지 않는다. */
  onShowDetail?: (target: PlaceDetailTarget) => void;
}

export default function PlaceRecommendationList({
  destination,
  travelId,
  onAddPlace,
  selectedTab: controlledTab,
  onSelectTab,
  hideTabs = false,
  onPressPlace,
  onPickUpPlace,
  onDragPlace,
  onDropPlace,
  onCancelPickUp,
  onInputFocus,
  onSearch,
  onShowDetail,
}: PlaceRecommendationListProps) {
  const {
    tour,
    lodging,
    restaurant,
    tourHasNext,
    lodgingHasNext,
    restaurantHasNext,
    isLoading,
    hasError,
    loadMorePlaces,
    fetchAllRecommendations,
    isPetFriendly,
    setPetFriendly,
  } = usePlaces();

  const [innerTab, setInnerTab] = useState<PlaceTab>('관광지');
  // 시트 손잡이가 탭을 그릴 때는 바깥이 값을 쥔다. 아니면 예전처럼 스스로 쥔다.
  const selectedTab = controlledTab ?? innerTab;
  const setSelectedTab = useCallback(
    (tab: PlaceTab) => (onSelectTab ? onSelectTab(tab) : setInnerTab(tab)),
    [onSelectTab],
  );
  const [customPlaceName, setCustomPlaceName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PlaceVO[]>([]);
  const [isSearchLoading, setSearchLoading] = useState(false);
  const [hasSearchError, setHasSearchError] = useState(false);
  // 실제로 찾아본 말. 입력하는 도중에 '없어요'가 먼저 뜨지 않게 한다.
  const [searchedQuery, setSearchedQuery] = useState('');
  // 지우거나 다시 찾으면 올라간다. 늦게 온 예전 결과를 가려내는 데 쓴다.
  const searchSeqRef = useRef(0);
  const [searchPage, setSearchPage] = useState(1);
  const [searchHasNext, setSearchHasNext] = useState(false);
  const [isSearchingMore, setSearchingMore] = useState(false);
  // 이어 받다 실패하면 스크롤로는 되풀이하지 않고 '더 불러오기'를 기다린다.
  const searchMoreFailedRef = useRef(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    setPetFriendly(false);
  }, [setPetFriendly]);

  const handleRefresh = useCallback(async () => {
    if (!travelId || isRefreshing) return;
    setIsRefreshing(true);
    try {
      await fetchAllRecommendations(travelId, true);
    } finally {
      setIsRefreshing(false);
    }
  }, [travelId, isRefreshing, fetchAllRecommendations]);

  const handleDirectAdd = useCallback(() => {
    const trimmedName = customPlaceName.trim();

    if (!trimmedName) {
      return;
    }

    const placeId = `custom_${Date.now()}`;
    // 목록의 장소를 누를 때처럼 시트를 접고 끌어 놓을 카드로 세운다.
    (onPressPlace ?? onAddPlace)({
      id: placeId,
      placeRefId: placeId,
      name: trimmedName,
      type: '직접 추가',
      categoryId: 3,
      address: destination ?? '',
      rating: 0,
      imageUrl: '',
      latitude: 0,
      longitude: 0,
    });
    setCustomPlaceName('');
  }, [customPlaceName, destination, onAddPlace, onPressPlace]);

  const handleKeywordSearch = useCallback(async () => {
    const query = searchQuery.trim();
    if (query.length < 2 || isSearchLoading) return;

    const seq = ++searchSeqRef.current;
    const isStale = () => seq !== searchSeqRef.current;
    onSearch?.();
    setSearchResults([]);
    setSearchPage(1);
    setSearchHasNext(false);
    setSearchingMore(false);
    searchMoreFailedRef.current = false;
    setSearchLoading(true);
    setHasSearchError(false);
    try {
      const response = await searchPlacesByKeyword(query);
      if (isStale()) return;
      setSearchResults(response.places);
      setSearchHasNext(!!response.hasNext);
    } catch {
      if (isStale()) return;
      setSearchResults([]);
      setHasSearchError(true);
    } finally {
      if (!isStale()) {
        setSearchedQuery(query);
        setSearchLoading(false);
      }
    }
  }, [isSearchLoading, searchQuery, onSearch]);

  const handleLoadMoreSearch = useCallback(async () => {
    if (!searchHasNext || isSearchingMore) return;
    const seq = searchSeqRef.current;
    const isStale = () => seq !== searchSeqRef.current;
    const nextPage = searchPage + 1;
    searchMoreFailedRef.current = false;
    setSearchingMore(true);
    try {
      const response = await searchPlacesByKeyword(searchedQuery, nextPage);
      if (isStale()) return;
      setSearchResults(prev => {
        const shownIds = new Set(prev.map(item => item.placeId));
        return [
          ...prev,
          ...response.places.filter(item => !shownIds.has(item.placeId)),
        ];
      });
      setSearchPage(nextPage);
      setSearchHasNext(!!response.hasNext);
    } catch {
      if (!isStale()) searchMoreFailedRef.current = true;
    } finally {
      if (!isStale()) setSearchingMore(false);
    }
  }, [isSearchingMore, searchHasNext, searchPage, searchedQuery]);

  const handleClearSearch = useCallback(() => {
    searchSeqRef.current += 1;
    setSearchHasNext(false);
    setSearchingMore(false);
    setSearchLoading(false);
    setSearchQuery('');
    setSearchedQuery('');
    setSearchResults([]);
    setHasSearchError(false);
  }, []);

  const getTabData = (): PlaceVO[] => {
    let rawData: PlaceVO[] = [];
    switch (selectedTab) {
      case '관광지':
        rawData = tour;
        break;
      case '숙소':
        rawData = lodging;
        break;
      case '식당':
        rawData = restaurant;
        break;
      case '검색':
        rawData = searchResults;
        break;
      default:
        rawData = [];
    }

    if (isPetFriendly) {
      const keywords = [
        '반려',
        '애견',
        '동반',
        '펫',
        'pet',
        'dog',
        '동물',
        '카페',
        '펜션',
        '공원',
        '해수욕장',
        '캠핑',
      ];
      return rawData.filter(item => {
        const name = item.name || '';
        const address = item.formatted_address || '';
        return keywords.some(
          keyword =>
            name.toLowerCase().includes(keyword) ||
            address.toLowerCase().includes(keyword),
        );
      });
    }
    return rawData;
  };

  const checkHasMoreData = (): boolean => {
    switch (selectedTab) {
      case '관광지':
        return tourHasNext;
      case '숙소':
        return lodgingHasNext;
      case '식당':
        return restaurantHasNext;
      case '검색':
        return searchHasNext;
      default:
        return false;
    }
  };

  const tabData = getTabData();
  const hasMoreData = checkHasMoreData();
  const isLoadingMore = selectedTab === '검색' ? isSearchingMore : isLoading;

  const handleLoadMore = useCallback(() => {
    if (selectedTab === '검색') {
      void handleLoadMoreSearch();
      return;
    }
    if (!hasMoreData || isLoading) return;
    const field = TAB_TO_PLACES_FIELD[selectedTab];
    if (!field) return;
    loadMorePlaces(field);
  }, [
    handleLoadMoreSearch,
    hasMoreData,
    isLoading,
    loadMorePlaces,
    selectedTab,
  ]);

  const handleEndReached = useCallback(() => {
    if (selectedTab === '검색' && searchMoreFailedRef.current) return;
    handleLoadMore();
  }, [handleLoadMore, selectedTab]);

  const [mapPlace, setMapPlace] = useState<PlaceVO | null>(null);
  const [isMapVisible, setMapVisible] = useState(false);

  const handleCloseMap = useCallback(() => {
    setMapVisible(false);
    setMapPlace(null);
  }, []);

  const handleOpenNaverMap = useCallback((item: PlaceVO) => {
    const url = buildNaverMapUrl({
      name: item.name,
      address: item.formatted_address,
    });
    if (url) openExternalUrl(url);
  }, []);

  // 집힌 뒤 손가락을 움직이면 목록의 스크롤이 제스처를 가로채 끌기가 끝나버린다.
  // 집는 순간에는 아직 움직이기 전이라, 그때 스크롤을 잠그면 뺏기지 않는다.
  const [isDraggingPlace, setIsDraggingPlace] = useState(false);

  const beginDrag = useCallback(
    (
      place: Omit<Place, 'startTime' | 'endTime'>,
      absoluteY: number,
      absoluteX: number,
    ) => {
      setIsDraggingPlace(true);
      onPickUpPlace?.(place, absoluteY, absoluteX);
    },
    [onPickUpPlace],
  );

  const endDrag = useCallback(
    (absoluteY: number, absoluteX: number) => {
      setIsDraggingPlace(false);
      onDropPlace?.(absoluteY, absoluteX);
    },
    [onDropPlace],
  );

  const abortDrag = useCallback(() => {
    setIsDraggingPlace(false);
    onCancelPickUp?.();
  }, [onCancelPickUp]);

  const renderPlaceBody = useCallback(
    (item: PlaceVO) => (
      <>
        <PlaceImage photoUrl={item.photoUrl} iconUrl={item.iconUrl} />

        {/* 꾹 눌러 집는 줄은 손짓으로만 눌려서, 화면 읽기에서도 누를 수 있게 동작을 따로 단다. */}
        <View
          style={plStyles.placeInfo}
          {...(onPickUpPlace && onPressPlace
            ? {
                accessible: true,
                // 없으면 화면 읽기로 짚을 때 시트 뒤에 가려진 시간표 블록이 대신 잡힌다.
                focusable: true,
                accessibilityRole: 'button' as const,
                accessibilityLabel: [
                  `${item.name} 일정에 넣기`,
                  item.formatted_address,
                ]
                  .filter(Boolean)
                  .join(', '),
                accessibilityActions: [{ name: 'activate' }],
                onAccessibilityAction: () =>
                  onPressPlace(
                    placeVOToPlace(item, getCategoryType(item.categoryId)),
                  ),
              }
            : null)}
        >
          <Text style={plStyles.placeName} numberOfLines={1}>
            {item.name}
          </Text>
          <View style={plStyles.metaRow}>
            {item.rating > 0 && (
              <View style={plStyles.ratingContainer}>
                <Text style={plStyles.starIcon}>★</Text>
                <Text style={plStyles.ratingText}>{item.rating}</Text>
              </View>
            )}
            <Text style={plStyles.addressText} numberOfLines={1}>
              {item.formatted_address}
            </Text>
          </View>
        </View>

        <View style={plStyles.actionGroup}>
          {!!onShowDetail && (
            <Touch
              style={plStyles.mapButton}
              onPress={e => {
                e.stopPropagation?.();
                onShowDetail({
                  contentId: String(item.placeId),
                  name: item.name,
                  address: item.formatted_address,
                  onAdd: () =>
                    (onPressPlace ?? onAddPlace)(
                      placeVOToPlace(item, getCategoryType(item.categoryId)),
                    ),
                });
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel={`${item.name} 상세 정보 보기`}
            >
              <InfoIcon size={normalize(20)} color={'#4B5563'} strokeWidth={1.8} />
              <Text style={plStyles.mapButtonText}>상세</Text>
            </Touch>
          )}
          <Touch
            style={plStyles.mapButton}
            onPress={e => {
              e.stopPropagation?.();
              handleOpenNaverMap(item);
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={`${item.name} 지도에서 보기`}
          >
            <ExternalLink size={normalize(20)} color={'#4B5563'} strokeWidth={1.8} />
            <Text style={plStyles.mapButtonText}>지도</Text>
          </Touch>
        </View>
      </>
    ),
    [
      handleOpenNaverMap,
      onAddPlace,
      onPickUpPlace,
      onPressPlace,
      onShowDetail,
    ],
  );

  const renderPlaceItem = useCallback(
    ({ item }: { item: PlaceVO }) => {
      const place = placeVOToPlace(item, getCategoryType(item.categoryId));

      // 꾹 누르기를 쓰지 않는 자리에서는 예전처럼 누르면 바로 담긴다.
      if (!onPickUpPlace) {
        return (
          <Touch
            accessibilityRole="button"
            accessibilityLabel={`${item.name} 일정에 추가`}
            style={plStyles.placeCard}
            onPress={() => onAddPlace(place)}
          >
            {renderPlaceBody(item)}
          </Touch>
        );
      }

      return (
        <PickUpPlaceRow
          place={place}
          onPress={onPressPlace}
          onPickUp={beginDrag}
          onDrag={onDragPlace}
          onDrop={endDrag}
          onCancel={abortDrag}
        >
          {renderPlaceBody(item)}
        </PickUpPlaceRow>
      );
    },
    [
      onAddPlace,
      onPressPlace,
      onPickUpPlace,
      onDragPlace,
      beginDrag,
      endDrag,
      abortDrag,
      renderPlaceBody,
    ],
  );

  const renderFooter = useCallback(() => {
    // 처음 불러올 때는 목록 자리에 뼈대가 있으므로 이어 불러올 때만 돌린다.
    if (isLoadingMore && tabData.length > 0) {
      return (
        <View style={plStyles.footerLoading}>
          <Spinner color={'#1344FF'} />
        </View>
      );
    }
    if (hasMoreData) {
      return (
        <Touch
          accessibilityRole="button"
          style={plStyles.loadMoreButton}
          onPress={handleLoadMore}
        >
          <Text style={plStyles.loadMoreText}>더 불러오기</Text>
        </Touch>
      );
    }
    return null;
  }, [isLoadingMore, tabData.length, hasMoreData, handleLoadMore]);

  const renderEmpty = useCallback(() => {
    if (selectedTab === '검색') {
      if (isSearchLoading) return <PlaceRowsSkeleton />;
      if (hasSearchError) {
        return (
          <EmptyState
            title="장소를 불러오지 못했어요"
            description="인터넷 연결을 확인하고 다시 시도해 주세요."
            actionLabel="다시 시도"
            onAction={() => void handleKeywordSearch()}
            style={plStyles.empty}
          />
        );
      }
      if (searchedQuery && searchedQuery === searchQuery.trim()) {
        return (
          <EmptyState
            title="찾는 장소가 없어요"
            description="다른 검색어로 찾거나 직접 넣어 보세요."
            actionLabel="직접 추가하기"
            onAction={() => setSelectedTab('직접 추가')}
            style={plStyles.empty}
          />
        );
      }
      return (
        <EmptyState
          title="장소 이름으로 찾아 보세요"
          description={
            searchQuery.trim().length < 2
              ? '두 글자 이상 입력해 주세요.'
              : '키보드의 검색을 눌러 주세요.'
          }
          style={plStyles.empty}
        />
      );
    }

    if (selectedTab === '직접 추가') {
      return (
        <EmptyState
          title="목록에 없는 장소를 넣어 보세요"
          description="추가한 뒤 시간표에 끌어다 놓아 주세요."
          style={plStyles.empty}
        />
      );
    }

    if (isLoading) return <PlaceRowsSkeleton />;

    if (hasError && travelId) {
      return (
        <EmptyState
          title="장소를 불러오지 못했어요"
          description="인터넷 연결을 확인하고 다시 시도해 주세요."
          actionLabel="다시 시도"
          onAction={() => void fetchAllRecommendations(travelId, true)}
          style={plStyles.empty}
        />
      );
    }

    const josa = selectedTab === '식당' ? '이' : '가';
    const objectJosa = selectedTab === '식당' ? '을' : '를';
    return (
      <EmptyState
        title={`추천할 ${selectedTab}${josa} 없어요`}
        description={`가고 싶은 ${selectedTab}${objectJosa} 직접 넣을 수 있어요.`}
        actionLabel="직접 추가하기"
        onAction={() => setSelectedTab('직접 추가')}
        style={plStyles.empty}
      />
    );
  }, [
    fetchAllRecommendations,
    hasError,
    travelId,
    isLoading,
    isSearchLoading,
    hasSearchError,
    searchedQuery,
    searchQuery,
    selectedTab,
    setSelectedTab,
    handleKeywordSearch,
  ]);

  const renderHeader = useCallback(() => {
    if (selectedTab === '검색') {
      return (
        <>
          <View style={plStyles.searchContainer}>
            <View style={plStyles.searchField}>
              <Search
                size={normalize(18)}
                color={'#646B78'}
                strokeWidth={2}
                style={plStyles.searchIcon}
              />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                onSubmitEditing={() => void handleKeywordSearch()}
                onFocus={onInputFocus}
                // 자판만 내린 칸은 초점이 남아 있어 다시 눌러도 onFocus가 오지 않는다.
                onPressIn={onInputFocus}
                placeholder="장소 이름을 입력하세요"
                placeholderTextColor={'#646B78'}
                returnKeyType="search"
                style={[
                  plStyles.searchInput,
                  plStyles.searchInputWithIcon,
                ]}
                autoCorrect={false}
                accessibilityLabel="장소 검색어"
              />
              {searchQuery ? (
                <ClearButton onPress={handleClearSearch} />
              ) : null}
            </View>
          </View>
          {searchResults.length > 0 && !!onPressPlace && (
            <Text style={plStyles.searchGuide}>
              장소를 골라 시간표에 끌어다 놓아요
            </Text>
          )}
        </>
      );
    }

    if (selectedTab === '직접 추가') {
      return (
        <View style={plStyles.searchContainer}>
          <View style={plStyles.searchField}>
            <TextInput
              value={customPlaceName}
              onChangeText={setCustomPlaceName}
              onSubmitEditing={handleDirectAdd}
              onFocus={onInputFocus}
              // 자판만 내린 칸은 초점이 남아 있어 다시 눌러도 onFocus가 오지 않는다.
              onPressIn={onInputFocus}
              placeholder="장소 이름을 입력하세요"
              placeholderTextColor={'#646B78'}
              returnKeyType="done"
              style={plStyles.searchInput}
              autoCorrect={false}
              accessibilityLabel="직접 추가할 장소 이름"
            />
            {customPlaceName ? (
              <ClearButton onPress={() => setCustomPlaceName('')} />
            ) : null}
          </View>
          <Touch
            style={[
              plStyles.searchActionButton,
              !customPlaceName.trim()
                ? plStyles.searchActionButtonDisabled
                : plStyles.searchActionButtonActive,
            ]}
            onPress={handleDirectAdd}
            disabled={!customPlaceName.trim()}
            accessibilityRole="button"
            accessibilityState={{ disabled: !customPlaceName.trim() }}
          >
            <Text
              style={[
                plStyles.searchActionButtonText,
                !customPlaceName.trim() &&
                  plStyles.searchActionButtonTextDisabled,
              ]}
            >
              추가
            </Text>
          </Touch>
        </View>
      );
    }

    return null;
  }, [
    selectedTab,
    customPlaceName,
    handleClearSearch,
    handleDirectAdd,
    handleKeywordSearch,
    searchQuery,
    searchResults.length,
    onPressPlace,
    onInputFocus,
  ]);

  return (
    <View style={plStyles.container}>
      {hideTabs ? null : (
        <View style={plStyles.tabWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={plStyles.tabContainer}
          >
            {PLACE_TABS.map(tab => {
              const isSelected = selectedTab === tab;
              return (
                <Touch
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isSelected }}
                  key={tab}
                  onPress={() => setSelectedTab(tab)}
                  style={[plStyles.tab, isSelected && plStyles.tabSelected]}
                >
                  <Text
                    style={[
                      plStyles.tabText,
                      isSelected && plStyles.tabTextSelected,
                    ]}
                  >
                    {tab}
                  </Text>
                </Touch>
              );
            })}
          </ScrollView>
        </View>
      )}

      <FlatList
        data={tabData}
        keyExtractor={(item, index) => `${item.placeId}_${index}`}
        renderItem={renderPlaceItem}
        ListEmptyComponent={renderEmpty()}
        ListHeaderComponent={renderHeader()}
        ListFooterComponent={renderFooter()}
        contentContainerStyle={plStyles.listContent}
        scrollEnabled={!isDraggingPlace}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={5}
        removeClippedSubviews={true}
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={['#1344FF']}
            tintColor={'#1344FF'}
          />
        }
      />

      <PlaceMapModal
        visible={isMapVisible}
        place={mapPlace}
        onClose={handleCloseMap}
      />
    </View>
  );
}

const plStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  // 시안: 갈래 탭은 알약. 고른 것은 검은 면에 흰 글자다.
  tabWrap: {
    backgroundColor: '#FFFFFF',
  },
  tabContainer: {
    flexDirection: 'row',
    gap: normalize(6),
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(10),
  },
  tab: {
    height: normalize(36),
    paddingHorizontal: normalize(14),
    borderRadius: normalize(18),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F3F5',
  },
  tabSelected: {
    backgroundColor: '#1A1A1A',
  },
  tabText: {
    fontSize: normalize(14),
    fontFamily: FONTS.semibold,
    color: '#4B5563',
  },
  tabTextSelected: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
  },
  listContent: {
    paddingBottom: normalize(20),
    flexGrow: 1,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SHEET_ROW_PADDING,
    paddingTop: normalize(4),
    paddingBottom: normalize(10),
    backgroundColor: '#FFFFFF',
    gap: normalize(8),
  },
  searchField: {
    flex: 1,
    height: normalize(44),
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: normalize(13),
  },
  searchIcon: { marginRight: normalize(8) },
  searchGuide: {
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(6),
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: FONTS.regular,
    color: '#4B5563',
  },
  clearButton: {
    width: normalize(44),
    height: normalize(44),
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 돋보기와 위아래 여백을 눌러도 입력되도록 칸을 왼쪽 끝과 위아래로 넓힌다.
  searchInputWithIcon: {
    marginLeft: -normalize(39),
    paddingLeft: normalize(39),
  },
  searchInput: {
    flex: 1,
    alignSelf: 'stretch',
    marginLeft: -normalize(13),
    paddingLeft: normalize(13),
    paddingVertical: 0,
    fontSize: normalize(15),
    color: '#1A1A1A',
    fontFamily: FONTS.regular,
  },
  searchActionButton: {
    minWidth: SHEET_ACTION_WIDTH,
    height: normalize(44),
    borderRadius: normalize(12),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: normalize(4),
  },
  searchActionButtonActive: {
    backgroundColor: '#1344FF',
  },
  searchActionButtonDisabled: {
    backgroundColor: '#E5E7EB',
  },
  searchActionButtonText: {
    color: '#FFFFFF',
    fontSize: normalize(15),
    fontFamily: FONTS.bold,
  },
  searchActionButtonTextDisabled: {
    color: '#4B5563',
  },
  boneTexts: {
    flex: 1,
    marginLeft: normalize(12),
    gap: normalize(8),
  },
  placeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: normalize(16),
    paddingVertical: normalize(8),
    backgroundColor: '#FFFFFF',
  },
  // 집힌 동안은 원래 자리를 흐리게 둔다. 손끝을 따라다니는 쪽이 진짜다.
  placeCardHeld: {
    opacity: 0.35,
  },
  placeImage: {
    width: normalize(56),
    height: normalize(56),
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
  },
  placeholderImage: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeInfo: {
    flex: 1,
    marginLeft: normalize(12),
    justifyContent: 'center',
    gap: normalize(2),
  },
  placeName: {
    fontSize: normalize(16),
    fontFamily: FONTS.semibold,
    color: '#1A1A1A',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(2),
  },
  starIcon: {
    color: '#4B5563',
    fontSize: normalize(13),
  },
  ratingText: {
    fontSize: normalize(13),
    color: '#4B5563',
    fontFamily: FONTS.semibold,
  },
  addressText: {
    flex: 1,
    fontSize: normalize(13),
    color: '#4B5563',
    fontFamily: FONTS.regular,
  },
  actionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(2),
    marginRight: normalize(-8),
  },
  // 테두리 없이 아이콘만 둔다. 행마다 반복되는 버튼이라 조용해야 장소 이름이 먼저 읽힌다.
  // 아이콘 아래에 글자를 붙여 눌렀을 때 무엇이 열리는지 알린다.
  mapButton: {
    minWidth: normalize(44),
    height: normalize(48),
    gap: normalize(2),
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapButtonText: {
    fontSize: normalize(12),
    lineHeight: normalize(16),
    fontFamily: FONTS.medium,
    color: '#4B5563',
  },
  mapModalContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  mapModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: normalize(16),
    paddingVertical: normalize(14),
    paddingTop: normalize(50),
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  mapModalTitle: {
    flex: 1,
    fontSize: normalize(17),
    fontFamily: FONTS.semibold,
    color: '#1A1A1A',
    marginRight: normalize(12),
  },
  mapModalClose: {
    width: normalize(32),
    height: normalize(32),
    borderRadius: normalize(16),
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapModalMap: {
    flex: 1,
  },
  footerLoading: {
    paddingVertical: normalize(20),
    alignItems: 'center',
  },
  loadMoreButton: {
    marginHorizontal: normalize(16),
    marginTop: normalize(6),
    marginBottom: normalize(12),
    height: normalize(44),
    justifyContent: 'center',
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
    alignItems: 'center',
  },
  loadMoreText: {
    fontSize: normalize(14),
    fontFamily: FONTS.bold,
    color: '#1A1A1A',
  },
  // 위에서부터 채운다. 가운데 정렬이면 시트가 낮을 때 글이 안 보인다.
  empty: {
    justifyContent: 'flex-start',
    paddingTop: normalize(16),
    paddingBottom: normalize(16),
    borderWidth: 0,
  },
  filterContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: normalize(16),
    paddingVertical: normalize(12),
    backgroundColor: '#F8F9FA',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  filterLabelRow: {
    flexDirection: 'column',
    gap: normalize(2),
  },
  filterLabelText: {
    fontSize: normalize(14),
    fontFamily: FONTS.semibold,
    color: '#1A1A1A',
  },
  filterSubText: {
    fontSize: normalize(12),
    fontFamily: FONTS.regular,
    color: '#646B78',
  },
  filterToggle: {
    width: normalize(44),
    height: normalize(24),
    borderRadius: normalize(12),
    padding: normalize(2),
    justifyContent: 'center',
  },
  filterToggleActive: {
    backgroundColor: '#10B981',
  },
  filterToggleInactive: {
    backgroundColor: '#D1D5DB',
  },
  filterToggleBall: {
    width: normalize(20),
    height: normalize(20),
    borderRadius: normalize(10),
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  filterToggleBallActive: {
    alignSelf: 'flex-end',
  },
  filterToggleBallInactive: {
    alignSelf: 'flex-start',
  },
});
