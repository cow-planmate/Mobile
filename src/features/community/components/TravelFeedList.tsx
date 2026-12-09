import React, { useCallback, useEffect, useState } from 'react';
import FastImage, { ImageStyle } from 'react-native-fast-image';
import {
  View,
  Text,
  StyleSheet,
  RefreshControl,
  Pressable,
  StyleProp,
  NativeScrollEvent,
  NativeSyntheticEvent,
  useWindowDimensions,
} from 'react-native';
import { Spinner } from '../../../components/common/LoadingSpinner';
import { FlashList } from '@shopify/flash-list';
import Copy from 'lucide-react-native/dist/esm/icons/copy';
import MapPin from 'lucide-react-native/dist/esm/icons/map-pin';
import { EmptyState } from '../../../components/ui';
import FallbackImage from '../../../components/common/FallbackImage';
import { FeedListSkeleton } from './CommunitySkeletons';
import { tokens } from '../../../theme/tokens';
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
  onRefresh?: () => void;
  onLoadMore?: () => void;
  /** 목록이 굴러간 세로 거리. 화면이 여행기 쓰기 단추를 접는 데 쓴다. */
  onScrollOffset?: (offsetY: number) => void;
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

const FeedThumbnail = ({
  uri,
  style,
}: {
  uri: string;
  style: StyleProp<ImageStyle>;
}) => {
  const [isLoading, setIsLoading] = useState(Boolean(uri));

  useEffect(() => {
    setIsLoading(Boolean(uri));
  }, [uri]);

  return (
    <View style={[style, styles.thumbnailFrame]}>
      <FallbackImage
        uri={uri}
        style={StyleSheet.absoluteFillObject}
        onLoad={() => setIsLoading(false)}
        onError={() => setIsLoading(false)}
        fallback={
          <View
            style={[StyleSheet.absoluteFillObject, styles.thumbnailFallback]}
          />
        }
      />
      {isLoading && (
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFillObject, styles.thumbnailLoading]}
        >
          <Spinner color={tokens.colors.primary} />
        </View>
      )}
    </View>
  );
};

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
        color={
          item.forks > 0 ? tokens.colors.primary : tokens.colors.textTertiary
        }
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
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={item.title}
    >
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
      <View style={styles.cardBody}>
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
            <MapPin
              size={normalize(14)}
              color={tokens.colors.textMuted}
              strokeWidth={2}
            />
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
              color={
                item.forks > 0 ? tokens.colors.primary : tokens.colors.textMuted
              }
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
    </Pressable>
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
      <Pressable
        style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel={item.title}
      >
        <FeedThumbnail uri={item.thumbnailUrl} style={styles.hero} />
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
      </Pressable>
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
  onRefresh,
  onLoadMore,
  onScrollOffset,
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
        <Spinner color={tokens.colors.primary} />
      </View>
    );
  }, [isLoadingMore]);

  const renderEmpty = useCallback(() => {
    if (isLoading) {
      return (
        <View style={styles.skeletonSurface}>
          <FeedListSkeleton isGrid={viewMode === 'grid'} />
        </View>
      );
    }
    if (isError) {
      return (
        <EmptyState
          title="여행기를 불러오지 못했어요"
          description="연결 상태를 확인하고 다시 시도해 주세요."
          loading={isRefreshing}
          actionLabel={isRefreshing ? undefined : '다시 시도'}
          onAction={onRefresh}
        />
      );
    }
    return (
      <EmptyState
        title={
          isFiltered ? '조건에 맞는 여행기가 없어요' : '등록된 여행기가 없어요'
        }
        description={
          isFiltered
            ? '필터를 조정하면 더 많은 여행기를 볼 수 있어요.'
            : '첫 여행기를 써 보세요.'
        }
      />
    );
  }, [isLoading, isFiltered, isError, isRefreshing, onRefresh, viewMode]);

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
            colors={[tokens.colors.primary]}
            tintColor={tokens.colors.primary}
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
    backgroundColor: tokens.colors.pageGround,
  },
  // 카드 위 12. 떠 있는 여행기 쓰기 단추(아래 16 + 높이 48)보다 높게 비워, 맨 아래까지
  // 내리면 마지막 카드가 단추 위로 올라오게 한다.
  listContent: {
    paddingTop: normalize(12),
    paddingBottom: normalize(88),
  },
  skeletonSurface: {
    backgroundColor: tokens.colors.white,
  },

  // 여행기 C 시안 카드. 흰 면, 둥근 모서리 20, 카드 사이 12.
  card: {
    marginHorizontal: normalize(16),
    marginBottom: normalize(12),
    borderRadius: normalize(20),
    overflow: 'hidden',
    backgroundColor: tokens.colors.white,
  },
  cardPressed: {
    backgroundColor: tokens.colors.surface,
  },
  cardPhoto: {
    width: '100%',
    height: normalize(180),
    backgroundColor: tokens.colors.border,
  },
  cardKicker: {
    position: 'absolute',
    left: normalize(12),
    top: normalize(12),
    height: normalize(26),
    paddingHorizontal: normalize(10),
    borderRadius: normalize(13),
    justifyContent: 'center',
    backgroundColor: tokens.colors.white,
  },
  cardKickerText: {
    fontSize: normalize(12),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.text,
  },
  cardBody: {
    paddingTop: normalize(16),
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(16),
  },
  cardTitle: {
    fontSize: normalize(18),
    lineHeight: normalize(25),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.text,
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
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.textLabel,
  },
  cardRouteArrow: {
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.borderStrong,
  },
  cardRouteRest: {
    fontSize: normalize(13),
    lineHeight: normalize(20),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  cardDescription: {
    marginTop: normalize(8),
    fontSize: normalize(14),
    lineHeight: normalize(21),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textSecondary,
  },
  cardByline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    marginTop: normalize(16),
  },
  cardAvatar: {
    width: normalize(22),
    height: normalize(22),
    borderRadius: normalize(11),
    backgroundColor: tokens.colors.border,
  },
  cardAvatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardAvatarText: {
    fontSize: normalize(10),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.textSecondary,
  },
  cardAuthor: {
    flex: 1,
    minWidth: 0,
    fontSize: normalize(13),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.textLabel,
  },
  cardReactions: {
    fontSize: normalize(12),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  cardFork: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
    height: normalize(28),
    paddingHorizontal: normalize(10),
    borderRadius: normalize(14),
    backgroundColor: tokens.colors.primaryTint,
  },
  cardForkZero: {
    backgroundColor: tokens.colors.pageGround,
  },
  cardForkText: {
    fontSize: normalize(12),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.primary,
    fontVariant: ['tabular-nums'],
  },
  cardForkTextZero: {
    color: tokens.colors.textMuted,
  },

  // 카드 테두리 대신 전체 폭 구분선 하나로 나눈다.
  item: {
    paddingHorizontal: normalize(16),
    paddingTop: normalize(16),
    paddingBottom: normalize(15),
    borderBottomWidth: 1,
    borderBottomColor: tokens.colors.borderLight,
    backgroundColor: tokens.colors.white,
  },
  itemPressed: {
    backgroundColor: tokens.colors.surface,
  },

  hero: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: normalize(10),
    backgroundColor: tokens.colors.surface,
  },
  gridBody: {
    marginTop: normalize(11),
  },
  gridTitle: {
    fontSize: normalize(17),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.text,
    lineHeight: normalize(23),
    letterSpacing: -0.3,
  },

  kicker: {
    fontSize: normalize(11.5),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textSecondary,
    marginBottom: normalize(3),
  },
  // 설명이 한 줄이거나 아예 없어도 두 줄 자리를 지킨다. 그래야 카드마다
  // 코스 줄과 작성자 줄이 같은 높이에서 시작한다.
  description: {
    fontSize: normalize(12.5),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textSecondary,
    lineHeight: normalize(19),
    minHeight: normalize(19) * 2,
    marginTop: normalize(4),
  },
  route: {
    fontSize: normalize(12),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textLabel,
    lineHeight: normalize(18),
    marginTop: normalize(8),
  },
  routeDay: {
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.text,
  },
  routeArrow: {
    color: tokens.colors.borderStrong,
  },
  routeRest: {
    color: tokens.colors.textSecondary,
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
    fontSize: normalize(11.5),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textSecondary,
  },
  bylineAuthor: {
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.textSecondary,
  },
  bylineReactions: {
    fontSize: normalize(11.5),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  avatar: {
    width: normalize(18),
    height: normalize(18),
    borderRadius: normalize(9),
    backgroundColor: tokens.colors.border,
  },
  avatarFallback: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarFallbackText: {
    fontSize: normalize(9),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.textSecondary,
  },
  thumbnailFallback: {
    backgroundColor: tokens.colors.surface,
  },
  thumbnailFrame: {
    overflow: 'hidden',
  },
  thumbnailLoading: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tokens.colors.surface,
  },

  fork: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
  },
  forkText: {
    fontSize: normalize(11.5),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.primary,
  },
  forkTextZero: {
    color: tokens.colors.textSecondary,
  },

  footerLoading: {
    paddingVertical: normalize(20),
    alignItems: 'center',
  },
});
