import React, {
  useRef,
  useEffect,
  useMemo,
  useState,
  useCallback,
} from 'react';
import CalendarIcon from 'lucide-react-native/dist/esm/icons/calendar';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import CloseIcon from 'lucide-react-native/dist/esm/icons/x';
import MapPin from 'lucide-react-native/dist/esm/icons/map-pin';
import UsersIcon from 'lucide-react-native/dist/esm/icons/users';
import {
  View,
  Text,
  ScrollView,
  StatusBar,
  Dimensions,
  FlatList,
  AccessibilityInfo,
  Animated,
  Easing,
} from 'react-native';
import Touch from '../../../components/ui/Touch';
import FastImage from 'react-native-fast-image';
import {
  CalendarModal,
  Header,
  SearchLocationModal,
} from '../../../components/common';
import PaxModal from '../components/PaxModal';
import { normalize } from '../../../utils/normalize';
import { useTextScale } from '../../../utils/textScale';
import type { ResumableDraft } from '../hooks/useResumableDraft';
import { buildSubmitHint } from '../utils/submitHint';
import { styles } from './HomeScreen.styles';
import {
  getRegionSpots,
  getShowcaseSpots,
  hasRegionSpots,
  RegionSpot,
} from '../constants/regionSpots';
import { Spinner } from '../../../components/common/LoadingSpinner';

// 명소 순환 주기와, 손이 닿은 뒤 다시 돌기까지 기다리는 시간.
const HERO_ROTATE_MS = 7000;
const HERO_RESUME_DELAY_MS = 6000;

// 사진이 바뀔 때는 앞 사진이 흐려지며 새 사진이 드러난다. 보는 동안 사진은
// 움직이지 않는다. 손으로 밀 때는 흐려짐을 쓰지 않는다.
const HERO_FADE_MS = 600;
const HERO_NAME_MS = 220;

// 사진 높이는 시안 값(200)이 위쪽 한계다. 화면이 낮으면 '나만의 일정 만들기'가
// 첫 화면에 보이도록 이 범위 안에서 줄인다.
const HERO_PHOTO_MAX = 200;
const HERO_PHOTO_MIN = 140;

type InputRowProps = {
  /** 칸 왼쪽에 보이는 짧은 이름 */
  label: string;
  /** 스크린 리더가 읽는 이름. 보이는 이름보다 길게 풀어 쓴다. */
  a11yLabel: string;
  value: string;
  /** 스크린 리더가 빈 칸을 읽을 때 쓰는 안내 */
  a11yPlaceholder: string;
  icon: React.ComponentType<{
    size?: number;
    color?: string;
    strokeWidth?: number;
  }>;
  onPress?: () => void;
};

// 선으로 나뉜 한 줄이 한 항목이다. 칸 이름이 이미 무엇을 고를지 말하므로 빈 칸은 '선택해 주세요'만 적는다.
const InputRow = ({
  label,
  a11yLabel,
  value,
  a11yPlaceholder,
  icon: Icon,
  onPress,
}: InputRowProps) => {
  const hasValue = Boolean(value);
  return (
    <Touch
      style={styles.formRow}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${a11yLabel}, ${hasValue ? value : a11yPlaceholder}`}
    >
      <View style={styles.formRowLabel}>
        <Icon size={normalize(18)} color={'#4B5563'} strokeWidth={1.8} />
        <Text style={styles.formRowLabelText}>{label}</Text>
      </View>
      <Text
        style={hasValue ? styles.formRowValue : styles.formRowPlaceholder}
        numberOfLines={1}
      >
        {hasValue ? value : '선택해 주세요'}
      </Text>
      {/* 화살표 그림은 칸 오른쪽에 빈 공간이 있어, 왼쪽 아이콘과 눈에 보이는 여백이 같도록 당긴다. */}
      <ChevronRight
        size={normalize(18)}
        color={'#646B78'}
        strokeWidth={2}
        style={{ marginRight: -normalize(4) }}
      />
    </Touch>
  );
};

type PlanRowProps = {
  title: string;
  description: string;
  actionLabel: string;
  actionA11yLabel: string;
  onAction: () => void;
  closeA11yLabel: string;
  onClose: () => void;
};

/** 작성하던 일정이나 방금 만든 일정으로 가는 줄. 글자를 키우면 버튼을 아랫줄로 내린다. */
const PlanRow = ({
  title,
  description,
  actionLabel,
  actionA11yLabel,
  onAction,
  closeA11yLabel,
  onClose,
}: PlanRowProps) => {
  const isLargeText = useTextScale() > 1;
  const actionButton = (
    <Touch
      style={[styles.pickButton, isLargeText && styles.draftResumeLargeText]}
      onPress={onAction}
      accessibilityRole="button"
      accessibilityLabel={actionA11yLabel}
    >
      <Text style={styles.pickButtonText}>{actionLabel}</Text>
    </Touch>
  );

  return (
    <View style={styles.draftCard}>
      <View style={styles.draftRow}>
        <View style={styles.draftText}>
          <Text style={styles.draftTitle} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.draftCount}>{description}</Text>
        </View>
        {!isLargeText && actionButton}
        <Touch
          style={styles.draftDiscard}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={closeA11yLabel}
        >
          <CloseIcon size={normalize(20)} color="#4B5563" strokeWidth={2} />
        </Touch>
      </View>
      {isLargeText && actionButton}
    </View>
  );
};

/** 이 화면에서 방금 만든 일정. */
export interface CreatedPlan {
  destination: string;
  dateText: string;
  onOpen: () => void;
  onClose: () => void;
}

export interface HomeScreenViewProps {
  nickname?: string;
  email?: string;
  pendingRequestsCount: number;
  destination: string;
  /** 고른 여행지의 소속 시·도. 사진이 없는 곳은 이 시·도의 대표 사진을 보여 준다. */
  destinationSido?: string;
  dateText: string;
  paxText: string;
  isFormValid: boolean;
  isSearchModalVisible: boolean;
  isCalendarVisible: boolean;
  isPaxModalVisible: boolean;
  startDate?: Date | null;
  endDate?: Date | null;
  adults?: number | null;
  children?: number | null;
  onNotificationPress: () => void;
  onNavigateProfile: () => void;
  onOpenSearchModal: () => void;
  onCloseSearchModal: () => void;
  onDoneSearchModal?: () => void;
  onSelectLocation: (location: string, id?: number, sido?: string) => void;
  onOpenCalendar: () => void;
  onCloseCalendar: () => void;
  onDoneCalendar?: () => void;
  onConfirmCalendar: (dates: { startDate: Date; endDate: Date }) => void;
  onOpenPaxModal: () => void;
  onClosePaxModal: () => void;
  onConfirmPax: (pax: { adults: number; children: number }) => void;
  onCreateItinerary: () => void;
  onSelectSpot?: (spot: RegionSpot) => void;
  isCreating?: boolean;
  /** 기기에 남아 있는 임시 일정. 있으면 고르는 칸 위에 이어 하는 줄을 보여 준다. */
  resumableDraft?: ResumableDraft | null;
  /** 방금 만든 일정. 만들고 돌아왔을 때 고르는 칸 위에서 바로 열 수 있게 한다. */
  createdPlan?: CreatedPlan | null;
  variant?: 'option1' | 'option2' | 'option3' | 'option4';
}

export const HomeScreenView: React.FC<HomeScreenViewProps> = ({
  nickname,
  email,
  pendingRequestsCount,
  destination,
  destinationSido,
  dateText,
  paxText,
  isFormValid,
  isSearchModalVisible,
  isCalendarVisible,
  isPaxModalVisible,
  startDate,
  endDate,
  adults,
  children,
  onNotificationPress,
  onNavigateProfile,
  onOpenSearchModal,
  onCloseSearchModal,
  onDoneSearchModal,
  onSelectLocation,
  onOpenCalendar,
  onCloseCalendar,
  onDoneCalendar,
  onConfirmCalendar,
  onOpenPaxModal,
  onClosePaxModal,
  onConfirmPax,
  onCreateItinerary,
  onSelectSpot,
  isCreating = false,
  resumableDraft,
  createdPlan,
}: HomeScreenViewProps) => {
  const flatListRef = useRef<FlatList>(null);
  const heroIndexRef = useRef(0);
  const heroPausedUntilRef = useRef(0);
  const photoHeightRef = useRef(normalize(HERO_PHOTO_MAX));
  const sizeRef = useRef({ viewport: 0, content: 0 });
  const [heroIndex, setHeroIndex] = useState(0);
  // 흐려질 앞 사진 덮개가 담고 있는 명소. 평소에는 지금 보이는 사진을 미리 따라간다.
  const [overlaySpot, setOverlaySpot] = useState<RegionSpot | null>(null);
  const fadingRef = useRef(false);
  const fade = useRef(new Animated.Value(0)).current;
  const nameAnim = useRef(new Animated.Value(1)).current;
  const labelAnim = useRef(new Animated.Value(1)).current;
  // '여기로 정하기'로 고른 명소. 그 지역 목록의 첫 장으로 세워 사진이 바뀌지 않게 한다.
  const [pinned, setPinned] = useState<RegionSpot | null>(null);
  const keepMotionRef = useRef(false);
  const shownSpotRef = useRef<RegionSpot | undefined>(undefined);
  const prevDestinationRef = useRef(destination);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [photoHeight, setPhotoHeight] = useState(normalize(HERO_PHOTO_MAX));
  const screenWidth = Dimensions.get('window').width;
  // 사진은 흰 카드 안에 꽉 차게 넣고 한 장씩 넘긴다. 옆 장을 걸쳐 보이지 않는다.
  const cardWidth = screenWidth - normalize(16) * 2;
  const step = cardWidth;

  // 여행지를 고르기 전에는 전국에서 골라 섞어 보여준다. 빈 화면보다
  // 사진이 먼저 보여야 어디로 갈지 떠올릴 수 있다.
  const spots = useMemo(() => {
    if (!destination) return getShowcaseSpots();
    const list = getRegionSpots(destination, destinationSido);
    if (!pinned || pinned.region !== destination) return list;
    const rest = list.filter(spot => spot.place !== pinned.place);
    return [{ ...pinned, region: undefined }, ...rest].slice(0, list.length);
  }, [destination, destinationSido, pinned]);
  const spotCount = spots.length;
  const currentSpot = spots[Math.min(heroIndex, spotCount - 1)];

  // 앞 사진을 새 사진 위에 얹고 흐리게 한다. 덮개의 사진은 바뀌는 순간에 갈아
  // 끼우지 않는다. 사진을 불러오는 몇 프레임 동안 엉뚱한 사진이 번쩍이기 때문이다.
  // 덮개는 보이지 않을 때 이미 지금 사진으로 바꿔 두고, 바뀔 때는 투명도만 낮춘다.
  const startFade = useCallback(
    (from: RegionSpot) => {
      fade.stopAnimation();
      fadingRef.current = true;
      fade.setValue(1);
      setOverlaySpot(prev => (prev?.image === from.image ? prev : from));
      Animated.timing(fade, {
        toValue: 0,
        duration: HERO_FADE_MS,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (!finished) return;
        fadingRef.current = false;
        setOverlaySpot(shownSpotRef.current ?? null);
      });
    },
    [fade],
  );

  // animated가 참이면 앞 사진이 흐려지며 바뀐다. 목록은 애니메이션 없이 바로 옮긴다.
  const goToSpot = useCallback(
    (index: number, animated = true) => {
      const from = heroIndexRef.current;
      if (animated && !reduceMotion && index !== from && spots[from]) {
        startFade(spots[from]);
      }
      heroIndexRef.current = index;
      setHeroIndex(index);
      flatListRef.current?.scrollToOffset({
        offset: index * step,
        animated: false,
      });
    },
    [step, spots, reduceMotion, startFade],
  );

  // 사진이 바뀔 때마다 이름이 떠오르는 움직임을 다시 시작한다.
  useEffect(() => {
    // '여기로 정하기'로 바뀐 경우: 보던 사진 그대로이므로 이름을 다시 띄우지 않는다.
    if (keepMotionRef.current) {
      keepMotionRef.current = false;
      nameAnim.stopAnimation();
      nameAnim.setValue(1);
      return;
    }
    nameAnim.stopAnimation();
    if (reduceMotion || spotCount < 1) {
      nameAnim.setValue(1);
      return;
    }
    nameAnim.setValue(0);
    const nameMotion = Animated.timing(nameAnim, {
      toValue: 1,
      duration: HERO_NAME_MS,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    });
    nameMotion.start();
    return () => {
      nameMotion.stop();
    };
  }, [heroIndex, destination, spotCount, reduceMotion, nameAnim]);

  // 여행지가 바뀌면 캐러셀을 첫 장으로 되돌린다. 검색으로 고른 경우에는 보던 사진이
  // 흐려지며 새 지역의 첫 사진이 나타난다. '여기로 정하기'는 사진이 그대로라 바뀌지 않는다.
  useEffect(() => {
    if (prevDestinationRef.current === destination) return;
    prevDestinationRef.current = destination;
    const from = shownSpotRef.current;
    goToSpot(0, false);
    // 사진이 없는 지역은 카드를 두지 않으므로 움직일 대상이 없다.
    if (reduceMotion || spots.length === 0) return;
    labelAnim.setValue(0);
    Animated.timing(labelAnim, {
      toValue: 1,
      duration: HERO_NAME_MS,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
    if (keepMotionRef.current) return;
    if (from && spots[0] && from.place !== spots[0].place) startFade(from);
  }, [destination, goToSpot, spots, reduceMotion, labelAnim, startFade]);

  // 위 효과가 바뀌기 전의 사진을 알 수 있도록 그 뒤에 기록한다.
  useEffect(() => {
    shownSpotRef.current = currentSpot;
  });

  // 흐려지는 중이 아닐 때는 덮개가 지금 보이는 사진을 미리 불러 두게 한다.
  // 손으로 넘기거나 여행지가 바뀐 경우에도 덮개가 따라간다.
  useEffect(() => {
    if (fadingRef.current) return;
    setOverlaySpot(currentSpot ?? null);
  }, [currentSpot]);

  // 고른 명소의 사진을 그대로 두고 지역만 정한다.
  const handlePickSpot = useCallback(() => {
    if (!currentSpot?.region) return;
    keepMotionRef.current = true;
    setPinned(currentSpot);
    onSelectSpot?.(currentSpot);
  }, [currentSpot, onSelectSpot]);

  // 손이 닿은 뒤에는 잠시 멈춘다. 사용자가 보고 있는 사진을 뺏지 않기 위해서다.
  const pauseHeroRotation = useCallback(() => {
    heroPausedUntilRef.current = Date.now() + HERO_RESUME_DELAY_MS;
  }, []);

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then(enabled => {
      if (!cancelled) setReduceMotion(enabled);
    });
    const sub = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotion,
    );
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, []);

  // 사진이 두 장 이상일 때만 일정 간격으로 다음 명소를 보여준다.
  useEffect(() => {
    if (spotCount < 2 || reduceMotion) return;

    const timer = setInterval(() => {
      if (Date.now() < heroPausedUntilRef.current) return;
      goToSpot((heroIndexRef.current + 1) % spotCount);
    }, HERO_ROTATE_MS);

    return () => clearInterval(timer);
  }, [spotCount, reduceMotion, goToSpot]);

  // 사진을 누르면 다음 명소로 넘어간다. 여행지 정하기는 아래 단추가 맡는다.
  const showNextSpot = useCallback(() => {
    if (spotCount < 2) return;
    pauseHeroRotation();
    goToSpot((heroIndexRef.current + 1) % spotCount);
  }, [spotCount, pauseHeroRotation, goToSpot]);

  // 사진을 뺀 나머지 높이는 사진 높이와 무관하다. 남는 만큼만 사진에 준다.
  const fitPhotoHeight = useCallback(() => {
    const { viewport, content } = sizeRef.current;
    if (!viewport || !content) return;
    const current = photoHeightRef.current;
    const fit = viewport - (content - current);
    const next = Math.round(
      Math.max(
        normalize(HERO_PHOTO_MIN),
        Math.min(normalize(HERO_PHOTO_MAX), fit),
      ),
    );
    if (next === current) return;
    photoHeightRef.current = next;
    // 다음 크기 알림이 오기 전에도 계산이 어긋나지 않게 높이 차이를 미리 반영한다.
    sizeRef.current.content = content + (next - current);
    setPhotoHeight(next);
  }, []);

  const isReady = isFormValid && !isCreating;
  const submitHint =
    isReady || isCreating
      ? ''
      : buildSubmitHint(destination, dateText, paxText);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={'#FFFFFF'} />

      <Header
        nickname={nickname}
        email={email}
        pendingRequestsCount={pendingRequestsCount}
        onNotificationPress={onNotificationPress}
        onNavigateProfile={onNavigateProfile}
        showDivider={false}
      />
      <View style={styles.headerGap} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContainer,
          { paddingBottom: normalize(24) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onLayout={event => {
          sizeRef.current.viewport = event.nativeEvent.layout.height;
          fitPhotoHeight();
        }}
        onContentSizeChange={(_, height) => {
          sizeRef.current.content = height;
          fitPhotoHeight();
        }}
      >
        {/* 명소 사진 카드: 사진 아래 흰 줄에 이름과 '여기로 정하기'를 둔다. 사진 위에 글자를 얹지 않는다. */}
        {spotCount > 0 && (
          <View style={styles.heroCard}>
            <View style={[styles.heroPhotoArea, { height: photoHeight }]}>
              <FlatList
                ref={flatListRef}
                data={spots}
                keyExtractor={item => `${item.region ?? ''}-${item.place}`}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                getItemLayout={(_, index) => ({
                  length: step,
                  offset: step * index,
                  index,
                })}
                onScrollBeginDrag={pauseHeroRotation}
                onScrollEndDrag={pauseHeroRotation}
                onMomentumScrollEnd={event => {
                  const index = Math.round(
                    event.nativeEvent.contentOffset.x / step,
                  );
                  heroIndexRef.current = index;
                  setHeroIndex(index);
                }}
                extraData={heroIndex}
                renderItem={({ item }) => (
                  <Touch
                    onPress={showNextSpot}
                    disabled={spotCount < 2}
                    accessibilityRole={spotCount > 1 ? 'button' : undefined}
                    accessibilityLabel={
                      spotCount > 1
                        ? `${item.place} 사진, 다음 명소 보기`
                        : `${item.place} 사진`
                    }
                    style={[styles.heroSlide, { width: cardWidth }]}
                  >
                    <FastImage
                      source={item.image}
                      style={styles.heroImage}
                      resizeMode={FastImage.resizeMode.cover}
                      accessible={false}
                    />
                  </Touch>
                )}
              />
              {overlaySpot && (
                <Animated.View
                  pointerEvents="none"
                  style={[styles.heroFadeOut, { opacity: fade }]}
                >
                  <FastImage
                    source={
                      overlaySpot.image as React.ComponentProps<
                        typeof FastImage
                      >['source']
                    }
                    style={styles.heroImage}
                    resizeMode={FastImage.resizeMode.cover}
                    accessible={false}
                  />
                </Animated.View>
              )}
              {spotCount > 1 && (
                <Animated.View
                  style={[styles.heroCounter, { opacity: labelAnim }]}
                  pointerEvents="none"
                >
                  <Text style={styles.heroCounterText}>
                    {`${heroIndex + 1} / ${spotCount}`}
                  </Text>
                </Animated.View>
              )}
            </View>

            <View style={styles.heroInfoRow}>
              <View style={styles.heroInfoText}>
                <Animated.Text
                  style={[
                    styles.placeAsk,
                    // 고르기 전에는 명소마다 지역이 달라 이름과 함께 바뀐다.
                    { opacity: destination ? labelAnim : nameAnim },
                  ]}
                  numberOfLines={1}
                >
                  {destination
                    ? `${
                        hasRegionSpots(destination)
                          ? destination
                          : destinationSido || destination
                      }의 대표 명소`
                    : `${currentSpot?.region ?? ''} 여행은 어떠세요?`}
                </Animated.Text>
                <Animated.Text
                  style={[
                    styles.placeTitle,
                    {
                      opacity: nameAnim,
                      transform: [
                        {
                          translateY: nameAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [normalize(6), 0],
                          }),
                        },
                      ],
                    },
                  ]}
                  numberOfLines={1}
                >
                  {currentSpot?.place}
                </Animated.Text>
              </View>
              {!destination && currentSpot && (
                <Touch
                  style={styles.pickButton}
                  onPress={handlePickSpot}
                  accessibilityRole="button"
                  accessibilityLabel={`여기로 정하기, ${
                    currentSpot.region ?? ''
                  } ${currentSpot.place}`}
                >
                  <Text style={styles.pickButtonText}>여기로 정하기</Text>
                </Touch>
              )}
            </View>
          </View>
        )}

        {resumableDraft && (
          <PlanRow
            title={`작성하던 ${resumableDraft.destination} 일정`}
            description={`${resumableDraft.placeCount}곳 담음`}
            actionLabel="이어서 만들기"
            actionA11yLabel={`작성하던 ${resumableDraft.destination} 일정 이어서 만들기`}
            onAction={resumableDraft.onResume}
            closeA11yLabel="작성하던 일정 버리기"
            onClose={resumableDraft.onDiscard}
          />
        )}
        {createdPlan && (
          <PlanRow
            title={`방금 만든 ${createdPlan.destination} 일정`}
            description={createdPlan.dateText}
            actionLabel="일정 보기"
            actionA11yLabel={`방금 만든 ${createdPlan.destination} 일정 보기`}
            onAction={createdPlan.onOpen}
            closeA11yLabel="방금 만든 일정 줄 닫기"
            onClose={createdPlan.onClose}
          />
        )}

        <View style={styles.formCard}>
          <View>
            <InputRow
              label="여행지"
              a11yLabel="여행지"
              value={destination}
              a11yPlaceholder="여행지를 선택해 주세요"
              icon={MapPin}
              onPress={onOpenSearchModal}
            />
            <View style={styles.formDivider} />
            <InputRow
              label="기간"
              a11yLabel="여행 기간"
              value={dateText}
              a11yPlaceholder="날짜를 선택해 주세요"
              icon={CalendarIcon}
              onPress={onOpenCalendar}
            />
            <View style={styles.formDivider} />
            <InputRow
              label="인원"
              a11yLabel="함께하는 인원"
              value={paxText}
              a11yPlaceholder="인원을 선택해 주세요"
              icon={UsersIcon}
              onPress={onOpenPaxModal}
            />
          </View>
        </View>

        {/* 다 채우기 전에는 회색으로 보인다. 눌러도 아무 일도 하지 않는다. */}
        <Touch
          big
          style={[
            styles.submitButton,
            (!isReady || isCreating) && styles.submitButtonMuted,
          ]}
          onPress={onCreateItinerary}
          disabled={isCreating}
          accessibilityRole="button"
          accessibilityLabel="나만의 일정 만들기"
          accessibilityState={{
            disabled: Boolean(isCreating),
            busy: Boolean(isCreating),
          }}
        >
          {isCreating && (
            <Spinner color={'#4B5563'} trackColor={'#D1D5DB'} />
          )}
          <Text
            style={[
              styles.submitButtonText,
              (!isReady || isCreating) && styles.submitButtonTextMuted,
            ]}
          >
            {isCreating ? '만드는 중…' : '나만의 일정 만들기'}
          </Text>
        </Touch>
        {submitHint !== '' && (
          <Text style={styles.submitHint}>{submitHint}</Text>
        )}
      </ScrollView>

      <SearchLocationModal
        visible={isSearchModalVisible}
        onClose={onCloseSearchModal}
        currentValue={destination}
        onSelect={onSelectLocation}
        onDone={onDoneSearchModal}
        doneAction={startDate && endDate ? 'last' : 'next'}
      />
      <CalendarModal
        visible={isCalendarVisible}
        onClose={onCloseCalendar}
        onConfirm={onConfirmCalendar}
        initialStartDate={startDate ?? undefined}
        initialEndDate={endDate ?? undefined}
        onDone={onDoneCalendar}
        doneAction={adults == null ? 'next' : 'last'}
      />
      <PaxModal
        visible={isPaxModalVisible}
        onClose={onClosePaxModal}
        onConfirm={onConfirmPax}
        initialAdults={adults ?? 1}
        initialChildren={children ?? 0}
      />
    </View>
  );
};
