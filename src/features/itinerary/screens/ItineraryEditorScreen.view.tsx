import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { normalize } from '../../../utils/normalize';
import { FIXED_SLOT_TEXT_SCALE } from '../../../utils/textScale';
import LinearGradient from 'react-native-linear-gradient';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Keyboard,
  useWindowDimensions,
} from 'react-native';
import Touch from '../../../components/ui/Touch';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { Place } from '../components/TimelineItem';
import { Spinner } from '../../../components/common/LoadingSpinner';
import ScheduleEditModal from '../components/ScheduleEditModal';
import PlaceRecommendationList, {
  type PlaceTab,
} from '../components/PlaceRecommendationList';
import PlaceDragGhost from '../components/PlaceDragGhost';
import PendingPlaceCard, {
  PENDING_CARD_HEIGHT,
} from '../components/editor/PendingPlaceCard';
import { findDropSlot } from '../utils/dropSlot';
import { Day } from '../contexts/ItineraryContext';
import { PLAN_NAME_MAX_LENGTH, SimpleWeatherInfo } from '../../../api/trips';
import ChatbotWindow from '../components/chatbot/ChatbotWindow';
import { useScreenInsets } from '../../../hooks/useScreenInsets';
import { useScreenReaderOn } from '../../../hooks/useScreenReaderOn';
import {
  styles,
  COLORS,
  MINUTE_HEIGHT,
  GRID_TOP_OFFSET,
  SHEET_HANDLE_HEIGHT,
} from './ItineraryEditorScreen.styles';
import {
  timeToMinutes,
  minutesToTime,
  formatDateLocal,
  DEFAULT_DAY_START,
  DEFAULT_DAY_END,
} from '../../../utils/timeUtils';
import MessageCircle from 'lucide-react-native/dist/esm/icons/message-circle';
import MapOutlineIcon from 'lucide-react-native/dist/esm/icons/map';
import ListChecks from 'lucide-react-native/dist/esm/icons/list-checks';
import CalendarDaysIcon from 'lucide-react-native/dist/esm/icons/calendar-days';
import ChevronLeft from 'lucide-react-native/dist/esm/icons/chevron-left';
import InfoIcon from 'lucide-react-native/dist/esm/icons/info';
import PlusIcon from 'lucide-react-native/dist/esm/icons/plus';
import Undo2 from 'lucide-react-native/dist/esm/icons/undo-2';
import Redo2 from 'lucide-react-native/dist/esm/icons/redo-2';
import UserPlusIcon from 'lucide-react-native/dist/esm/icons/user-plus';
import UsersIcon from 'lucide-react-native/dist/esm/icons/users';
import {
  useCoachmarkTarget,
  useCoachmarkTour,
} from '../coachmark/CoachmarkContext';
import {
  TutorialButton,
  TutorialNudge,
  useTutorialNudge,
} from '../coachmark/TutorialLauncher';
import type { PlaceDetailTarget } from '../components/PlaceDetailSheet';
import {
  AUTO_SCROLL_EDGE,
  AUTO_SCROLL_MAX_STEP,
  AUTO_SCROLL_MIN_STEP,
  AUTO_SCROLL_TICK_MS,
  PLACEMENT_BAND_HEIGHT,
  WEATHER_BAND_HEIGHT,
  toWindowY,
} from '../components/editor/editorConstants';
import { DAY_UNDERLINE_SPRING } from '../components/editor/daySwitch';
import ToolbarIconButton from '../components/editor/ToolbarIconButton';
import { EditorStateContext } from '../components/editor/EditorStateContext';
import {
  SHEET_SPRING,
  clampReleaseVelocity,
  getSheetSnaps,
  nearestSnap,
} from '../components/editor/sheetSnap';
import SheetCategoryRow from '../components/editor/SheetCategoryRow';
import TimelineTabScreen from '../components/editor/TimelineTabScreen';
import type { ConnectionNotice } from '../hooks/useConnectionNotice';

/**
 * 덮어 둔 겹이 손가락을 먹게 한다. 그냥 얹어 두기만 하면 리액트 네이티브는
 * 만지겠다고 나서지 않은 View를 그대로 통과시킨다.
 */
const claimTouch = () => true;

const FLOATING_BUTTON_SIZE = normalize(48);
const FLOATING_BUTTON_BOTTOM_OFFSET = 14;
/** 기다리는 장소 카드와 시트 사이의 틈. */
const PENDING_CARD_GAP = normalize(12);

export interface ItineraryEditorScreenViewProps {
  /** 저장된 장소를 아직 받는 중인가. 받기 전에는 빈 날인지 알 수 없다. */
  isPlanLoading?: boolean;
  days: Day[];
  selectedDayIndex: number;
  setSelectedDayIndex: (idx: number) => void;
  tripName: string;
  isEditingTripName: boolean;
  setIsEditingTripName: (visible: boolean) => void;
  setTripName: (value: string) => void;
  onSaveTripName: () => void;
  timelineScrollRef: React.RefObject<ScrollView | null>;
  formatDate: (date: Date) => string;
  handleUpdatePlaceTimes: (
    placeId: string,
    newStartMinutes: number,
    newEndMinutes: number,
  ) => void;
  handleDeletePlace: (placeId: string) => void;
  handleAddPlace: (place: Omit<Place, 'startTime' | 'endTime'>) => void;
  /** 장소가 어떤 곳인지 보여 주는 시트를 연다. 화면이 들고 있다. */
  onShowPlaceDetail?: (target: PlaceDetailTarget) => void;
  selectedDay: Day | null;
  isScheduleEditVisible: boolean;
  setScheduleEditVisible: (v: boolean) => void;
  onConfirmScheduleEdit: (updatedDays: any[]) => void;
  destination: string;
  onComplete: () => void;
  /** 저장하는 중. 완료 버튼이 진행 표시로 바뀐다. */
  isSaving?: boolean;
  /** 저장하거나 나가는 중. 화면은 그대로 두고 누르지 못하게 한다. */
  isLocked?: boolean;
  onOpenParticipants: () => void;
  onOpenMap: () => void;
  onOpenShare: () => void;
  onOpenChecklist: () => void;
  onOpenChatbot: () => void;
  isChatbotOpen?: boolean;
  /** 연결이 이어지지 않은 채일 때. 날씨 띠 자리에 안내를 띄운다. */
  connectionNotice?: ConnectionNotice;
  onCloseChatbot?: () => void;
  onChatbotApplied?: () => void;
  onUndo: () => void;
  onRedo?: () => void;
  participantsCount: number;

  planId: string | null;
  travelId?: number | null;
  onOpenDetail: (place: Place) => void;
  weatherMap: Record<string, SimpleWeatherInfo>;
  onOpenPlanInfo: () => void;
  onGoBack?: () => void;
  pendingPlace?: Omit<Place, 'startTime' | 'endTime'> | null;
  previewStartTime?: string | null;
  previewEndTime?: string | null;
  setPreviewStartTime?: (time: string | null) => void;
  setPreviewEndTime?: (time: string | null) => void;
  onCancelPlacement?: () => void;
  /** 끌어놓기로 시간까지 정해진 장소를 바로 담는다 */
  onPlaceAt?: (
    place: Omit<Place, 'startTime' | 'endTime'>,
    startTime: string,
    endTime: string,
  ) => void;
}

export default function ItineraryEditorScreenView({
  isPlanLoading = false,
  days,
  selectedDayIndex,
  setSelectedDayIndex,
  tripName,
  isEditingTripName,
  setIsEditingTripName,
  setTripName,
  onSaveTripName,
  onGoBack,
  timelineScrollRef,
  formatDate,
  handleUpdatePlaceTimes,
  handleDeletePlace,
  handleAddPlace,
  onShowPlaceDetail,
  selectedDay,
  isScheduleEditVisible,
  setScheduleEditVisible,
  onConfirmScheduleEdit,
  destination,
  onComplete,
  isSaving = false,
  isLocked = false,
  onOpenParticipants,
  onOpenMap,
  onOpenShare,
  onOpenChecklist,
  onOpenChatbot,
  isChatbotOpen = false,
  connectionNotice = null,
  onCloseChatbot,
  onChatbotApplied,
  onUndo,
  onRedo,
  participantsCount,
  planId,
  travelId,
  onOpenDetail,
  weatherMap,
  onOpenPlanInfo,
  pendingPlace,
  previewStartTime,
  previewEndTime,
  setPreviewStartTime,
  setPreviewEndTime,
  onCancelPlacement,
  onPlaceAt,
}: ItineraryEditorScreenViewProps) {
  const screenInsets = useScreenInsets(true);
  const isScreenReaderOn = useScreenReaderOn();
  // 요청이 겹치면 받는 중 표시가 일정보다 먼저 꺼진다. 날짜가 와야 다 받은 것이다.
  const isPlanPending = isPlanLoading || !selectedDay;

  // 첫 진입 안내가 짚을 자리들. 대상 쪽에서 이름표를 달아 두면 안내가 찾아간다.
  const placeSheetTarget = useCoachmarkTarget('placeSheet');
  const tutorialNudge = useTutorialNudge();
  const undoTarget = useCoachmarkTarget('undo');

  const [dayScrollContentWidth, setDayScrollContentWidth] = useState(0);
  const [dayScrollLayoutWidth, setDayScrollLayoutWidth] = useState(0);
  // 스크롤 위치는 프레임마다 바뀌므로 상태로 두지 않는다. 상태로 두면 탭을
  // 옆으로 미는 내내 편집 화면 전체가 다시 그려진다. 흐림 효과를 보일지만
  // 상태로 두어, 보일지 말지가 바뀔 때만 그린다.
  const dayScrollXRef = useRef(0);
  const [showLeftFade, setShowLeftFade] = useState(false);
  const [showRightFade, setShowRightFade] = useState(false);
  const dayTabsScrollRef = useRef<ScrollView>(null);
  const dayTabLayoutsRef = useRef<Record<number, { x: number; width: number }>>(
    {},
  );
  // 밑줄은 탭마다 따로 그리지 않고 하나를 선택한 탭 아래로 미끄러뜨린다.
  const underlineX = useSharedValue(0);
  const underlineWidth = useSharedValue(0);
  const underlineShown = useRef(false);
  const moveUnderline = useCallback(
    (index: number, animate: boolean) => {
      const layout = dayTabLayoutsRef.current[index];
      if (!layout) return;
      const inset = normalize(14);
      const x = layout.x + inset;
      const width = Math.max(0, layout.width - inset * 2);
      // 처음 자리는 미끄러져 오지 않고 그 자리에 놓는다.
      if (animate && underlineShown.current) {
        underlineX.value = withSpring(x, DAY_UNDERLINE_SPRING);
        underlineWidth.value = withSpring(width, DAY_UNDERLINE_SPRING);
      } else {
        underlineX.value = x;
        underlineWidth.value = width;
      }
      underlineShown.current = true;
    },
    [underlineX, underlineWidth],
  );
  useEffect(() => {
    moveUnderline(selectedDayIndex, true);
  }, [selectedDayIndex, moveUnderline]);
  const underlineStyle = useAnimatedStyle(() => ({
    width: underlineWidth.value,
    transform: [{ translateX: underlineX.value }],
  }));

  const updateDayFades = useCallback(
    (x: number) => {
      const scrollable = dayScrollContentWidth > dayScrollLayoutWidth;
      setShowLeftFade(scrollable && x > 5);
      setShowRightFade(
        scrollable && x < dayScrollContentWidth - dayScrollLayoutWidth - 5,
      );
    },
    [dayScrollContentWidth, dayScrollLayoutWidth],
  );
  useEffect(() => {
    updateDayFades(dayScrollXRef.current);
  }, [updateDayFades]);

  const scrollToDayTab = useCallback(
    (index: number) => {
      const layout = dayTabLayoutsRef.current[index];
      if (!layout || dayScrollLayoutWidth <= 0) return;

      const edgePadding = normalize(8);
      const visibleStart = dayScrollXRef.current;
      const visibleEnd = visibleStart + dayScrollLayoutWidth;
      let nextX = dayScrollXRef.current;

      if (layout.x < visibleStart + edgePadding) {
        nextX = layout.x - edgePadding;
      } else if (layout.x + layout.width > visibleEnd - edgePadding) {
        nextX = layout.x + layout.width - dayScrollLayoutWidth + edgePadding;
      }

      const maxScrollX = Math.max(
        0,
        dayScrollContentWidth - dayScrollLayoutWidth,
      );
      nextX = Math.max(0, Math.min(nextX, maxScrollX));

      if (Math.abs(nextX - dayScrollXRef.current) > 1) {
        dayTabsScrollRef.current?.scrollTo({ x: nextX, animated: true });
      }
    },
    [dayScrollContentWidth, dayScrollLayoutWidth],
  );

  // 여행 동선 화면에서 날짜를 넘기고 돌아왔을 때도 고른 날짜 탭이 보이게 한다.
  useEffect(() => {
    scrollToDayTab(selectedDayIndex);
  }, [scrollToDayTab, selectedDayIndex]);

  React.useEffect(() => {
    const keyboardDidHideListener = Keyboard.addListener(
      'keyboardDidHide',
      () => {
        if (isEditingTripName) {
          onSaveTripName();
        }
      },
    );

    return () => {
      keyboardDidHideListener.remove();
    };
  }, [isEditingTripName, onSaveTripName]);

  // 컨텍스트가 타임라인에 내려줘야 해서 메모보다 먼저 세운다.
  const [draggingPlace, setDraggingPlace] = useState<Omit<
    Place,
    'startTime' | 'endTime'
  > | null>(null);
  /** 집은 것이 아래에서 기다리던 카드인가. 목록에서 집었을 때와 달리 띠를 그대로 둔다. */
  const [isCardDragging, setCardDragging] = useState(false);
  const isCardDraggingRef = useRef(false);
  const [dropBlocked, setDropBlocked] = useState(false);
  // 손끝에 들린 카드가 따라갈 자리. 손이 움직일 때마다 다시 그리면 목록이
  // 통째로 다시 그려지므로 상태 대신 공유값으로 둔다.
  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const dragLift = useSharedValue(0);
  const [isTimelineItemDragging, setIsTimelineItemDragging] = useState(false);
  const handleTimelineItemDragStart = useCallback(() => {
    setIsTimelineItemDragging(true);
    // 가장자리 판정은 시간표가 화면 어디까지인지를 알아야 한다. 블록을 집을
    // 때도 재 둔다 - 장소를 집을 때만 재면 블록만 끌었을 때는 빈 값이다.
    measureGridRef.current?.();
  }, []);
  const handleTimelineItemDragEnd = useCallback(
    () => setIsTimelineItemDragging(false),
    [],
  );
  const gridViewRef = useRef<View>(null);
  /** 시간표 아래 여백에 쓰는, 손을 뗀 뒤의 시트 높이. */
  // 빈 날은 펴서 열린다. 자리를 재기 전에 접힌 시트의 단추가 잠깐 비치지 않게 0으로 두지 않는다.
  const [sheetRest, setSheetRest] = useState(
    isPlanPending || selectedDay?.places?.length ? 0 : 1,
  );

  // ── 가장자리에서 저절로 굴리기 ──
  /** 지금 얼마나 굴러가 있는지. 시간표가 알려 주는 값을 그대로 받아 둔다. */
  const timelineScrollY = useRef(0);
  /** 굴리는 동안 손끝이 머무는 자리. */
  const dragPointY = useRef(0);
  const autoScrollTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  /** 가장자리에서 집었을 때 집자마자 굴러가지 않게 잠가 둔다. */
  const autoScrollReady = useRef(true);

  /**
   * 가장자리 판정은 재어 둔 화면 크기를 읽어야 해서 아래쪽에서 만들어진다.
   * 위에서 먼저 쓰는 쪽은 ref를 건너 읽는다.
   */
  const autoScrollStepRef = useRef<((pointY: number) => number) | null>(null);
  /** 화면 크기를 다시 재는 손. 위에서 먼저 쓰는 쪽은 ref를 건너 읽는다. */
  const measureGridRef = useRef<(() => void) | null>(null);

  const handleTimelineScrollY = useCallback((offsetY: number) => {
    const moved = offsetY - timelineScrollY.current;
    timelineScrollY.current = offsetY;
    // 굴린 만큼 눈금판이 화면에서 밀린다. 끌고 있을 때만 따라 고치면 되고,
    // 그 밖에는 집는 순간 다시 재므로 건드리지 않는다.
    if (draggingRef.current && moved) gridTopRef.current -= moved;
  }, []);

  /**
   * 손끝 자리를 받아 시간표를 그만큼 굴리라고 시키고, 시킨 거리를 돌려준다.
   * 0이면 더 굴릴 곳이 없거나 가장자리 밖이라는 뜻이다.
   *
   * 시간표 안에서 블록을 끄는 쪽도 같은 자로 굴려야 하므로 여기 하나만 둔다.
   */
  const requestAutoScroll = useCallback(
    (pointY: number) => {
      const step = autoScrollStepRef.current?.(pointY) ?? 0;
      if (!step) return 0;
      const next = Math.max(0, timelineScrollY.current + step);
      if (next === timelineScrollY.current) return 0;
      timelineScrollRef.current?.scrollTo({ y: next, animated: false });
      return step;
    },
    [timelineScrollRef],
  );

  const getTimelineScrollY = useCallback(() => timelineScrollY.current, []);

  const stopAutoScroll = useCallback(() => {
    if (autoScrollTimer.current === null) return;
    clearInterval(autoScrollTimer.current);
    autoScrollTimer.current = null;
  }, []);

  const editorStateContextValue = useMemo(() => {
    return {
      timelineScrollRef,
      selectedDay,
      handleDeletePlace,
      handleUpdatePlaceTimes,
      onOpenDetail,
      onShowPlaceDetail,
      weatherMap,
      connectionNotice,
      handleAddPlace,
      planId,
      destination,
      travelId,
      onUndo,
      onRedo,
      pendingPlace,
      previewStartTime,
      previewEndTime,
      onCancelPlacement,
      onPlaceAt,
      isDragging: !!draggingPlace,
      isCardDragging,
      gridRef: gridViewRef,
      onTimelineScrollY: handleTimelineScrollY,
      requestAutoScroll,
      getTimelineScrollY,
      sheetInset:
        SHEET_HANDLE_HEIGHT +
        sheetRest +
        // 마지막 시간대도 기다리는 카드 위로 올려 볼 수 있게 한다.
        (pendingPlace ? PENDING_CARD_HEIGHT + PENDING_CARD_GAP : 0),
      onItemDragStart: handleTimelineItemDragStart,
      onItemDragEnd: handleTimelineItemDragEnd,
    };
  }, [
    timelineScrollRef,
    selectedDay,
    handleDeletePlace,
    handleUpdatePlaceTimes,
    onOpenDetail,
    onShowPlaceDetail,
    weatherMap,
    connectionNotice,
    handleAddPlace,
    planId,
    destination,
    travelId,
    onUndo,
    onRedo,
    pendingPlace,
    previewStartTime,
    previewEndTime,
    onCancelPlacement,
    onPlaceAt,
    draggingPlace,
    isCardDragging,
    sheetRest,
    handleTimelineItemDragStart,
    handleTimelineItemDragEnd,
    handleTimelineScrollY,
    requestAutoScroll,
    getTimelineScrollY,
  ]);

  // ── 장소 시트 ──
  // 손잡이를 끌면 높이가 손끝을 따라오고, 놓으면 가까운 자리에 붙는다.
  //
  // 높이는 공유값과 ref 두 곳에 둔다. 공유값에 쓴 값을 JS에서 바로 되읽으면
  // 아직 반영되지 않은 옛 값이 나와, 계산에 쓰는 쪽은 ref만 본다.
  const [placeTab, setPlaceTab] = useState<PlaceTab>('관광지');

  const sheetBody = useSharedValue(0);
  /** 접을 때 내려가는 거리. 높이가 아니라 위치만 옮겨야 손가락이 안 끊긴다. */
  const sheetShift = useSharedValue(0);

  const sheetHeightRef = useRef(0);
  /**
   * 열 수 있는 최대 높이. 워클릿(floatingAnimStyle)이 읽어야 해서 공유값으로도
   * 두지만, JS에서 값을 매기고 곧바로 되읽는 계산은 전부 ref만 본다 — 공유값을
   * 되읽으면 아직 반영되지 않은 옛 값(0)이 나와 처음 높이가 0으로 잘렸다.
   */
  const sheetMaxRef = useRef(0);
  const sheetMax = useSharedValue(0);
  const sheetStartRef = useRef(0);
  /** 처음 열 때 붙일 자리. 장소가 있는 날은 접어 시간표를 넓게 보이고, 빈 날은 목록을 편다. */
  const sheetStartSnap = useRef(
    isPlanPending || selectedDay?.places?.length ? 0 : 1,
  );
  /** 손잡이를 한 번이라도 잡았는가. 잡은 뒤에는 처음 높이로 되돌리지 않는다. */
  const sheetTouched = useRef(false);
  const bodyTop = useRef(0);
  const bodyHeight = useRef(0);
  // AI 창은 화면 맨 바깥에 서므로 본문이 시작하는 높이를 따로 알아야 한다.
  const [bodyOffset, setBodyOffset] = useState(0);
  const timelineTop = useRef(0);
  const gridTopRef = useRef(0);
  const bodyViewRef = useRef<View>(null);
  const timelineViewRef = useRef<View>(null);

  const setSheetHeight = useCallback(
    (height: number, animate = true, velocity = 0) => {
      const next = Math.max(0, Math.min(sheetMaxRef.current, height));
      sheetHeightRef.current = next;
      // 손을 뗀 속도를 이어받아 끌던 흐름 그대로 자리에 내려앉는다.
      sheetBody.value = animate
        ? withSpring(next, { ...SHEET_SPRING, velocity })
        : next;
      // 끄는 동안에는 시간표를 다시 짜지 않는다. 손을 뗀 자리에서만 맞춘다.
      if (animate) setSheetRest(next);
    },
    [sheetBody],
  );

  /**
   * 창을 열면 장소 시트를 맨 밑으로 접는다.
   *
   * 창이 시트 자리까지 내려오므로 펼쳐 둔 목록은 어차피 가린다. 접어 두면
   * 창이 그만큼 더 내려갈 수 있고, 닫을 때는 보고 있던 높이로 되돌린다.
   */
  const sheetBeforeChat = useRef<number | null>(null);
  useEffect(() => {
    if (isChatbotOpen) {
      if (sheetBeforeChat.current === null) {
        sheetBeforeChat.current = sheetHeightRef.current;
      }
      setSheetHeight(0);
      return;
    }
    if (sheetBeforeChat.current === null) return;
    setSheetHeight(sheetBeforeChat.current);
    sheetBeforeChat.current = null;
  }, [isChatbotOpen, setSheetHeight]);

  const snapPoints = useCallback(() => getSheetSnaps(sheetMaxRef.current), []);

  /** 접혀 있던 시트를 장소 목록이 보이는 높이로 편다. 이미 펴져 있으면 그대로 둔다. */
  const openPlaceList = useCallback(() => {
    if (sheetHeightRef.current > 1) return;
    sheetTouched.current = true;
    setSheetHeight(snapPoints()[1]);
  }, [setSheetHeight, snapPoints]);

  // 일정을 다 받으면 장소가 있는지 보고 처음 높이를 정한다.
  const wasPlanPending = useRef(isPlanPending);
  useEffect(() => {
    if (isPlanPending) {
      // 못 받아 다시 시도할 때도 다시 정한다.
      wasPlanPending.current = true;
      return;
    }
    if (!wasPlanPending.current) return;
    wasPlanPending.current = false;
    sheetStartSnap.current = selectedDay?.places?.length ? 0 : 1;
    if (!sheetTouched.current && sheetMaxRef.current > 0) {
      setSheetHeight(snapPoints()[sheetStartSnap.current]);
    }
  }, [isPlanPending, selectedDay, setSheetHeight, snapPoints]);

  // 빈 날로 넘어가면 넣을 장소가 보이게 편다. 같은 날에서 장소를 다 지웠을 때는 두고,
  // 놓을 자리를 고르는 중에는 시간표를 가리지 않는다.
  const shownDayIndex = useRef(selectedDayIndex);
  useEffect(() => {
    if (!selectedDay || shownDayIndex.current === selectedDayIndex) return;
    shownDayIndex.current = selectedDayIndex;
    if (isPlanPending || pendingPlace || selectedDay.places?.length) return;
    openPlaceList();
  }, [
    isPlanPending,
    selectedDay,
    selectedDayIndex,
    pendingPlace,
    openPlaceList,
  ]);

  // 사용법 안내의 첫 단계는 장소 목록을 짚는다. 접혀 있으면 짚을 목록이 없다.
  const activeTarget = useCoachmarkTour()?.activeTarget;
  useEffect(() => {
    if (activeTarget === 'placeSheet') openPlaceList();
  }, [activeTarget, openPlaceList]);

  /**
   * 시트 안 입력칸을 누르면 시트를 끝까지 올린다. 중간 높이에서는 자판이 입력칸을
   * 덮는다. 자판이 내려가면 보고 있던 높이로 되돌려 시간표가 다시 보이게 한다.
   */
  const sheetBeforeInput = useRef<number | null>(null);
  /** 도구 줄을 접고 펴며 본문 크기가 바뀔 때 시트가 늘 끝까지 따라가야 하는가. */
  const fillSheetRef = useRef(false);
  const handleSheetInputFocus = useCallback(() => {
    if (sheetBeforeInput.current === null) {
      sheetBeforeInput.current = sheetHeightRef.current;
    }
    sheetTouched.current = true;
    setSheetHeight(sheetMaxRef.current);
  }, [setSheetHeight]);
  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidHide', () => {
      if (sheetBeforeInput.current === null) return;
      setSheetHeight(sheetBeforeInput.current);
      sheetBeforeInput.current = null;
      fillSheetRef.current = false;
    });
    return () => subscription.remove();
  }, [setSheetHeight]);

  // 작은 화면에서는 자판이 뜨면 장소 시트나 AI 창에 남는 자리가 거의 없다.
  // 거기에 글을 쓰는 동안만 도구 줄과 일차 탭을 접어 자리를 내준다.
  const { height: winHeight } = useWindowDimensions();
  const isShortScreen = winHeight < normalize(700);
  const [isToolbarFolded, setToolbarFolded] = useState(false);
  useEffect(() => {
    if (!isShortScreen) return;
    const show = Keyboard.addListener('keyboardDidShow', () => {
      const isSheetInput = sheetBeforeInput.current !== null;
      if (!isChatbotOpen && !isSheetInput) return;
      fillSheetRef.current = isSheetInput;
      setToolbarFolded(true);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () =>
      setToolbarFolded(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, [isShortScreen, isChatbotOpen]);

  // 검색을 시작하면 자판이 내려가도 시트를 그대로 두어 결과를 넓게 보여 준다.
  const handleSheetSearch = useCallback(() => {
    sheetBeforeInput.current = null;
  }, []);

  /**
   * 장소를 짧게 누르면 시트를 접고, 그 장소가 아래에서 카드로 기다린다.
   * 화면 읽기에서는 카드 대신 시간을 고르는 창이 뜨므로 가릴 때만 접는다.
   */
  const handlePressPlace = useCallback(
    (place: Omit<Place, 'startTime' | 'endTime'>) => {
      handleAddPlace(place);
      sheetBeforeInput.current = null;
      fillSheetRef.current = false;
      Keyboard.dismiss();
      if (
        !isScreenReaderOn ||
        placeTab === '검색' ||
        sheetHeightRef.current > snapPoints()[1]
      ) {
        sheetTouched.current = true;
        setSheetHeight(0);
      }
    },
    [handleAddPlace, isScreenReaderOn, placeTab, setSheetHeight, snapPoints],
  );

  const measureGrid = useCallback(() => {
    bodyViewRef.current?.measureInWindow((_x, y) => {
      bodyTop.current = y;
    });
    timelineViewRef.current?.measureInWindow((_x, y) => {
      timelineTop.current = y;
    });
    gridViewRef.current?.measureInWindow((_x, y) => {
      gridTopRef.current = y;
    });
  }, []);

  const selectedDayDateStr = selectedDay
    ? formatDateLocal(selectedDay.date)
    : '';
  const hasTopBand =
    !!connectionNotice ||
    Boolean(selectedDay && weatherMap && weatherMap[selectedDayDateStr]);
  const hasPlacementBand =
    !!pendingPlace && (!draggingPlace || isCardDragging);
  /**
   * 3단계는 날씨 띠(또는 연결 끊김 안내)가 있으면 그 바로 밑, 없으면 일차 탭 바로 밑(8px)까지 올라온다.
   * 놓을 자리 안내 띠가 있으면 취소가 가려지지 않게 그 밑까지만 올라온다.
   */
  const sheetTopGap =
    (hasTopBand ? WEATHER_BAND_HEIGHT : normalize(8)) +
    (hasPlacementBand ? PLACEMENT_BAND_HEIGHT : 0);

  // 안내 띠가 끼거나 빠지면 눈금판이 그만큼 움직이므로 다시 잰다. 띠가 뜬 채로
  // 다른 장소를 끌기 시작하면 집는 순간에 잰 값이 낡는다.
  useEffect(() => {
    measureGrid();
  }, [hasPlacementBand, measureGrid]);

  const onBodyLayout = useCallback(
    (event: any) => {
      const { height, y } = event.nativeEvent.layout;
      bodyHeight.current = height;
      setBodyOffset(y ?? 0);
      const nextMax = Math.max(0, height - SHEET_HANDLE_HEIGHT - sheetTopGap);
      sheetMaxRef.current = nextMax;
      sheetMax.value = nextMax;
      // 화면이 뜨는 동안 몸통은 여러 번 재어진다. 그중 처음 잰 값이 실제보다
      // 작으면 그 1/3에 굳어 시트가 접힌 채로 열린 것처럼 보였다.
      // 손잡이를 잡기 전까지는 마지막으로 잰 크기에 맞춰 다시 연다.
      if (!sheetTouched.current && nextMax > 0) {
        // 스냅 자리와 같은 높이여야 첫 드래그가 안 튄다.
        setSheetHeight(getSheetSnaps(nextMax)[sheetStartSnap.current]);
      }
      if (fillSheetRef.current) {
        setSheetHeight(nextMax);
        // 검색한 뒤 자판이 내려가면 줄이 다시 펴진 크기에 한 번만 맞춘다.
        if (!isToolbarFolded) fillSheetRef.current = false;
      }
      measureGrid();
    },
    [setSheetHeight, measureGrid, sheetTopGap, sheetMax, isToolbarFolded],
  );

  useEffect(() => {
    if (bodyHeight.current > 0) {
      const newMax = Math.max(
        0,
        bodyHeight.current - SHEET_HANDLE_HEIGHT - sheetTopGap,
      );
      sheetMaxRef.current = newMax;
      sheetMax.value = newMax;
      if (sheetHeightRef.current > newMax) {
        setSheetHeight(newMax, true);
      }
    }
  }, [sheetTopGap, setSheetHeight, sheetMax]);

  const createSheetGesture = useCallback(
    () =>
      Gesture.Exclusive(
        Gesture.Pan()
          .runOnJS(true)
          // 창이 떠 있는 동안에는 시트도 잠근다. 시트는 창보다 위에 있어,
          // 올리면 잠가 둔 겹을 넘어 창을 덮는다.
          .enabled(!isTimelineItemDragging && !draggingPlace && !isChatbotOpen)
          // 아래로는 넓히지 않는다. 막대 줄 밑의 되돌리기·다시 실행·사용법 단추를
          // 눌렀을 때 시트가 같이 여닫히면 안 된다.
          .hitSlop({ top: 16, bottom: 0, left: 30, right: 30 })
          .onBegin(() => {
            sheetTouched.current = true;
            sheetStartRef.current = sheetHeightRef.current;
          })
          .onUpdate(e =>
            setSheetHeight(sheetStartRef.current - e.translationY, false),
          )
          .onEnd(e => {
            const current = sheetHeightRef.current;
            const points = snapPoints();
            const velocityY = e.velocityY;
            const translationY = e.translationY;
            // 위로 끌면 높이가 커지므로 손가락 속도와 부호가 반대다.
            const releaseVelocity = clampReleaseVelocity(-velocityY);

            // 빠른 스와이프(플릭) 또는 30px 이상의 명확한 드래그 방향 반영
            if (velocityY < -250 || translationY < -30) {
              const higherPoints = points.filter(p => p > current + 10);
              const target =
                higherPoints.length > 0
                  ? higherPoints[0]
                  : points[points.length - 1];
              setSheetHeight(target, true, releaseVelocity);
            } else if (velocityY > 250 || translationY > 30) {
              const lowerPoints = points.filter(p => p < current - 10);
              const target =
                lowerPoints.length > 0
                  ? lowerPoints[lowerPoints.length - 1]
                  : points[0];
              setSheetHeight(target, true, releaseVelocity);
            } else {
              setSheetHeight(
                nearestSnap(current, points),
                true,
                releaseVelocity,
              );
            }
          }),
        Gesture.Tap()
          .runOnJS(true)
          .enabled(!isTimelineItemDragging && !draggingPlace)
          .hitSlop({ top: 16, bottom: 0, left: 30, right: 30 })
          .onEnd(() => {
            sheetTouched.current = true;
            const points = snapPoints();
            const maxPoint = points[points.length - 1];
            const peekPoint = points[1] || Math.round(maxPoint / 3);
            // 접힌 상태면 2단계로, 이미 열려 있으면 최대로 확장, 최대면 다시 2단계로 전환
            if (sheetHeightRef.current <= 1) {
              setSheetHeight(peekPoint);
            } else if (sheetHeightRef.current >= maxPoint - 20) {
              setSheetHeight(peekPoint);
            } else {
              setSheetHeight(maxPoint);
            }
          }),
      ),
    [
      setSheetHeight,
      snapPoints,
      isTimelineItemDragging,
      draggingPlace,
      isChatbotOpen,
    ],
  );

  const sheetGesture = useMemo(createSheetGesture, [createSheetGesture]);

  const sheetAnimStyle = useAnimatedStyle(() => ({
    height: SHEET_HANDLE_HEIGHT + sheetBody.value,
    transform: [{ translateY: sheetShift.value }],
  }));

  /**
   * 떠 있는 단추가 손가락을 받지 않아야 하는 두 경우.
   *
   * 하나는 시트를 70% 넘게 올렸을 때 - 단추가 시트에 묻히므로 눌리면 시트
   * 위의 것을 누른 셈이 된다.
   *
   * 다른 하나는 장소를 집어 끌고 있을 때다. 이 단추들은 시간표 오른쪽 아래에
   * 떠 있어 블록의 연필·X와 자리가 겹친다. 끌던 카드를 그 위에 놓으면 놓을
   * 자리를 고른 것이 아니라 사용법이나 도우미가 열려 버린다.
   */
  const isSheetHigh =
    sheetRest >
    (bodyHeight.current - SHEET_HANDLE_HEIGHT - sheetTopGap || 400) * 0.7;
  const floatingPointerEvents =
    draggingPlace || isSheetHigh
      ? ('none' as const)
      : ('box-none' as const);

  const floatingAssistAnimStyle = useAnimatedStyle(() => {
    const hideAt = Math.max(
      0,
      sheetMax.value - FLOATING_BUTTON_BOTTOM_OFFSET - FLOATING_BUTTON_SIZE,
    );

    return {
      opacity: sheetBody.value >= hideAt ? 0 : 1,
      transform: [{ translateY: -sheetBody.value + sheetShift.value }],
    };
  });

  // ── 꾹 눌러 집고, 끌고, 놓기 ──
  const dayStartMinutes = timeToMinutes(
    selectedDay?.startTime || DEFAULT_DAY_START,
  );
  const dayEndMinutes = timeToMinutes(selectedDay?.endTime || DEFAULT_DAY_END);
  const gridOffsetMinutes = Math.floor(dayStartMinutes / 60) * 60;

  const FINGER_TARGET_OFFSET = 20;

  /**
   * 손가락의 화면 좌표를 시간표의 15분 눈금으로 옮긴다. 시간표 밖이면 null.
   *
   * 눈금판의 화면 좌표를 직접 재서 쓴다. 날씨 카드 여백이나 스크롤 값을
   * 더하고 빼며 맞추면 한 칸씩 어긋나기 쉽다.
   */
  const minutesAt = useCallback(
    (screenY: number) => {
      const absoluteY = toWindowY(screenY);
      const gridTop =
        gridTopRef.current ||
        bodyTop.current +
          (hasTopBand ? WEATHER_BAND_HEIGHT : normalize(8));
      const areaTop = timelineTop.current;
      // 시트가 접힌 뒤의 시간표 바닥. 손잡이 줄 위까지가 놓을 수 있는 자리다.
      const areaBottom =
        bodyTop.current + bodyHeight.current - SHEET_HANDLE_HEIGHT;
      if (!gridTop) return null;
      if (areaTop && absoluteY < areaTop) return null;
      if (bodyHeight.current && absoluteY > areaBottom) return null;

      const targetY = absoluteY - FINGER_TARGET_OFFSET;
      const minutes =
        (targetY - gridTop - GRID_TOP_OFFSET) / MINUTE_HEIGHT +
        gridOffsetMinutes;
      const snapped = Math.floor(minutes / 15) * 15;
      if (snapped + 60 < dayStartMinutes) return null;
      return Math.max(dayStartMinutes, Math.min(snapped, dayEndMinutes - 60));
    },
    [
      dayStartMinutes,
      dayEndMinutes,
      gridOffsetMinutes,
      hasTopBand,
    ],
  );

  /**
   * 손끝이 가리키는 자리를 점선으로 보여준다.
   *
   * 겹치면 조용히 옮기지 않고, 끄는 동안 이미 빈자리로 비켜선 점선을 보여준다 —
   * 손을 떼기 전에 결과가 보여야 놀라지 않는다.
   */
  const previewAt = useCallback(
    (absoluteY: number) => {
      const wanted = minutesAt(absoluteY);
      if (wanted === null) {
        setPreviewStartTime?.(null);
        setPreviewEndTime?.(null);
        setDropBlocked(false);
        return null;
      }

      const busy = (selectedDay?.places ?? []).map((p: Place) => ({
        start: timeToMinutes(p.startTime),
        end: timeToMinutes(p.endTime),
      }));
      const slot = findDropSlot(wanted, 60, busy, {
        min: dayStartMinutes,
        max: dayEndMinutes,
      });

      if (!slot) {
        setPreviewStartTime?.(null);
        setPreviewEndTime?.(null);
        setDropBlocked(true);
        return null;
      }

      setDropBlocked(false);
      setPreviewStartTime?.(minutesToTime(slot.start));
      setPreviewEndTime?.(minutesToTime(slot.end));
      return slot;
    },
    [
      minutesAt,
      selectedDay,
      dayStartMinutes,
      dayEndMinutes,
      setPreviewStartTime,
      setPreviewEndTime,
    ],
  );

  const draggingRef = useRef<Omit<Place, 'startTime' | 'endTime'> | null>(null);

  // 손을 떼면 미리보기 시간이 먼저 비워진다. 카드가 사라지는 동안 글자가 바뀌지
  // 않게 마지막 내용을 들고 있는다.
  const ghostSlot = useRef<{
    start?: string | null;
    end?: string | null;
    blocked: boolean;
  }>({ blocked: false });
  if (draggingRef.current) {
    ghostSlot.current = {
      start: previewStartTime,
      end: previewEndTime,
      blocked: dropBlocked,
    };
  }

  const handlePickUpPlace = useCallback(
    (
      place: Omit<Place, 'startTime' | 'endTime'>,
      absoluteY: number,
      absoluteX: number,
      fromCard = false,
    ) => {
      draggingRef.current = place;
      isCardDraggingRef.current = fromCard;
      // 카드는 시간표 아래 가장자리에서 집힌다. 한 번 벗어난 뒤에만 저절로 굴린다.
      autoScrollReady.current = !fromCard;
      setDraggingPlace(place);
      setCardDragging(fromCard);
      // 카드는 집힌 자리에서 그대로 떠오른다 - 튀어 들어오면 어디서 온 것인지
      // 알 수 없다.
      dragX.value = absoluteX;
      dragY.value = absoluteY;
      dragLift.value = withTiming(1, { duration: 140 });
      handleAddPlace(place);
      measureGrid();
      // 높이를 줄이면 목록이 짜부라지며 집고 있던 손가락이 끊긴다.
      // 자리는 그대로 두고 아래로 밀어 내려 손잡이 줄만 남긴다.
      sheetShift.value = withTiming(sheetHeightRef.current, {
        duration: 260,
        easing: Easing.out(Easing.cubic),
      });
    },
    [handleAddPlace, sheetShift, measureGrid, dragX, dragY, dragLift],
  );

  /**
   * 손끝이 시간표 위아래 가장자리에 들어오면 그쪽으로 조금씩 굴린다.
   *
   * 화면에 보이는 만큼만 놓을 자리로 쓸 수 있으면 붙잡은 카드를 멀리 있는
   * 시간대로 옮길 길이 없다. 가장자리에 가까울수록 빠르게 굴려, 손을 댄 채로
   * 시간표를 따라 내려가거나 올라갈 수 있게 한다.
   *
   * 끌고 있는 동안 시간표의 손가락 스크롤은 꺼 두지만, 여기서 시키는 것은
   * 코드가 직접 옮기는 것이라 그대로 움직인다.
   */
  const autoScrollStep = useCallback((screenY: number) => {
    const pointY = toWindowY(screenY);
    const top = timelineTop.current;
    const bottom = bodyTop.current + bodyHeight.current - SHEET_HANDLE_HEIGHT;
    if (!top || !bodyHeight.current) return 0;

    // 가장자리 안으로 들어온 깊이만큼 빨라진다. 경계에 걸치면 거의 멈춘 듯이,
    // 끝까지 밀면 가장 빠르게.
    const paced = (depth: number) =>
      Math.max(
        AUTO_SCROLL_MIN_STEP,
        Math.ceil(Math.min(1, depth) * AUTO_SCROLL_MAX_STEP),
      );

    if (pointY < top + AUTO_SCROLL_EDGE) {
      return -paced((top + AUTO_SCROLL_EDGE - pointY) / AUTO_SCROLL_EDGE);
    }
    if (pointY > bottom - AUTO_SCROLL_EDGE) {
      return paced((pointY - (bottom - AUTO_SCROLL_EDGE)) / AUTO_SCROLL_EDGE);
    }
    return 0;
  }, []);

  autoScrollStepRef.current = autoScrollStep;
  measureGridRef.current = measureGrid;

  const handleDragPlace = useCallback(
    (absoluteY: number, absoluteX: number) => {
      dragX.value = absoluteX;
      dragY.value = absoluteY;
      dragPointY.current = absoluteY;
      previewAt(absoluteY);

      const needsScroll = autoScrollStep(absoluteY) !== 0;
      if (!needsScroll) {
        autoScrollReady.current = true;
        stopAutoScroll();
        return;
      }
      if (!autoScrollReady.current) return;
      if (autoScrollTimer.current !== null) return;

      autoScrollTimer.current = setInterval(() => {
        if (autoScrollStep(dragPointY.current) === 0) {
          stopAutoScroll();
          return;
        }
        requestAutoScroll(dragPointY.current);
        previewAt(dragPointY.current);
      }, AUTO_SCROLL_TICK_MS);
    },
    [
      previewAt,
      dragX,
      dragY,
      autoScrollStep,
      stopAutoScroll,
      requestAutoScroll,
    ],
  );

  const finishDrag = useCallback(() => {
    isCardDraggingRef.current = false;
    setDraggingPlace(null);
    setCardDragging(false);
  }, []);

  const restoreSheet = useCallback(() => {
    stopAutoScroll();
    draggingRef.current = null;
    // 카드는 오므라들며 사라진 뒤에 치운다. 곧바로 지우면 놓은 자리에서
    // 툭 없어져 무엇이 어디로 갔는지 남지 않는다.
    dragLift.value = withTiming(0, { duration: 180 }, done => {
      if (done) runOnJS(finishDrag)();
    });
    setDropBlocked(false);
    sheetShift.value = withTiming(0, {
      duration: 260,
      easing: Easing.out(Easing.cubic),
    });
  }, [sheetShift, dragLift, stopAutoScroll, finishDrag]);

  /** 놓지 못했을 때. 카드를 끌던 중이면 장소를 버리지 않고 카드로 되돌린다. */
  const dropFailed = useCallback(() => {
    if (!isCardDraggingRef.current) {
      onCancelPlacement?.();
      return;
    }
    setPreviewStartTime?.(null);
    setPreviewEndTime?.(null);
  }, [onCancelPlacement, setPreviewStartTime, setPreviewEndTime]);

  const handleDropPlace = useCallback(
    (absoluteY: number, absoluteX: number) => {
      dragX.value = absoluteX;
      dragY.value = absoluteY;
      const slot = previewAt(absoluteY);
      const place = draggingRef.current;
      if (slot === null || !place) {
        dropFailed();
      } else {
        // handleAddPlace는 pendingPlace만 세우는 자리라 여기서는 쓰지 않는다.
        onPlaceAt?.(place, minutesToTime(slot.start), minutesToTime(slot.end));
      }
      restoreSheet();
    },
    [previewAt, onPlaceAt, dropFailed, restoreSheet, dragX, dragY],
  );

  useEffect(() => stopAutoScroll, [stopAutoScroll]);

  const handleCancelPickUp = useCallback(() => {
    dropFailed();
    restoreSheet();
  }, [dropFailed, restoreSheet]);

  // 끄는 도중 목록이 새 함수를 받으면 행이 다시 그려진다. 최신 함수는 ref로 두고
  // 목록에는 바뀌지 않는 껍데기만 넘긴다.
  const dragCallbacks = useRef({
    pickUp: handlePickUpPlace,
    drag: handleDragPlace,
    drop: handleDropPlace,
    cancel: handleCancelPickUp,
  });
  dragCallbacks.current = {
    pickUp: handlePickUpPlace,
    drag: handleDragPlace,
    drop: handleDropPlace,
    cancel: handleCancelPickUp,
  };

  const onPickUpStable = useCallback(
    (place: Omit<Place, 'startTime' | 'endTime'>, y: number, x: number) =>
      dragCallbacks.current.pickUp(place, y, x),
    [],
  );
  const onCardPickUpStable = useCallback(
    (place: Omit<Place, 'startTime' | 'endTime'>, y: number, x: number) =>
      dragCallbacks.current.pickUp(place, y, x, true),
    [],
  );
  const onDragStable = useCallback(
    (y: number, x: number) => dragCallbacks.current.drag(y, x),
    [],
  );
  const onDropStable = useCallback(
    (y: number, x: number) => dragCallbacks.current.drop(y, x),
    [],
  );
  const onCancelStable = useCallback(() => dragCallbacks.current.cancel(), []);

  if (!selectedDay) {
    // 불러오는 동안과 못 열었을 때는 이 위를 덮는 창이 알린다.
    return <View style={styles.container} />;
  }

  const toolbarTools = (
    <View style={styles.toolbarRightGroup}>
      {/* 보기 화면과 같은 순서로 둔다. 동선, 체크리스트, (접속자), 공유 */}
      <ToolbarIconButton
        onPress={onOpenMap}
        label="여행 동선"
        caption="동선"
      >
        <MapOutlineIcon color={'#4B5563'} size={20} strokeWidth={1.75} />
      </ToolbarIconButton>
      <ToolbarIconButton
        onPress={onOpenChecklist}
        label="준비물"
        caption="준비물"
      >
        <ListChecks color={'#4B5563'} size={20} strokeWidth={1.75} />
      </ToolbarIconButton>
      <ToolbarIconButton
        onPress={onOpenParticipants}
        label="현재 편집자"
        caption="편집자"
        // 혼자일 때는 숫자를 띄우지 않는다.
        badgeCount={participantsCount > 1 ? participantsCount : 0}
      >
        <UsersIcon color={'#4B5563'} size={20} strokeWidth={1.75} />
      </ToolbarIconButton>
      <ToolbarIconButton
        onPress={onOpenShare}
        label="공유 및 초대"
        caption="초대"
      >
        <UserPlusIcon color={'#4B5563'} size={20} strokeWidth={1.75} />
      </ToolbarIconButton>
    </View>
  );

  // 완료는 이름 길이와 상관없이 제목 줄 오른쪽 끝에 고정한다.
  // 이름을 고치는 동안에는 그 자리를 확인 단추가 쓰므로 숨긴다.
  const doneButton = (
    <Touch
      style={styles.doneButton}
      onPress={onComplete}
      hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
      accessibilityRole="button"
      disabled={isLocked}
      accessibilityLabel={isSaving ? '저장하는 중' : '편집 완료'}
      accessibilityState={{ disabled: isLocked, busy: isSaving }}
    >
      {/* 글자를 자리에 남겨 버튼 너비가 바뀌지 않게 한다. */}
      <Text style={[styles.doneButtonText, isSaving && styles.doneTextHidden]}>
        완료
      </Text>
      {isSaving && (
        <Spinner
          color={COLORS.white}
          trackColor="transparent"
          style={styles.doneSpinner}
        />
      )}
    </Touch>
  );

  // AI 창이 떠 있는 동안은 어두워진 뒤 화면을 화면 읽기가 읽지 않게 한다.
  const behindChatbot = isChatbotOpen ? 'no-hide-descendants' : 'auto';

  return (
    <View
      style={[styles.container, screenInsets]}
      pointerEvents={isLocked ? 'none' : 'auto'}
    >
      {/* 위 줄은 뒤로가기, 일정 이름, 완료이고 아래 줄은 도구다. 이름 길이와
          상관없이 두 줄로 고정해서 줄이 바뀌며 화면이 움직이지 않는다. */}
      <View
        style={styles.topToolbar}
        importantForAccessibility={behindChatbot}
      >
        <View style={styles.toolbarTitleRow}>
          <Touch
            style={styles.toolbarBackButton}
            onPress={() => onGoBack?.()}
            accessibilityRole="button"
            accessibilityLabel="뒤로 가기"
          >
            <ChevronLeft size={24} color={COLORS.text} />
          </Touch>
          <View style={styles.toolbarLeftGroup}>
            {isEditingTripName ? (
              // 글자 폭을 재서 입력칸을 늘리면 칠 때마다 한 박자 늦게 따라온다.
              // 줄 폭을 그대로 채우면 늘어날 것이 없어 글자와 같이 움직인다.
              <View style={styles.toolbarTitleInputWrap}>
                <TextInput
                  value={tripName}
                  onChangeText={setTripName}
                  onBlur={onSaveTripName}
                  onSubmitEditing={onSaveTripName}
                  autoFocus
                  numberOfLines={1}
                  maxLength={PLAN_NAME_MAX_LENGTH}
                  returnKeyType="done"
                  style={styles.toolbarTitleInput}
                  placeholder="일정 이름"
                  placeholderTextColor={COLORS.placeholder}
                  selectionColor={COLORS.primary}
                />
                <Text
                  style={[
                    styles.toolbarTitleCounter,
                    tripName.length >= PLAN_NAME_MAX_LENGTH &&
                      styles.toolbarTitleCounterFull,
                  ]}
                >
                  {tripName.length}/{PLAN_NAME_MAX_LENGTH}
                </Text>
              </View>
            ) : (
              <Touch
                accessibilityRole="button"
                accessibilityLabel={`일정 이름 수정, ${tripName}`}
                onPress={() => setIsEditingTripName(true)}
                hitSlop={{ top: 7, bottom: 7 }}
                style={styles.toolbarTitleButton}
              >
                <Text style={styles.toolbarTitleText} numberOfLines={1}>
                  {tripName}
                </Text>
              </Touch>
            )}

            {/* 이름을 고치는 동안에는 입력칸이 줄 끝까지 쓰므로 치운다. */}
            {!isEditingTripName && (
              <ToolbarIconButton
                onPress={onOpenPlanInfo}
                label="일정 정보"
              >
                <InfoIcon color={COLORS.textMuted} size={16} strokeWidth={2} />
              </ToolbarIconButton>
            )}
          </View>

          {!isEditingTripName && doneButton}

          {/* 키보드의 완료 말고도 끝낼 자리를 눈에 보이게 둔다. */}
          {isEditingTripName && (
            <Touch
              style={styles.toolbarTitleConfirm}
              onPress={() => {
                Keyboard.dismiss();
                onSaveTripName();
              }}
              accessibilityRole="button"
              accessibilityLabel="일정 이름 저장"
            >
              <Text style={styles.toolbarTitleConfirmText}>확인</Text>
            </Touch>
          )}
        </View>

        <View style={[styles.toolbarToolsRow, isToolbarFolded && styles.folded]}>
          {/* 기간 바꾸기는 일정 자체를 바꾸는 도구라 맨 앞에 두고 구분선으로 나눈다. */}
          <ToolbarIconButton
            onPress={() => setScheduleEditVisible(true)}
            label="일정 기간 편집"
            caption="기간"
          >
            <CalendarDaysIcon color="#4B5563" size={20} strokeWidth={1.75} />
          </ToolbarIconButton>
          <View style={styles.toolbarDivider} />
          {toolbarTools}
        </View>
      </View>

      <View
        style={[styles.dayTabsWrapper, isToolbarFolded && styles.folded]}
        importantForAccessibility={behindChatbot}
      >
        <ScrollView
          ref={dayTabsScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.dayTabsContainer}
          style={styles.dayTabsScroll}
          onContentSizeChange={w => setDayScrollContentWidth(w)}
          onLayout={e => setDayScrollLayoutWidth(e.nativeEvent.layout.width)}
          onScroll={e => {
            const x = e.nativeEvent.contentOffset.x;
            dayScrollXRef.current = x;
            updateDayFades(x);
          }}
          scrollEventThrottle={16}
        >
          {days.map((day, index) => {
            const isSelected = selectedDayIndex === index;

            return (
              <Touch
                key={index}
                style={[styles.dayTab, isSelected && styles.dayTabSelected]}
                onPress={() => setSelectedDayIndex(index)}
                onLayout={event => {
                  const { x, width } = event.nativeEvent.layout;
                  dayTabLayoutsRef.current[index] = { x, width };
                  if (isSelected) moveUnderline(index, false);
                }}
                // 보이는 높이는 36이라 눌림 영역만 44로 넓힌다. 위는 도구 줄과
                // 겹치지 않게 덜 넓힌다.
                hitSlop={{ top: 2, bottom: 6, left: 2, right: 2 }}
                accessibilityRole="button"
                accessibilityLabel={`${day.dayNumber}일차 ${formatDate(
                  day.date,
                )}`}
                accessibilityState={{ selected: isSelected }}
              >
                <Text
                  style={[
                    styles.dayTabDayNumber,
                    isSelected && styles.dayTabDayNumberSelected,
                  ]}
                >
                  {day.dayNumber}일차
                </Text>
                <Text
                  style={[
                    styles.dayTabDateInline,
                    isSelected && styles.dayTabDateInlineSelected,
                  ]}
                >
                  {formatDate(day.date)}
                </Text>
              </Touch>
            );
          })}
          <Animated.View
            pointerEvents="none"
            style={[styles.dayTabIndicator, underlineStyle]}
          />
        </ScrollView>

        {showLeftFade && (
          <LinearGradient
            colors={['rgba(255, 255, 255, 0.95)', 'rgba(255, 255, 255, 0)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.dayTabsFadeOverlay, styles.dayTabsFadeOverlayLeft]}
            pointerEvents="none"
          />
        )}

        {showRightFade && (
          <LinearGradient
            colors={['rgba(255, 255, 255, 0)', 'rgba(255, 255, 255, 0.95)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.dayTabsFadeOverlay, styles.dayTabsFadeOverlayRight]}
            pointerEvents="none"
          />
        )}
      </View>

      <EditorStateContext.Provider value={editorStateContextValue}>
        <View
          style={styles.editorBody}
          importantForAccessibility={behindChatbot}
          ref={bodyViewRef}
          onLayout={onBodyLayout}
        >
          <View
            style={styles.editorTimeline}
            ref={timelineViewRef}
            testID="editor-timeline"
          >
            <TimelineTabScreen />
          </View>

          {/* 시간표 위에는 AI 도우미만 남긴다. 되돌리기·다시 실행·사용법은 시트
            머릿줄로 내렸다. 시트 높이를 따라 움직여서 시트를 올려도 가려지지
            않는다.

            창이 떠 있는 동안에는 이 단추도 치운다. 창이 이 자리까지 내려와
            겹치고, 닫기는 창 머릿줄의 X가 맡는다.

            장소를 놓는 동안에도 치운다. 기다리는 카드와 겹친다. */}
          {!isChatbotOpen && !pendingPlace && !draggingPlace && (
            <Animated.View
              pointerEvents={floatingPointerEvents}
              style={[styles.floatingAssistContainer, floatingAssistAnimStyle]}
            >
              {/* 처음 온 사람에게 한 번 권하는 말풍선. 시트 머릿줄 안에서는
                시트에 잘려서 여기에 띄운다. */}
              <TutorialNudge nudge={tutorialNudge} />
              {/* 웹과 같은 토글이다 - 열려 있으면 같은 자리에서 X로 바뀐다. */}
              <Touch
                testID="btn-chatbot"
                style={styles.floatingChatButton}
                onPress={onOpenChatbot}
                accessibilityRole="button"
                accessibilityLabel="AI 여행 도우미"
                hitSlop={6}
              >
                <MessageCircle color={COLORS.white} size={24} />
                <View pointerEvents="none" style={styles.floatingChatBadge}>
                  <Text
                    style={styles.floatingChatBadgeText}
                    maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
                  >
                    AI
                  </Text>
                </View>
              </Touch>
            </Animated.View>
          )}

          {/* 짧게 누른 장소가 기다리는 카드. 끄는 동안 떼어 내면 잡고 있던 손이
              끊기므로 감추기만 한다. */}
          {hasPlacementBand && pendingPlace && !isScreenReaderOn && (
            <Animated.View
              pointerEvents={isSheetHigh ? 'none' : 'box-none'}
              style={[
                styles.pendingCardContainer,
                { bottom: SHEET_HANDLE_HEIGHT + PENDING_CARD_GAP },
                floatingAssistAnimStyle,
              ]}
            >
              <PendingPlaceCard
                place={pendingPlace}
                isHidden={isCardDragging}
                onPickUp={onCardPickUpStable}
                onDrag={onDragStable}
                onDrop={onDropStable}
                onCancel={onCancelStable}
              />
            </Animated.View>
          )}

          <Animated.View
            ref={placeSheetTarget}
            style={[styles.placeSheet, sheetAnimStyle]}
          >
            <GestureDetector gesture={sheetGesture}>
              <View
                style={styles.sheetGrabArea}
                accessibilityRole="adjustable"
                accessibilityLabel="추천 장소 크기 조절"
              >
                <View style={styles.sheetGrabber} />
              </View>
            </GestureDetector>

            {/* 머릿줄 양 끝의 단추. 막대 잡는 자리 위에 따로 얹는다. 가운데 막대와
              떨어져 있고, 시간표를 가리지도 완료 버튼 옆에 붙지도 않는다. */}
            <View style={styles.sheetHeaderLeft}>
              <Touch
                ref={undoTarget}
                testID="btn-undo"
                style={styles.sheetHeaderButton}
                onPress={onUndo}
                accessibilityRole="button"
                accessibilityLabel="실행 취소"
              >
                <Undo2 color={COLORS.textLabel} size={24} strokeWidth={1.75} />
              </Touch>
              {!!onRedo && (
                <Touch
                  testID="btn-redo"
                  style={styles.sheetHeaderButton}
                  onPress={onRedo}
                  accessibilityRole="button"
                  accessibilityLabel="다시 실행"
                >
                  <Redo2
                    color={COLORS.textLabel}
                    size={24}
                    strokeWidth={1.75}
                  />
                </Touch>
              )}
            </View>
            {sheetRest === 0 &&
              !pendingPlace &&
              !draggingPlace &&
              !isChatbotOpen && (
                <View pointerEvents="box-none" style={styles.sheetHeaderCenter}>
                  <Touch
                    testID="btn-open-places"
                    style={styles.sheetAct}
                    onPress={openPlaceList}
                    accessibilityRole="button"
                    hitSlop={6}
                  >
                    <PlusIcon size={16} color={COLORS.text} strokeWidth={2.2} />
                    <Text style={styles.sheetOpenText}>장소 추가</Text>
                  </Touch>
                </View>
              )}
            <View style={styles.sheetHeaderRight}>
              <TutorialButton nudge={tutorialNudge} />
            </View>

            <SheetCategoryRow selected={placeTab} onSelect={setPlaceTab} />

            <View style={styles.sheetBody}>
              <PlaceRecommendationList
                onAddPlace={handleAddPlace}
                onShowDetail={onShowPlaceDetail}
                destination={destination}
                travelId={travelId ?? null}
                hideTabs
                selectedTab={placeTab}
                onSelectTab={setPlaceTab}
                onPressPlace={handlePressPlace}
                onPickUpPlace={onPickUpStable}
                onDragPlace={onDragStable}
                onDropPlace={onDropStable}
                onCancelPickUp={onCancelStable}
                onInputFocus={handleSheetInputFocus}
                onSearch={handleSheetSearch}
              />
            </View>
          </Animated.View>
        </View>
      </EditorStateContext.Provider>

      {/* 창은 제자리에 선다. 단추 묶음처럼 추천 장소 시트를 따라 올리면
        날짜 탭 밑으로 파고들고, 시트를 끝까지 올렸을 때 같이 투명해져서
        보이지도 않는 채로 탭을 가로챈다. 시트가 올라오면 그 위로 뜨게
        두는 편이 창답고 예측도 된다.

        뒤는 화면 전체를 잠근다. 시간표만 덮으면 위쪽 도구와 날짜 탭이 밝게
        남아 눌러도 되는 것처럼 보인다. 그래서 막은 화면 맨 바깥에 깔고, 창은
        본문이 시작하는 높이에 맞춘다. 창에 무엇을 시켜 놓고 뒤에서 같은 것을
        고치면 어느 쪽이 맞는지 알 수 없다. 닫기는 창 머릿줄의 X가 맡는다.

        닫아도 창은 그대로 붙여 두고 그리지만 않는다. 떼어 내면 주고받던
        이야기가 같이 사라져, 다시 열 때마다 처음부터 다시 물어야 한다.
        닫혀 있는 동안 이 겹은 비어 있어 손가락이 그대로 지나간다. */}
      {isChatbotOpen && (
        <View
          testID="chatbot-scrim"
          style={styles.chatbotScrim}
          onStartShouldSetResponder={claimTouch}
        />
      )}
      <View
        pointerEvents="box-none"
        style={[
          styles.chatbotAnchor,
          {
            top: bodyOffset,
            bottom: SHEET_HANDLE_HEIGHT + screenInsets.paddingBottom,
          },
        ]}
      >
        <ChatbotWindow
          onShowPlace={
            onShowPlaceDetail
              ? place =>
                  place.contentId
                    ? onShowPlaceDetail({
                        contentId: String(place.contentId),
                        name: place.title,
                        address: place.addr1,
                      })
                    : undefined
              : undefined
          }
          visible={isChatbotOpen}
          planId={planId ?? null}
          onClose={onCloseChatbot ?? onOpenChatbot}
          days={days}
          dayNumber={selectedDayIndex + 1}
          onApplied={onChatbotApplied}
          onShowDay={dayNumber =>
            setSelectedDayIndex(
              Math.max(0, Math.min(dayNumber, days.length) - 1),
            )
          }
        />
      </View>

      {/* 집은 장소가 손끝에 들려 시간표까지 따라간다. 화면 맨 위에 얹어야
          시트와 시간표 어느 쪽 위로도 지나갈 수 있다. */}
      <PlaceDragGhost
        place={draggingPlace}
        startTime={ghostSlot.current.start}
        endTime={ghostSlot.current.end}
        blocked={ghostSlot.current.blocked}
        x={dragX}
        y={dragY}
        lift={dragLift}
      />

      <ScheduleEditModal
        visible={isScheduleEditVisible}
        initialDays={days.map(d => ({
          timetableId: d.timetableId,
          date: d.date,
          startTime: d.startTime,
          endTime: d.endTime,
          places: d.places,
        }))}
        onClose={() => setScheduleEditVisible(false)}
        onConfirm={onConfirmScheduleEdit}
      />
    </View>
  );
}
