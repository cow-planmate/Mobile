import React, { useCallback } from 'react';
import FastImage, { ImageStyle } from 'react-native-fast-image';
import {
  View,
  Text,
  StyleSheet,
  RefreshControl,
  StyleProp,
  NativeScrollEvent,
  NativeSyntheticEvent,
  useWindowDimensions,
} from 'react-native';
import Touch from '../../../components/ui/Touch';
import { Spinner } from '../../../components/common/LoadingSpinner';
import { FlashList } from '@shopify/flash-list';
import Copy from 'lucide-react-native/dist/esm/icons/copy';
import MapPin from 'lucide-react-native/dist/esm/icons/map-pin';
import { EmptyState } from '../../../components/ui';
import FallbackImage from '../../../components/common/FallbackImage';
import { FeedListSkeleton } from './CommunitySkeletons';
import { normalize } from '../../../utils/normalize';
import {
  fitRoutePreview,
  restLabel,
  ROUTE_PREFIX,
} from '../utils/routePreview';

export interface TravelFeedItem {
  id: string;
  title: string;
  description: string;
  author: string;
  authorAvatar: string;
  thumbnailUrl: string;
  createdAt: string;
  likes: number;
  dislikes: number;
  comments: number;
  views: number;
  forks: number;
  location: string;
  duration: string;
  /** 첫날 코스. 목록 API가 placesByDay로 내려주는 값이다. */
  routePlaces: string[];
  /** 전체 장소 수. 첫날에서 잘린 나머지를 "외 N곳"으로 쓴다. */
  placeCount: number;
}

interface TravelFeedListProps {
  items: TravelFeedItem[];
  onItemPress?: (item: TravelFeedItem) => void;
  viewMode?: 'list' | 'grid';

  isLoading?: boolean;
  isError?: boolean;

  isLoadingMore?: boolean;
  isRefreshing?: boolean;

  isFiltered?: boolean;
  /** 검색어를 넣어 찾은 결과인지. 결과가 없을 때 안내를 가른다. */
  isSearched?: boolean;
  onRefresh?: () => void;
  onLoadMore?: () => void;
  /** 목록이 굴러간 세로 거리. 화면이 여행기 쓰기 단추를 접는 데 쓴다. */
  onScrollOffset?: (offsetY: number) => void;
  /** 조건에 맞는 결과가 없을 때 '조건 지우기' 단추가 부른다. */
  onClearFilters?: () => void;
}

// 코스 줄 글자 크기와 카드 좌우 여백. 한 줄에 들어가는 폭을 어림하는 데 쓴다.
const ROUTE_FONT_SIZE = normalize(12);
const CARD_PADDING_X = normalize(16);

const FeedAvatar = ({ uri, name }: { uri: string; name: string }) => (
  <FallbackImage
    uri={uri}
    style={styles.avatar}
    priority={FastImage.priority.low}
    fallback={
      <View style={[styles.avatar, styles.avatarFallback]}>
        <Text style={styles.avatarFallbackText}>{(name || '?').charAt(0)}</Text>
      </View>
    }
  />
);

// 사진이 올라오기 전에는 회색 바탕만 보인다. 카드마다 로딩 표시를 돌리면 목록이 번쩍여 보여서 두지 않는다.
const FeedThumbnail = ({
  uri,
  style,
}: {
  uri: string;
  style: StyleProp<ImageStyle>;
}) => (
  <View style={[style, styles.thumbnailFrame]}>
    <FallbackImage
      uri={uri}
      style={StyleSheet.absoluteFillObject}
      fallback={
        <View
          style={[StyleSheet.absoluteFillObject, styles.thumbnailFallback]}
        />
      }
    />
  </View>
);

/** 지역과 기간. 제목 위에 작게 올린다. */
const FeedKicker = ({ item }: { item: TravelFeedItem }) => {
  const text = [item.location, item.duration].filter(Boolean).join(' · ');
  if (!text) return null;
  return (
    <Text style={styles.kicker} numberOfLines={1}>
      {text}
    </Text>
  );
};

/**
 * 첫날 코스 한 줄.
 *
 * 지도 앱도 블로그도 못 보여주는 정보라 목록에서 앞세울 값이다.
 * 상세를 따로 부르지 않아도 목록 응답에 이미 들어 있다.
 */
const FeedRoute = ({ item }: { item: TravelFeedItem }) => {
  const { width } = useWindowDimensions();
  if (item.routePlaces.length === 0) return null;

  // 두 줄에 "→ 외 N곳"까지 들어가는 만큼 장소를 채운다.
  const lineWidthEm = (width - CARD_PADDING_X * 2) / ROUTE_FONT_SIZE;
  const { shown, rest } = fitRoutePreview(
    item.routePlaces,
    item.placeCount,
    lineWidthEm,
  );

  return (
    <Text style={styles.route} numberOfLines={2}>
      <Text style={styles.routeDay}>{ROUTE_PREFIX}</Text>
      {shown.map((place, index) => (
        <Text key={`${place}-${index}`}>
          {index > 0 ? <Text style={styles.routeArrow}> → </Text> : null}
          {place}
        </Text>
      ))}
      {rest > 0 ? (
        <Text>
          <Text style={styles.routeArrow}> → </Text>
          <Text style={styles.routeRest}>{restLabel(rest)}</Text>
        </Text>
      ) : null}
    </Text>
  );
};

/** 왼쪽은 작성자만, 반응 숫자(추천·댓글·가져감)는 오른쪽에 모은다. */
const FeedByline = ({ item }: { item: TravelFeedItem }) => (
  <View style={styles.byline}>
    <View style={styles.bylineWho}>
      <FeedAvatar uri={item.authorAvatar} name={item.author} />
      <Text style={[styles.bylineText, styles.bylineAuthor]} numberOfLines={1}>
        {item.author}
      </Text>
    </View>
    <Text style={styles.bylineReactions}>
      {`추천 ${item.likes} · 댓글 ${item.comments}`}
    </Text>
    <View style={styles.fork}>
      <Copy
        size={normalize(13)}
        color={item.forks > 0 ? '#1344FF' : '#646B78'}
        strokeWidth={1.8}
      />
      <Text style={[styles.forkText, item.forks === 0 && styles.forkTextZero]}>
        {`가져감 ${item.forks}`}
      </Text>
    </View>
  </View>
);

// 시안(여행기 C)의 카드. 코스는 핀 아이콘과 한 줄 경로로 쓴다.
// 장소가 이 수 이하면 모두, 넘으면 앞의 둘과 '외 N곳'으로 줄인다.
const ROUTE_SHOW_ALL_MAX = 3;
const ROUTE_SHOW_FIRST = 2;

const CardAvatar = ({ uri, name }: { uri: string; name: string }) => (
  <FallbackImage
    uri={uri}
    style={styles.cardAvatar}
    priority={FastImage.priority.low}
    fallback={
      <View style={[styles.cardAvatar, styles.cardAvatarFallback]}>
        <Text style={styles.cardAvatarText}>{(name || '?').charAt(0)}</Text>
      </View>
    }
  />
);

/** 화면 읽기가 제목만 읽으면 어디를 다녀온 누구의 글인지 알 수 없다. */
const feedLabel = (item: TravelFeedItem) =>
  [
    item.title,
    item.location,
    item.duration,
    item.author,
    `추천 ${item.likes}`,
    `댓글 ${item.comments}`,
    `가져감 ${item.forks}`,
  ]
    .filter(Boolean)
    .join(', ');

const FeedCard = ({
  item,
  onPress,
}: {
  item: TravelFeedItem;
  onPress: () => void;
}) => {
  const kicker = [item.location, item.duration].filter(Boolean).join(' · ');
  // routePlaces는 첫날 장소, placeCount는 전체 일정의 장소 수다. 일차 구분 없이 전체 기준으로 센다.
  const stops = item.routePlaces.slice(
    0,
    item.placeCount <= ROUTE_SHOW_ALL_MAX ? item.placeCount : ROUTE_SHOW_FIRST,
  );
  const rest = Math.max(0, item.placeCount - stops.length);
  const description = item.description.replace(/\s+/g, ' ').trim();

  return (
    <Touch
      style={styles.card}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={feedLabel(item)}
    >
      {item.thumbnailUrl ? (
        <View>
          <FeedThumbnail uri={item.thumbnailUrl} style={styles.cardPhoto} />
          {kicker ? (
            <View style={styles.cardKicker}>
              <Text style={styles.cardKickerText} numberOfLines={1}>
                {kicker}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
      <View style={styles.cardBody}>
        {/* 사진이 없으면 지역과 기간을 제목 위에 글자로 적는다. */}
        {!item.thumbnailUrl && kicker ? (
          <Text style={styles.cardKickerPlain} numberOfLines={1}>
            {kicker}
          </Text>
        ) : null}
        <Text style={styles.cardTitle} numberOfLines={2}>
          {item.title}
        </Text>

        {description ? (
          <Text style={styles.cardDescription} numberOfLines={2}>
            {description}
          </Text>
        ) : null}

        {stops.length > 0 ? (
          <View style={styles.cardRoute}>
            <MapPin size={normalize(14)} color={'#646B78'} strokeWidth={2} />
            {/* 이름이 길면 장소 이름만 줄이고 '외 N곳'은 늘 보이게 따로 둔다. */}
            <Text style={styles.cardRouteNames} numberOfLines={1}>
              {stops.map((place, index) => (
                <Text key={`${place}-${index}`}>
                  {index > 0 ? (
                    <Text style={styles.cardRouteArrow}> → </Text>
                  ) : null}
                  {place}
                </Text>
              ))}
            </Text>
            {rest > 0 ? (
              <Text style={styles.cardRouteRest}>
                {`외\u00A0${rest}\u2060곳`}
              </Text>
            ) : null}
          </View>
        ) : null}

        <View style={styles.cardByline}>
          <CardAvatar uri={item.authorAvatar} name={item.author} />
          <Text style={styles.cardAuthor} numberOfLines={1}>
            {item.author}
          </Text>
          <Text style={styles.cardReactions}>
            {`추천 ${item.likes} · 댓글 ${item.comments}`}
          </Text>
          <View
            style={[styles.cardFork, item.forks === 0 && styles.cardForkZero]}
          >
            <Copy
              size={normalize(13)}
              color={item.forks > 0 ? '#1344FF' : '#646B78'}
              strokeWidth={2}
            />
            <Text
              style={[
                styles.cardForkText,
                item.forks === 0 && styles.cardForkTextZero,
              ]}
            >
              {`가져감 ${item.forks}`}
            </Text>
          </View>
        </View>
      </View>
    </Touch>
  );
};

const FeedListItem = React.memo(function FeedListItem({
  item,
  isGrid,
  onPress,
}: {
  item: TravelFeedItem;
  isGrid: boolean;
  onPress?: (item: TravelFeedItem) => void;
}) {
  const handlePress = useCallback(() => {
    if (onPress) onPress(item);
  }, [onPress, item]);

  // 격자 모드는 사진 위에 아무것도 얹지 않고 글자를 아래에 쌓는다.
  if (isGrid) {
    return (
      <Touch
        style={styles.item}
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel={feedLabel(item)}
      >
        {item.thumbnailUrl ? (
          <FeedThumbnail uri={item.thumbnailUrl} style={styles.hero} />
        ) : null}
        <View style={styles.gridBody}>
          <FeedKicker item={item} />
          <Text style={styles.gridTitle} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.description} numberOfLines={2}>
            {item.description.replace(/\s+/g, ' ').trim()}
          </Text>
          <FeedRoute item={item} />
          <FeedByline item={item} />
        </View>
      </Touch>
    );
  }

  return <FeedCard item={item} onPress={handlePress} />;
});

export default function TravelFeedList({
  items,
  onItemPress,
  viewMode = 'list',
  isLoading = false,
  isError = false,
  isLoadingMore = false,
  isRefreshing = false,
  isFiltered = false,
  isSearched = false,
  onRefresh,
  onLoadMore,
  onScrollOffset,
  onClearFilters,
}: TravelFeedListProps) {
  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      onScrollOffset?.(event.nativeEvent.contentOffset.y);
    },
    [onScrollOffset],
  );

  const renderItem = useCallback(
    ({ item }: { item: TravelFeedItem }) => (
      <FeedListItem
        item={item}
        isGrid={viewMode === 'grid'}
        onPress={onItemPress}
      />
    ),
    [onItemPress, viewMode],
  );

  const renderFooter = useCallback(() => {
    if (!isLoadingMore) return null;
    return (
      <View style={styles.footerLoading}>
        <Spinner color={'#1344FF'} />
      </View>
    );
  }, [isLoadingMore]);

  const renderEmpty = useCallback(() => {
    if (isLoading) {
      return (
        <View style={viewMode === 'grid' ? styles.skeletonSurface : undefined}>
          {/* 불러오는 중임을 바로 알리도록 기다리지 않고 그린다. */}
          <FeedListSkeleton isGrid={viewMode === 'grid'} delayMs={0} />
        </View>
      );
    }
    if (isError) {
      return (
        <EmptyState
          title="여행기를 불러오지 못했어요"
          description="인터넷 연결을 확인하고 다시 시도해 주세요."
          loading={isRefreshing}
          actionLabel={isRefreshing ? undefined : '다시 시도'}
          onAction={onRefresh}
          style={styles.emptyCard}
        />
      );
    }
    return (
      <EmptyState
        title={
          isFiltered
            ? '조건에 맞는 여행기가 없어요'
            : isSearched
            ? '검색 결과가 없어요'
            : '아직 여행기가 없어요'
        }
        description={
          isFiltered
            ? '지역이나 기간을 바꿔서 다시 찾아 보세요.'
            : isSearched
            ? '다른 검색어로 다시 찾아 보세요.'
            : '첫 여행기를 남겨 보세요. 아래 글쓰기 버튼으로 시작할 수 있어요.'
        }
        actionLabel={
          isFiltered ? '조건 지우기' : isSearched ? '검색어 지우기' : undefined
        }
        onAction={onClearFilters}
        style={styles.emptyCard}
      />
    );
  }, [
    isLoading,
    isFiltered,
    isSearched,
    isError,
    isRefreshing,
    onRefresh,
    onClearFilters,
    viewMode,
  ]);

  return (
    <View style={styles.container}>
      <FlashList
        key={viewMode}
        numColumns={1}
        data={items}
        renderItem={renderItem}
        keyExtractor={item => item.id}
        onEndReached={onLoadMore}
        onEndReachedThreshold={0.5}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={renderEmpty}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={['#1344FF']}
            tintColor={'#1344FF'}
          />
        }
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // 시안은 회색 바탕 위에 흰 카드를 올린다.
  container: {
    flex: 1,
    backgroundColor: '#F1F3F5',
  },
  // 카드 위 12. 떠 있는 여행기 쓰기 단추(아래 16 + 높이 48)보다 높게 비워, 맨 아래까지
  // 내리면 마지막 카드가 단추 위로 올라오게 한다.
  listContent: {
    paddingTop: normalize(12),
    paddingBottom: normalize(88),
  },
  // 안내 카드는 목록 카드와 같은 좌우 여백과 모서리로 둔다. 화면 끝까지 퍼지지 않게 한다.
  emptyCard: {
    marginHorizontal: normalize(16),
    paddingVertical: normalize(32),
    borderRadius: normalize(24),
    borderWidth: 0,
    flexGrow: 0,
  },
  skeletonSurface: {
    backgroundColor: '#FFFFFF',
  },

  // 여행기 C 시안 카드. 흰 면, 둥근 모서리 20, 카드 사이 12.
  card: {
    marginHorizontal: normalize(16),
    marginBottom: normalize(12),
    borderRadius: normalize(24),
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  cardPhoto: {
    width: '100%',
    height: normalize(180),
    backgroundColor: '#E5E7EB',
  },
  cardKicker: {
    position: 'absolute',
    left: normalize(12),
    top: normalize(12),
    height: normalize(26),
    paddingHorizontal: normalize(10),
    borderRadius: normalize(13),
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  cardKickerText: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  cardKickerPlain: {
    marginBottom: normalize(6),
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Bold',
    color: '#1344FF',
  },
  cardBody: {
    paddingTop: normalize(16),
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(16),
  },
  cardTitle: {
    fontSize: normalize(18),
    lineHeight: normalize(25),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
    letterSpacing: -0.5,
  },
  cardRoute: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
    marginTop: normalize(16),
  },
  cardRouteNames: {
    flexShrink: 1,
    fontSize: normalize(13),
    lineHeight: normalize(20),
    fontFamily: 'Pretendard-SemiBold',
    color: '#4B5563',
  },
  cardRouteArrow: {
    fontFamily: 'Pretendard-Regular',
    color: '#D1D5DB',
  },
  cardRouteRest: {
    fontSize: normalize(13),
    lineHeight: normalize(20),
    fontFamily: 'Pretendard-Regular',
    color: '#646B78',
    fontVariant: ['tabular-nums'],
  },
  cardDescription: {
    marginTop: normalize(8),
    fontSize: normalize(14),
    lineHeight: normalize(21),
    fontFamily: 'Pretendard-Regular',
    color: '#646B78',
  },
  cardByline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    marginTop: normalize(12),
    paddingTop: normalize(12),
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  cardAvatar: {
    width: normalize(22),
    height: normalize(22),
    borderRadius: normalize(11),
    backgroundColor: '#E5E7EB',
  },
  cardAvatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardAvatarText: {
    fontSize: normalize(10),
    fontFamily: 'Pretendard-Bold',
    color: '#4B5563',
  },
  cardAuthor: {
    flex: 1,
    minWidth: 0,
    fontSize: normalize(13),
    fontFamily: 'Pretendard-SemiBold',
    color: '#4B5563',
  },
  cardReactions: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Regular',
    color: '#646B78',
    fontVariant: ['tabular-nums'],
  },
  cardFork: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
    height: normalize(28),
    paddingHorizontal: normalize(10),
    borderRadius: normalize(14),
    backgroundColor: '#F0F4FF',
  },
  cardForkZero: {
    backgroundColor: '#F1F3F5',
  },
  cardForkText: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Bold',
    color: '#1344FF',
    fontVariant: ['tabular-nums'],
  },
  cardForkTextZero: {
    color: '#646B78',
  },

  // 카드 테두리 대신 전체 폭 구분선 하나로 나눈다.
  item: {
    paddingHorizontal: normalize(16),
    paddingTop: normalize(16),
    paddingBottom: normalize(15),
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    backgroundColor: '#FFFFFF',
  },

  hero: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: normalize(10),
    backgroundColor: '#F8F9FA',
  },
  gridBody: {
    marginTop: normalize(11),
  },
  gridTitle: {
    fontSize: normalize(17),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
    lineHeight: normalize(23),
    letterSpacing: -0.3,
  },

  kicker: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Regular',
    color: '#646B78',
    marginBottom: normalize(3),
  },
  // 설명이 한 줄이거나 아예 없어도 두 줄 자리를 지킨다. 그래야 카드마다
  // 코스 줄과 작성자 줄이 같은 높이에서 시작한다.
  description: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Regular',
    color: '#646B78',
    lineHeight: normalize(19),
    minHeight: normalize(19) * 2,
    marginTop: normalize(4),
  },
  route: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
    lineHeight: normalize(18),
    marginTop: normalize(8),
  },
  routeDay: {
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  routeArrow: {
    color: '#D1D5DB',
  },
  routeRest: {
    color: '#646B78',
  },

  byline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: normalize(8),
    marginTop: normalize(11),
  },
  bylineWho: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
    minWidth: 0,
  },
  bylineText: {
    flex: 1,
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Regular',
    color: '#646B78',
  },
  bylineAuthor: {
    fontFamily: 'Pretendard-SemiBold',
    color: '#646B78',
  },
  bylineReactions: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Regular',
    color: '#646B78',
    fontVariant: ['tabular-nums'],
  },
  avatar: {
    width: normalize(18),
    height: normalize(18),
    borderRadius: normalize(9),
    backgroundColor: '#E5E7EB',
  },
  avatarFallback: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarFallbackText: {
    fontSize: normalize(9),
    fontFamily: 'Pretendard-Bold',
    color: '#4B5563',
  },
  thumbnailFallback: {
    backgroundColor: '#F8F9FA',
  },
  thumbnailFrame: {
    overflow: 'hidden',
  },

  fork: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
  },
  forkText: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Bold',
    color: '#1344FF',
  },
  forkTextZero: {
    color: '#646B78',
  },

  footerLoading: {
    paddingVertical: normalize(20),
    alignItems: 'center',
  },
});
