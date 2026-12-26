import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Image,
  Linking,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTextScale } from '../../../utils/textScale';
import { formatUseTime } from '../utils/formatUseTime';
import ExternalLink from 'lucide-react-native/dist/esm/icons/external-link';
import ImageIcon from 'lucide-react-native/dist/esm/icons/image';
import MapPin from 'lucide-react-native/dist/esm/icons/map-pin';
import PopupModal from '../../../components/modals/PopupModal';
import { Bone, EmptyState, Skeleton } from '../../../components/ui';
import {
  fetchPlaceDetail,
  formatCopyrightLabel,
  getPlaceDetailErrorMessage,
  type PlaceDetail,
} from '../../../api/place';
import { normalize } from '../../../utils/normalize';
import { openExternalUrl } from '../../../utils/externalLink';
import { CATEGORY_COLORS } from './TimelineItem.styles';
import { styles, COLORS, NAME_BAR_HEIGHT } from './PlaceDetailSheet.styles';

const CATEGORY_LABEL: Record<string, string> = {
  ATTRACTION: '관광지',
  ACCOMMODATION: '숙소',
  RESTAURANT: '식당',
};

/** 이름표 색. 시간표·일정 보기와 같은 갈래 색을 쓴다. */
const CATEGORY_BADGE: Record<string, { badgeBg: string; badgeText: string }> = {
  ATTRACTION: CATEGORY_COLORS[0],
  ACCOMMODATION: CATEGORY_COLORS[1],
  RESTAURANT: CATEGORY_COLORS[2],
};

/** 소개를 접어 둘 줄 수. 전문이 일곱 문장씩 오는 곳이 많아 그대로 펴면 아래가 밀린다. */
const OVERVIEW_LINES = 3;

/** Tour API 원문에 섞여 오는 태그와 겹친 공백을 걷어 낸다. 웹 cleanText와 같다. */
const cleanText = (value: unknown): string => {
  if (value == null) return '';
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  return String(value)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * 메뉴가 원문·배열·{name/price} 객체 아무 꼴로 와도 한 목록으로 편다.
 *
 * 웹 normalizeMenus를 그대로 옮긴다 - 같은 서버가 주는 같은 것을 두 앱이 다르게
 * 읽으면 한쪽에만 메뉴가 뜬다.
 */
const normalizeMenus = (value: unknown): string[] => {
  const collected: string[] = [];
  const visit = (item: unknown) => {
    if (item == null) return;
    if (Array.isArray(item)) {
      item.forEach(visit);
      return;
    }
    if (typeof item === 'object') {
      const row = item as Record<string, unknown>;
      const name = cleanText(row.name ?? row.title ?? row.menuName ?? row.menu);
      const price = cleanText(row.price ?? row.menuPrice ?? row.cost);
      if (name) collected.push(price ? `${name} · ${price}` : name);
      else Object.values(row).forEach(visit);
      return;
    }
    cleanText(item)
      .split(/\r?\n|\s*[|·ㆍ]\s*|\s*,\s*/)
      .map(menu => menu.replace(/^[-–•]\s*/, '').trim())
      .filter(Boolean)
      .forEach(menu => collected.push(menu));
  };
  visit(value);
  return [...new Set(collected)];
};

const httpsUrl = (url: string) => url.replace(/^http:\/\//i, 'https://');

/**
 * 상세를 열 때 넘기는 것.
 *
 * 여는 자리마다 지도와 담기가 되는지가 달라, 할 수 있는 일을 부르는 쪽이
 * 함께 넘긴다 - 시트는 무엇을 보여 줄지만 안다.
 */
export interface PlaceDetailTarget {
  contentId: string;
  name?: string | null;
  address?: string | null;
  mapUrl?: string;
  /** 장소 목록에서 열었을 때만 준다. 일정에 넣는 길이다. */
  onAdd?: () => void;
}

interface PlaceDetailSheetProps {
  visible: boolean;
  /** 상세를 받아 올 열쇠. 없으면 아무것도 부르지 않는다. */
  contentId: string | null;
  /** 아직 못 받았을 때 대신 보여 줄 것. 목록에 이미 있는 이름과 주소다. */
  fallbackName?: string | null;
  fallbackAddress?: string | null;
  /** 주면 아래에 '지도에서 보기' 버튼이 생긴다. */
  mapUrl?: string;
  /** 주면 아래에 '일정에 넣기' 버튼이 생긴다. */
  onAdd?: () => void;
  onClose: () => void;
}

interface InfoRow {
  label: string;
  value: string;
}

/**
 * 장소 상세.
 *
 * 웹 PlaceDetailModal과 같은 것을 보여 주되 좁은 폭에 맞춘다 - 소개는 접어 두고,
 * 이용 정보는 한 줄씩 쌓고, 사진은 화살표 대신 손가락으로 넘긴다. 가운데 창에서
 * 제목 줄 없이 사진을 맨 위까지 올린다. 장소 이름이 제목 역할을 한다.
 */
export default function PlaceDetailSheet({
  visible,
  contentId,
  fallbackName,
  fallbackAddress,
  mapUrl,
  onAdd,
  onClose,
}: PlaceDetailSheetProps) {
  const textScale = useTextScale();
  const [detail, setDetail] = useState<PlaceDetail | null>(null);
  const [isLoading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // 정보가 아예 없는 장소(404)는 다시 눌러도 같으므로 다시 시도를 주지 않는다.
  const [canRetry, setCanRetry] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [photoWidth, setPhotoWidth] = useState(0);
  // 장소 이름이 위로 다 올라가면 이름 줄을 고정해, 내용이 창 모서리에 닿지 않게 한다.
  const [isNameBarVisible, setNameBarVisible] = useState(false);
  const headTop = useRef(0);
  const nameBottom = useRef(Number.POSITIVE_INFINITY);
  const [isOverviewOpen, setOverviewOpen] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);

  useEffect(() => {
    if (!visible || !contentId) return;

    const controller = new AbortController();
    setDetail(null);
    setError('');
    setOverviewOpen(false);
    setPhotoIndex(0);
    setNameBarVisible(false);
    setLoading(true);
    fetchPlaceDetail(contentId, controller.signal)
      .then(setDetail)
      .catch(requestError => {
        if (controller.signal.aborted) return;
        setError(getPlaceDetailErrorMessage(requestError));
        setCanRetry(requestError?.response?.status !== 404);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [visible, contentId, retryCount]);

  const photos = useMemo(() => {
    if (!detail) return [];
    const candidates = [
      ...(detail.images ?? []).flatMap(image => [
        image?.originUrl,
        image?.smallUrl,
      ]),
      detail.imageUrl,
      detail.thumbnailUrl,
    ];
    return [
      ...new Set(candidates.filter(Boolean).map(url => httpsUrl(String(url)))),
    ];
  }, [detail]);

  const menus = useMemo(
    () =>
      normalizeMenus(
        detail?.restaurant?.treatMenu ??
          detail?.restaurant?.menus ??
          detail?.restaurant?.menu,
      ),
    [detail],
  );

  const infoRows = useMemo<InfoRow[]>(() => {
    if (!detail) return [];
    const pick = (label: string, value: unknown): InfoRow[] => {
      const text = cleanText(value);
      if (!text) return [];
      const isTime = label === '이용 시간' || label === '영업 시간';
      return [{ label, value: isTime ? formatUseTime(text) : text }];
    };
    const { attraction, accommodation, restaurant } = detail;
    if (detail.category === 'ATTRACTION') {
      return [
        ...pick('이용 시간', attraction?.useTime),
        ...pick('쉬는 날', attraction?.restDate),
        ...pick('이용 요금', attraction?.useFee),
        ...pick('주차', attraction?.parking),
        ...pick('문의', attraction?.infoCenter),
      ];
    }
    if (detail.category === 'ACCOMMODATION') {
      return [
        ...pick('체크인', accommodation?.checkInTime),
        ...pick('체크아웃', accommodation?.checkOutTime),
        ...pick('객실 수', accommodation?.roomCount),
        ...pick('주차', accommodation?.parking),
        ...pick('취사', accommodation?.cooking),
        ...pick('문의', accommodation?.infoCenter),
      ];
    }
    if (detail.category === 'RESTAURANT') {
      return [
        ...pick('영업 시간', restaurant?.openTime),
        ...pick('쉬는 날', restaurant?.restDate),
        ...pick('주차', restaurant?.parking),
        ...pick('문의', restaurant?.infoCenter),
      ];
    }
    return [];
  }, [detail]);

  const openHomepage = useCallback(() => {
    const raw = cleanText(detail?.homepage);
    const url = raw.match(/https?:\/\/\S+/)?.[0];
    if (url) void Linking.openURL(url);
  }, [detail]);

  const title = detail?.title ?? fallbackName ?? '장소 상세';
  const address = cleanText(detail?.addr1) || cleanText(fallbackAddress);
  const overview = cleanText(detail?.overview);
  const notices = (detail?.attraction?.infoItems ?? []).filter(item =>
    cleanText(item?.text),
  );
  const amenities = (detail?.accommodation?.amenities ?? []).filter(
    (amenity): amenity is string => !!cleanText(amenity),
  );
  const rooms = detail?.accommodation?.rooms ?? [];

  return (
    <PopupModal
      visible={visible}
      accessibilityLabel="장소 정보"
      onClose={onClose}
      size="fixed"
      overlayClose
      footerDivider={!!mapUrl || !!onAdd}
      footer={
        onAdd ? (
          <TouchableOpacity
            style={styles.mapButton}
            onPress={() => {
              onClose();
              onAdd();
            }}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="일정에 넣기"
          >
            <Text style={styles.mapButtonText}>일정에 넣기</Text>
          </TouchableOpacity>
        ) : mapUrl ? (
          <TouchableOpacity
            style={styles.mapButton}
            onPress={() => openExternalUrl(mapUrl)}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="지도에서 보기"
          >
            <ExternalLink
              size={normalize(20)}
              color={COLORS.white}
              strokeWidth={1.8}
            />
            <Text style={styles.mapButtonText}>지도에서 보기</Text>
          </TouchableOpacity>
        ) : null
      }
    >
      {isLoading ? (
        <Skeleton label="장소 정보를 불러오는 중" delayMs={0}>
          <Bone width="100%" height={200} radius={0} />
          <View style={styles.boneHead}>
            <Bone width={52} height={22} />
            <Bone width="48%" height={24} />
            <Bone width="72%" height={14} />
          </View>
          <View style={styles.boneSections}>
            <Bone width="100%" height={132} radius={16} />
            <Bone width="100%" height={150} radius={16} />
          </View>
        </Skeleton>
      ) : error ? (
        <EmptyState
          title={canRetry ? '장소 정보를 불러오지 못했어요' : error}
          description={
            canRetry ? '인터넷 연결을 확인하고 다시 시도해 주세요.' : undefined
          }
          actionLabel={canRetry ? '다시 시도' : undefined}
          onAction={() => setRetryCount(count => count + 1)}
          style={styles.state}
        />
      ) : (
        <>
          <ScrollView
            testID="place-detail-scroll"
            style={styles.scroll}
            contentContainerStyle={styles.body}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={event =>
              setNameBarVisible(
                event.nativeEvent.contentOffset.y >
                  headTop.current + nameBottom.current - NAME_BAR_HEIGHT,
              )
            }
          >
            {photos.length > 0 ? (
              <View
                style={styles.photoStrip}
                onLayout={event =>
                  setPhotoWidth(event.nativeEvent.layout.width)
                }
              >
                <ScrollView
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  onMomentumScrollEnd={event =>
                    setPhotoIndex(
                      Math.round(
                        event.nativeEvent.contentOffset.x / (photoWidth || 1),
                      ),
                    )
                  }
                >
                  {photos.map(url => (
                    <Image
                      key={url}
                      source={{ uri: url }}
                      style={[styles.photo, { width: photoWidth }]}
                      resizeMode="cover"
                    />
                  ))}
                </ScrollView>
                <View style={styles.photoCopyright}>
                  <Text style={styles.photoCopyrightText}>
                    출처: 한국관광공사
                  </Text>
                </View>
                {photos.length > 1 && (
                  <View style={styles.photoCount}>
                    <Text style={styles.photoCountText}>
                      {photoIndex + 1} / {photos.length}
                    </Text>
                  </View>
                )}
              </View>
            ) : (
              <View style={styles.photoEmpty}>
                <ImageIcon
                  size={normalize(22)}
                  color={'#9CA3AF'}
                  strokeWidth={1.6}
                />
                <Text style={styles.photoEmptyText}>등록된 사진이 없어요</Text>
              </View>
            )}

            <View
              style={styles.head}
              onLayout={event => {
                headTop.current = event.nativeEvent.layout.y;
              }}
            >
              {!!detail?.category && (
                <View
                  style={[
                    styles.chip,
                    {
                      backgroundColor:
                        CATEGORY_BADGE[detail.category]?.badgeBg ??
                        COLORS.pageGround,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      {
                        color:
                          CATEGORY_BADGE[detail.category]?.badgeText ??
                          COLORS.textLabel,
                      },
                    ]}
                  >
                    {CATEGORY_LABEL[detail.category] ?? '장소'}
                  </Text>
                </View>
              )}
              <Text
                testID="place-detail-name"
                style={styles.name}
                onLayout={event => {
                  const { y, height } = event.nativeEvent.layout;
                  nameBottom.current = y + height;
                }}
              >
                {title}
              </Text>
              {!!address && (
                <View style={styles.addressRow}>
                  <MapPin size={normalize(13)} color={COLORS.textTertiary} />
                  <Text style={styles.address}>{address}</Text>
                </View>
              )}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>장소 소개</Text>
              <Text
                style={styles.overview}
                numberOfLines={isOverviewOpen ? undefined : OVERVIEW_LINES}
              >
                {overview || '등록된 소개 정보가 없어요.'}
              </Text>
              {!!overview && (
                <TouchableOpacity
                  onPress={() => setOverviewOpen(open => !open)}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isOverviewOpen ? '소개 접기' : '소개 더 보기'
                  }
                >
                  <Text style={styles.moreText}>
                    {isOverviewOpen ? '접기' : '더 보기'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {detail?.category === 'RESTAURANT' &&
              (!!cleanText(detail?.restaurant?.firstMenu) ||
                menus.length > 0) && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>메뉴</Text>
                  {!!cleanText(detail?.restaurant?.firstMenu) && (
                    <View style={styles.firstMenu}>
                      <Text style={styles.menuName}>
                        {cleanText(detail?.restaurant?.firstMenu)}
                      </Text>
                      <Text style={styles.menuLabel}>대표 메뉴</Text>
                    </View>
                  )}
                  {menus.length > 0 && (
                    <View style={styles.pills}>
                      {menus.map(menu => (
                        <View key={menu} style={styles.pill}>
                          <Text style={styles.pillText}>{menu}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              )}

            {infoRows.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>이용 정보</Text>
                {infoRows.map(row => (
                  <View key={row.label} style={styles.infoRow}>
                    <View style={styles.infoBody}>
                      <Text style={[styles.infoLabel, { width: normalize(62) * textScale }]}>{row.label}</Text>
                      <Text style={styles.infoValue}>{row.value}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {notices.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>추가 안내</Text>
                {notices.map((item, index) => (
                  <View
                    key={`${cleanText(item?.name)}-${index}`}
                    style={styles.noticeRow}
                  >
                    <Text style={styles.noticeName}>
                      {cleanText(item?.name)}
                    </Text>
                    <Text style={styles.noticeText}>
                      {cleanText(item?.text)}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {amenities.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>편의 시설</Text>
                <View style={styles.pills}>
                  {amenities.map(amenity => (
                    <View key={amenity} style={styles.pill}>
                      <Text style={styles.pillText}>{cleanText(amenity)}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {rooms.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>객실 안내</Text>
                {rooms.map((room, index) => (
                  <View
                    key={`${cleanText(room?.roomTitle)}-${index}`}
                    style={styles.roomCard}
                  >
                    <Text style={styles.roomTitle}>
                      {cleanText(room?.roomTitle) || `객실 ${index + 1}`}
                    </Text>
                    {!!cleanText(room?.roomSize) && (
                      <Text style={styles.roomMeta}>
                        {cleanText(room?.roomSize)}㎡
                      </Text>
                    )}
                    {(!!room?.baseCount || !!room?.maxCount) && (
                      <Text style={styles.roomMeta}>
                        기준 {cleanText(room?.baseCount) || '-'}명 · 최대{' '}
                        {cleanText(room?.maxCount) || '-'}명
                      </Text>
                    )}
                  </View>
                ))}
              </View>
            )}

            {!!cleanText(detail?.homepage) && (
              <TouchableOpacity
                style={styles.homepage}
                onPress={openHomepage}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="공식 홈페이지 열기"
              >
                <Text style={styles.homepageText}>공식 홈페이지 열기</Text>
                <ExternalLink
                  size={normalize(16)}
                  color={COLORS.textLabel}
                  strokeWidth={1.8}
                />
              </TouchableOpacity>
            )}

            <View style={styles.sourceNotice}>
              <Text style={styles.sourceNoticeText}>
                {`사진 및 장소 정보 제공: 한국관광공사 TourAPI${
                  detail?.copyrightDivCd
                    ? ` (${formatCopyrightLabel(detail.copyrightDivCd)})`
                    : ''
                }`}
              </Text>
            </View>
          </ScrollView>
          {!mapUrl && !onAdd && (
            <View style={styles.bottomEdge}>
              <View style={styles.edgeLine} />
            </View>
          )}
          {isNameBarVisible ? (
            <View
              style={styles.nameBar}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              <Text style={styles.nameBarText} numberOfLines={1}>
                {title}
              </Text>
              <View style={[styles.edgeLine, styles.nameBarLine]} />
            </View>
          ) : null}
        </>
      )}
    </PopupModal>
  );
}
