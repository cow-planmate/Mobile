import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { Modal, AppState } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAlert } from '../../../contexts/AlertContext';
import Toast from 'react-native-toast-message';
import axios from 'axios';
import { resolveApiUrl } from '../../../utils/apiUrl';
import {
  setAdjustNothing,
  setAdjustResize,
} from '../../../utils/softInputMode';
import { AppStackParamList } from '../../../navigation/types';
import { Place } from '../components/TimelineItem';
import { useWebSocket } from '../../../contexts/WebSocketContext';
import { useItinerary } from '../contexts/ItineraryContext';
import { usePlaces } from '../contexts/PlacesContext';
import { useAuthStore } from '../../../store/useAuthStore';
import { useItineraryEditor } from '../hooks/useItineraryEditor';
import { useQueryClient } from '@tanstack/react-query';
import { usePlanOwnership } from '../../../hooks/usePlanOwnership';
import { useRequireLogin } from '../../../hooks/useRequireLogin';
import type { LoginPromptReason } from '../../../store/useLoginPromptStore';
import { useDraftHistory } from '../hooks/useDraftHistory';
import { useOfflineHistory } from '../hooks/useOfflineHistory';
import { useGuestDraftAutosave } from '../hooks/useGuestDraftAutosave';
import { promoteGuestDraft } from '../utils/promoteGuestDraft';
import { createFullPlan } from '../../../api/trips';
import { invalidatePlanCaches } from '../../../hooks/planCache';
import {
  formatDateLocal,
  formatShortMonthDayWeekday,
  normalizeTime,
  timeToMinutes,
  minutesToTime,
  DEFAULT_DAY_START,
  DEFAULT_DAY_END,
} from '../../../utils/timeUtils';
import { isTempPlaceId, toLocalTime } from '../utils/planSyncPayload';
import type { TimeTableDtoPayload } from '../utils/planSyncPayload';
import { previewSave, toEndMinutes } from '../utils/placeEditTime';
import { getDisplayErrorMessage } from '../../../utils/errorHandler';
import { showToastAfterClose } from '../../../utils/toast';
import {
  buildScheduleEditSync,
  mergeScheduleEditDays,
} from '../utils/scheduleEditSync';
import { SimpleWeatherInfo, fetchWeather } from '../../../api/trips';
import { useWeatherWaitGate } from '../hooks/useWeatherWaitGate';
import ItineraryEditorScreenView from './ItineraryEditorScreen.view';
import { ShareModal, AirplaneLoading } from '../../../components/common';
import ItineraryEditorLoading from '../components/ItineraryEditorLoading';
import PlanInfoModal from '../components/PlanInfoModal';
import { afterDialogClose } from '../../../utils/afterDialogClose';
import PlaceEditModal from '../components/PlaceEditModal';
import PlaceDetailSheet, {
  type PlaceDetailTarget,
} from '../components/PlaceDetailSheet';
import ParticipantsModal from '../components/ParticipantsModal';
import PlanMapModal from '../components/PlanMapModal';
import ChecklistSheet from '../components/checklist/ChecklistSheet';
import EditAccessGate from '../components/EditAccessGate';
import { EditRequestPrompt } from '../../notification';
import { useConnectionNotice } from '../hooks/useConnectionNotice';
import { CoachmarkProvider, EditorCoachmark } from '../coachmark';
import { openViewAfterEdit } from '../utils/openViewAfterEdit';
import type { CoachmarkTargetId } from '../coachmark';

type Props = NativeStackScreenProps<AppStackParamList, 'ItineraryEditor'>;

/** 다시 연결되며 보낸 내 변경이 서버를 돌아 화면에 닿기까지 기다리는 시간. */
const SETTLE_DELAY_MS = 500;

export default function ItineraryEditorScreen({ route, navigation }: Props) {
  const { showAlert } = useAlert();
  const currentUser = useAuthStore(state => state.user);
  const {
    isOwner: isPlanOwner,
    canEdit: canEditServer,
    isResolved: isMembershipResolved,
  } = usePlanOwnership(route.params.planId);
  // 로그인하지 않은 사람이 기기에서 짜는 임시 일정. 서버 일정 번호가 없다.
  // 로그인 여부가 아니라 화면 파라미터로 판단한다 - 로그인하는 순간에도 이 화면이
  // 일정 정보가 없다고 되돌려 보내면 안 된다.
  const isDraft = !!route.params.isDraft && !route.params.planId;
  const canEdit = isDraft || canEditServer;
  const requireLogin = useRequireLogin();
  // 저장되지 않은 일정에서는 공유·체크리스트·챗봇·경로를 쓸 수 없다. 누르면 로그인을 권한다.
  const guestGate = useCallback(
    (reason: LoginPromptReason, action: () => void) => {
      if (isDraft) {
        requireLogin(reason, () => undefined);
        return;
      }
      action();
    },
    [isDraft, requireLogin],
  );
  const queryClient = useQueryClient();
  const {
    days,
    selectedDayIndex,
    setSelectedDayIndex,
    tripName,
    setTripName,
    isEditingTripName,
    setIsEditingTripName,
    timelineScrollRef,
    formatDate,
    handleUpdatePlaceTimes,
    handleDeletePlace,
    handleAddPlace,
    selectedDay,
    planMetadata,
    fetchPlanDetails,
    isInitialPlanLoading,
    isPlanLoadFailed,
    retryPlanLoad,
  } = useItineraryEditor(route, navigation);

  // 비회원 임시 일정은 편집할 때마다 기기에 저장한다.
  const {
    flush: flushGuestDraft,
    suspend: suspendGuestDraft,
    resume: resumeGuestDraft,
  } = useGuestDraftAutosave({
    enabled: isDraft && !isInitialPlanLoading,
    days,
    planName: tripName,
    meta: {
      destination: route.params.destination ?? '',
      destinationId: route.params.travelId ?? 0,
      adults: route.params.adults ?? 1,
      children: route.params.children ?? 0,
    },
  });

  const [isSaving, setIsSaving] = useState(false);
  const isSavingRef = useRef(false);
  const [pendingPlace, setPendingPlace] = useState<any>(null);
  const [previewStartTime, setPreviewStartTime] = useState<string | null>(null);
  const [previewEndTime, setPreviewEndTime] = useState<string | null>(null);

  useEffect(() => {
    if (route.params?.pendingPlace) {
      setPendingPlace(route.params.pendingPlace);
      setPreviewStartTime(null);
      setPreviewEndTime(null);
      navigation.setParams({ pendingPlace: undefined } as any);
    }
  }, [route.params?.pendingPlace, navigation]);

  const handleAddPlaceOverride = useCallback(
    (place: Omit<Place, 'startTime' | 'endTime'>) => {
      setPendingPlace(place);
      setPreviewStartTime(null);
      setPreviewEndTime(null);
    },
    [],
  );

  /**
   * 끌어놓기로 자리를 정해 바로 담는다.
   *
   * handleAddPlace 자리에는 pendingPlace만 세우는 override가 들어가 있어서,
   * 끌어놓기가 그 함수를 부르면 아무것도 담기지 않는다. 시간이 이미 정해진
   * 경우를 위한 길을 따로 낸다.
   */
  const handlePlacePlaceAt = useCallback(
    (
      place: Omit<Place, 'startTime' | 'endTime'>,
      startTime: string,
      endTime: string,
    ) => {
      handleAddPlace({ ...place, startTime, endTime } as any);
      setPendingPlace(null);
      setPreviewStartTime(null);
      setPreviewEndTime(null);
    },
    [handleAddPlace],
  );

  const handleCancelPlacement = useCallback(() => {
    setPendingPlace(null);
    setPreviewStartTime(null);
    setPreviewEndTime(null);
  }, []);

  const [isPlanInfoVisible, setPlanInfoVisible] = useState(false);
  const [isBacking, setIsBacking] = useState(false);
  /** 임시 일정을 저장하고 일정 보기로 넘어간 뒤. 뒤에서 다시 받는 동안 화면을 덮지 않는다. */
  const [isMovedToView, setIsMovedToView] = useState(false);
  const isBackingRef = useRef(false);
  const isCompletingRef = useRef(false);

  const handleGoBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  // 일정 ID 없이 열리면 편집할 일정이 없다. 예전에는 완료할 때 서버에 새로 만들었지만
  // 이제 모든 진입 경로가 먼저 일정을 만들어 ID를 넘기므로, 만들지 않고 안내 후 돌아간다.
  const missingPlanAlertedRef = useRef(false);
  useEffect(() => {
    if (route.params.planId || isDraft || missingPlanAlertedRef.current) return;
    missingPlanAlertedRef.current = true;
    showAlert({
      title: '일정을 열 수 없어요',
      message: '일정 정보를 찾지 못했어요.\n내 일정에서 다시 열어 주세요.',
      buttons: [
        {
          text: '확인',
          onPress: () => {
            isBackingRef.current = true;
            navigation.goBack();
          },
        },
      ],
    });
  }, [route.params.planId, isDraft, navigation, showAlert]);

  // 새로 만드는 일정(planId 없음)은 판정 대상이 아니다. 소유/편집 목록 갱신이 끝난
  // 뒤에만 권한 없음으로 단정한다 — 갱신 중에는 직전 목록이 남아 오판이 난다.
  // 한 번 단정했으면 갱신하는 동안에도 유지한다. 그러지 않으면 화면이 깜빡인다.
  const wasAccessDeniedRef = useRef(false);
  const isAccessDenied =
    !!route.params.planId &&
    !canEdit &&
    (isMembershipResolved || wasAccessDeniedRef.current);
  wasAccessDeniedRef.current = isAccessDenied;

  const handleRefreshMembership = useCallback(() => {
    if (queryClient) {
      void invalidatePlanCaches(queryClient);
    }
  }, [queryClient]);

  const {
    updatePlaceDetails,
    addPlaceToDay,
    setDays,
    reorderPlacesInDay,
    settleOfflineOverlaps,
    setLastAddedPlaceId,
  } = useItinerary();
  const {
    connect,
    leaveRoom,
    onlineUsers,
    sendMessage,
    isConnected,
    subscribeToMessages,
    unsubscribeFromMessages,
    noteServerEdit,
  } = useWebSocket();
  const { fetchAllRecommendations, resetPlaces } = usePlaces();
  const planId = route.params.planId;
  const destination = route.params.destination;
  const [isScheduleEditVisible, setScheduleEditVisible] = useState(false);
  const scheduleEditBaseRef = useRef(days);
  const [isShareModalVisible, setShareModalVisible] = useState(false);
  const [isChecklistVisible, setChecklistVisible] = useState(false);
  const [isChatbotVisible, setChatbotVisible] = useState(false);
  const [isPlaceEditModalVisible, setPlaceEditModalVisible] = useState(false);
  /** 지금 열어 둔 장소 상세. 추천 목록·시간표 블록·챗봇 셋이 같은 시트를 쓴다. */
  const [placeDetail, setPlaceDetail] = useState<PlaceDetailTarget | null>(
    null,
  );
  const [editingPlace, setEditingPlace] = useState<any>(null);
  const [isParticipantsVisible, setParticipantsVisible] = useState(false);
  const [isMapPreviewVisible, setMapPreviewVisible] = useState(false);

  // 완료로 화면을 벗어났다가 되돌아오면 저장 확인을 다시 살린다.
  // 복구하지 않으면 남은 변경분이 다음 이탈 때 조용히 사라진다.
  useEffect(
    () =>
      navigation.addListener('focus', () => {
        isCompletingRef.current = false;
        setIsMovedToView(false);
      }),
    [navigation],
  );

  // 장소 시트와 AI 창은 스스로 자판을 피한다. 화면까지 줄면 시트 높이가 흔들린다.
  useEffect(() => {
    const offFocus = navigation.addListener('focus', setAdjustNothing);
    const offBlur = navigation.addListener('blur', setAdjustResize);
    return () => {
      offFocus();
      offBlur();
      setAdjustResize();
    };
  }, [navigation]);

  const saveTripNameOnLeaveRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', e => {
      if (isCompletingRef.current) {
        return;
      }

      if (isBackingRef.current) {
        return;
      }

      // 편집이 막힌 화면에는 저장할 변경사항이 없다.
      if (isAccessDenied) {
        return;
      }

      if (isSaving) {
        e.preventDefault();
        return;
      }

      if (days.length === 0) {
        return;
      }

      // 장소를 넣고 옮기고 지우는 것도, 일정 이름도 실시간 동기화로 그때그때
      // 저장된다. 저장된 일정은 묻지 않고 바로 나간다.
      if (!isDraft) {
        // 이름을 고치던 중이면 그 이름까지 저장하고 나간다.
        saveTripNameOnLeaveRef.current?.();
        if (!route.params.createdFromHome) return;
      }

      e.preventDefault();

      const leave = () => {
        isBackingRef.current = true;
        setIsBacking(true);
        leaveRoom();

        setTimeout(() => {
          setIsBacking(false);
          if (route.params.createdFromHome && !isDraft) {
            navigation.replace('Profile', { scrollToItinerary: true });
          } else {
            navigation.dispatch(e.data.action);
          }
          isBackingRef.current = false;
        }, 100);
      };

      if (!isDraft) {
        leave();
        return;
      }

      showAlert({
        title: '편집을 마칠까요?',
        message:
          '작성하던 일정은 이 기기에 저장돼요.\n다음에 앱을 열면 이어서 할 수 있어요.',
        buttons: [
          {
            text: '계속 편집',
            style: 'cancel',
            onPress: () => {},
          },
          {
            text: '나가기',
            style: 'default',
            onPress: leave,
          },
        ],
      });
    });

    return () => {
      unsubscribe();
    };
  }, [
    days.length,
    leaveRoom,
    isAccessDenied,
    isDraft,
    isSaving,
    navigation,
    route.params.createdFromHome,
    showAlert,
  ]);

  const [weatherMap, setWeatherMap] = useState<
    Record<string, SimpleWeatherInfo>
  >({});

  // 일정 응답을 기다리지 않고 이전 화면에서 받은 날짜로 날씨를 먼저 요청한다.
  // 응답의 날짜가 다르면 아래 effect가 다시 요청한다.
  const routeStartDate = route.params.startDate
    ? formatDateLocal(new Date(route.params.startDate))
    : '';
  const routeEndDate = route.params.endDate
    ? formatDateLocal(new Date(route.params.endDate))
    : '';
  const weatherRangeStart =
    days.length > 0 ? formatDateLocal(days[0].date) : routeStartDate;
  const weatherRangeEnd =
    days.length > 0
      ? formatDateLocal(days[days.length - 1].date)
      : routeEndDate;

  const buildPlanSyncPayload = useCallback(
    (targetPlanId: string, planName: string) => ({
      planId: targetPlanId,
      planName,
      adultCount: planMetadata?.adultCount ?? route.params.adults ?? 1,
      childCount: planMetadata?.childCount ?? route.params.children ?? 0,
    }),
    [planMetadata, route.params.adults, route.params.children],
  );

  const syncedTripNameRef = useRef<string | null>(null);
  // 임시 일정은 서버에 저장된 이름이 없어, 고치기 전 이름을 따로 기억해 둔다.
  const nameBeforeEditRef = useRef('');
  useEffect(() => {
    if (!isEditingTripName && tripName.trim()) {
      nameBeforeEditRef.current = tripName;
    }
  }, [isEditingTripName, tripName]);
  useEffect(() => {
    if (planMetadata?.planName) {
      syncedTripNameRef.current = planMetadata.planName;
    }
  }, [planMetadata?.planName]);

  const weatherDestinationId =
    (route.params as any)?.destinationId ||
    route.params.travelId ||
    planMetadata?.destinationId ||
    null;

  // 현재 날씨 요청 조건이 아직 결과(성공·실패)를 받지 못했는지 렌더 중에 바로 계산한다.
  const weatherKey =
    weatherDestinationId && weatherRangeStart && weatherRangeEnd
      ? `${weatherDestinationId}|${weatherRangeStart}|${weatherRangeEnd}`
      : '';
  const [settledWeatherKey, setSettledWeatherKey] = useState('');
  const isWaitingWeather = useWeatherWaitGate(
    !isInitialPlanLoading && days.length > 0,
    weatherKey !== '' && settledWeatherKey !== weatherKey,
  );

  // 끊긴 동안 날씨를 받지 못했으면 다시 연결됐을 때 한 번 더 받는다.
  const isWeatherFailedRef = useRef(false);
  const [weatherRetryCount, setWeatherRetryCount] = useState(0);
  useEffect(() => {
    if (!isConnected || !isWeatherFailedRef.current) return;
    setWeatherRetryCount(count => count + 1);
  }, [isConnected]);

  useEffect(() => {
    isWeatherFailedRef.current = false;
    if (!weatherDestinationId || !weatherRangeStart || !weatherRangeEnd) {
      setWeatherMap({});
      return;
    }

    const startDate = weatherRangeStart;
    const endDate = weatherRangeEnd;

    const controller = new AbortController();

    fetchWeather(
      Number(weatherDestinationId),
      startDate,
      endDate,
      controller.signal,
    )
      .then(res => {
        if (controller.signal.aborted) return;
        const map: Record<string, SimpleWeatherInfo> = {};
        if (res && Array.isArray(res.weather)) {
          res.weather.forEach(w => {
            map[w.date] = w;
          });
        }
        setWeatherMap(map);
      })
      .catch(error => {
        if (controller.signal.aborted) return;

        console.warn('날씨 조회 실패:', error);
        isWeatherFailedRef.current = true;
        setWeatherMap({});
      })
      .finally(() => {
        if (controller.signal.aborted) return;
        setSettledWeatherKey(weatherKey);
      });

    return () => {
      controller.abort();
    };
  }, [
    weatherDestinationId,
    weatherRangeStart,
    weatherRangeEnd,
    weatherKey,
    weatherRetryCount,
  ]);

  const hasInitialFetchedRef = useRef(false);
  // 일정 보기로 넘어가도 이 화면은 뒤에 남아 있다. 보이는 동안만 알린다.
  const isFocused = useIsFocused();
  const connectionNotice = useConnectionNotice(
    isConnected,
    !!planId && !isAccessDenied && isFocused,
  );
  const isConnectedRef = useRef(isConnected);
  isConnectedRef.current = isConnected;

  const fetchPlanDetailsRef = useRef(fetchPlanDetails);
  fetchPlanDetailsRef.current = fetchPlanDetails;

  useEffect(() => {
    if (!planId) return;
    // 비멤버는 서버가 룸 입장을 거부한다 — 재연결만 반복하므로 아예 붙지 않는다.
    if (isAccessDenied) return;

    const resyncIfDisconnected = () => {
      if (isConnectedRef.current) return;
      void fetchPlanDetailsRef.current();
    };

    connect(planId);

    const unsubscribeFocus = navigation.addListener('focus', () => {
      connect(planId);
      if (hasInitialFetchedRef.current) {
        resyncIfDisconnected();
      } else {
        hasInitialFetchedRef.current = true;
      }
    });

    const handleAppStateChange = (nextAppState: string) => {
      if (nextAppState === 'active') {
        if (!navigation.isFocused()) return;
        connect(planId);
        resyncIfDisconnected();
      } else if (nextAppState === 'background') {
        leaveRoom();
      }
    };

    const appStateSubscription = AppState.addEventListener(
      'change',
      handleAppStateChange,
    );

    return () => {
      unsubscribeFocus();
      appStateSubscription.remove();
      leaveRoom();
    };
  }, [planId, connect, leaveRoom, isAccessDenied, navigation]);

  useEffect(() => {
    if (!isConnected) return;
    let isCancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // 그사이 다른 사람이 바꾼 것까지 받은 뒤에 겹친 장소를 정리한다.
    void Promise.resolve(fetchPlanDetailsRef.current()).then(() => {
      if (isCancelled) return;
      timer = setTimeout(settleOfflineOverlaps, SETTLE_DELAY_MS);
    });
    return () => {
      isCancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [isConnected, settleOfflineOverlaps]);

  const cancelNameEditRef = useRef(() => {});
  useEffect(() => () => cancelNameEditRef.current(), []);
  const isEditingTripNameRef = useRef(isEditingTripName);
  isEditingTripNameRef.current = isEditingTripName;

  useEffect(() => {
    const handlePlanMessage = (msg: any) => {
      if (!msg) return;

      const entity = msg.entity || msg.target;
      const action = msg.action || msg.type;
      if (entity !== 'plan' || action === 'delete') return;

      const raw =
        msg.planDtos ||
        msg.plans ||
        (msg.data ? msg.data.planDtos || msg.data.plans : null);
      const list = Array.isArray(raw) ? raw : raw ? [raw] : [];

      const remoteName = list.find((dto: any) => dto?.planName)?.planName;
      if (!remoteName || isEditingTripNameRef.current) return;

      syncedTripNameRef.current = remoteName;
      setTripName((prev: string) => (prev === remoteName ? prev : remoteName));
    };

    subscribeToMessages(handlePlanMessage);
    return () => {
      unsubscribeFromMessages(handlePlanMessage);
    };
  }, [subscribeToMessages, unsubscribeFromMessages, setTripName]);

  const fetchedDestIdRef = useRef<number | null>(null);

  const recommendationDestId =
    (route.params as any)?.destinationId ||
    route.params.travelId ||
    planMetadata?.destinationId ||
    null;

  useEffect(() => {
    if (!recommendationDestId) return;
    if (fetchedDestIdRef.current === recommendationDestId) return;

    fetchedDestIdRef.current = recommendationDestId;
    fetchAllRecommendations(recommendationDestId);
  }, [recommendationDestId, fetchAllRecommendations]);

  useEffect(() => {
    return () => {
      resetPlaces();
      fetchedDestIdRef.current = null;
    };
  }, [resetPlaces]);

  const selectedDayIdRef = useRef<number | undefined>(undefined);
  selectedDayIdRef.current = days[selectedDayIndex]?.timetableId;
  const editingDayIdRef = useRef<number | undefined>(undefined);

  const handleOpenDetail = useCallback((place: Place) => {
    editingDayIdRef.current = selectedDayIdRef.current;
    setEditingPlace(place);
    setPlaceEditModalVisible(true);
  }, []);

  // 자정을 넘기는 장소를 이어 넣는다: 오늘은 24:00까지(호출하는 쪽이 맞춘다),
  // 나머지는 다음 일차 00:00부터 같은 장소로 새로 넣는다.
  const continueOnNextDay = useCallback(
    (
      place: any,
      tailEndTime: string,
      memo?: string,
      /** 오늘 쪽이 시작하는 시각. 하루 시작보다 이르면 범위를 그만큼 넓힌다. */
      headStartTime?: string,
    ) => {
      const today = days[selectedDayIndex];
      const tomorrow = days[selectedDayIndex + 1];
      if (!today || !tomorrow) return;

      // 하루 범위를 먼저 넓혀야 시간표 밖으로 밀려나 사라지지 않는다.
      const rangeUpdates: Partial<TimeTableDtoPayload>[] = [];
      const widen = (
        index: number,
        day: typeof today,
        range: { startTime?: string; endTime?: string },
      ) => {
        setDays(prev =>
          prev.map((d, i) => (i === index ? { ...d, ...range } : d)),
        );
        if (planId && day.timetableId != null) {
          rangeUpdates.push({
            timeTableId: day.timetableId,
            planId,
            ...(range.startTime
              ? { timeTableStartTime: toLocalTime(range.startTime) }
              : {}),
            ...(range.endTime
              ? { timeTableEndTime: toLocalTime(range.endTime) }
              : {}),
          });
        }
      };
      // 오늘은 끝을 24:00까지, 시작은 이어 넣는 장소가 들어갈 만큼(정시로 내림) 넓힌다.
      // 시작을 넓히지 않으면 하루 시작보다 이른 장소가 시간표 밖에 놓여 보이지 않는다.
      const todayRange: { startTime?: string; endTime?: string } = {};
      if (timeToMinutes(today.endTime || DEFAULT_DAY_END) < 24 * 60) {
        todayRange.endTime = '24:00:00';
      }
      if (headStartTime) {
        const headStart = Math.floor(timeToMinutes(headStartTime) / 60) * 60;
        if (headStart < timeToMinutes(today.startTime || DEFAULT_DAY_START)) {
          todayRange.startTime = `${minutesToTime(headStart)}:00`;
        }
      }
      if (todayRange.startTime || todayRange.endTime) {
        widen(selectedDayIndex, today, todayRange);
      }
      if (timeToMinutes(tomorrow.startTime || DEFAULT_DAY_START) > 0) {
        widen(selectedDayIndex + 1, tomorrow, { startTime: '00:00:00' });
      }
      if (rangeUpdates.length > 0) {
        sendMessage('update', 'timetable', rangeUpdates);
      }

      addPlaceToDay(selectedDayIndex + 1, {
        ...place,
        id: place?.placeRefId,
        memo: memo ?? place?.memo,
        startTime: '00:00',
        endTime: normalizeTime(tailEndTime),
      });
    },
    [days, selectedDayIndex, setDays, sendMessage, planId, addPlaceToDay],
  );

  // 카드를 하루 끝(24:00)보다 더 끌어 늘리면, 넘긴 만큼을 다음 일차에 이어 넣을지 묻는다.
  // 취소하면 24:00까지로 줄어든 채 그대로 둔다(예전 동작).
  const handleUpdatePlaceTimesWithSplit = useCallback(
    (
      placeId: string,
      newStartMinutes: number,
      newEndMinutes: number,
      overflowMinutes?: number,
    ) => {
      handleUpdatePlaceTimes(placeId, newStartMinutes, newEndMinutes);
      if (!overflowMinutes || overflowMinutes < 15) return;
      const place = days[selectedDayIndex]?.places.find(p => p.id === placeId);
      if (!place || selectedDayIndex >= days.length - 1) return;

      const tail = minutesToTime(overflowMinutes);
      showAlert({
        title: '다음 일차로 이어서 넣을까요?',
        message: `오늘은 24:00까지, 다음 일차에는\n00:00 ~ ${tail}으로 나눠 넣어요.\n따로 수정하고 삭제할 수 있어요.`,
        buttons: [
          { text: '그대로 두기', style: 'cancel' },
          {
            text: '이어서 넣기',
            onPress: () => continueOnNextDay(place, tail),
          },
        ],
      });
    },
    [
      handleUpdatePlaceTimes,
      days,
      selectedDayIndex,
      showAlert,
      continueOnNextDay,
    ],
  );

  /** 창을 연 뒤 다른 사람이 지웠으면 없다. 서버 번호를 받기 전에 연 장소는 새 번호로 찾는다. */
  const findLivePlace = useCallback(
    (place: Place) => {
      const places = days[selectedDayIndex]?.places ?? [];
      return (
        places.find(p => p.id === place.id) ??
        (isTempPlaceId(place.id)
          ? places.find(
              p =>
                p.placeRefId === place.placeRefId &&
                p.startTime === place.startTime,
            )
          : undefined)
      );
    },
    [days, selectedDayIndex],
  );

  // 묻는 창이 떠 있는 동안에도 일정은 바뀐다. 누른 순간의 일정으로 다시 판단한다.
  const handlePlaceSaveRef = useRef<
    (savedPlace: any, readd?: boolean) => boolean | void
  >(() => {});

  const handlePlaceSave = useCallback(
    (savedPlace: any, readd = false): boolean | void => {
      const livePlace = findLivePlace(editingPlace);
      const today = days[selectedDayIndex];
      // 그 일차까지 지워졌으면 넣을 곳이 없다. 묻지 않고 저장하지 못했다고 알린다.
      if (
        !livePlace &&
        today &&
        today.timetableId === editingDayIdRef.current
      ) {
        const { overnightEndTime, startTime, memo } = savedPlace;
        const endTime = overnightEndTime ? '24:00' : savedPlace.endTime;
        if (!readd) {
          const { shifted } = previewSave(
            [...today.places, editingPlace as Place],
            editingPlace.id,
            timeToMinutes(startTime),
            toEndMinutes(endTime),
            overnightEndTime
              ? 24 * 60
              : timeToMinutes(today.endTime || DEFAULT_DAY_END),
            timeToMinutes(today.startTime || DEFAULT_DAY_START),
          );
          const others =
            shifted.length > 1 ? ` 외 ${shifted.length - 1}곳` : '';
          showAlert({
            title: '장소를 다시 넣고 저장할까요?',
            message:
              '수정하는 사이 다른 사람이 이 장소를 삭제했어요.\n넣지 않으면 수정한 내용은 사라져요.',
            note: shifted[0]
              ? `다시 넣으면 ${shifted[0].name}${others} 시간도 함께 바뀌어요.`
              : undefined,
            backOnlyCloses: true,
            buttons: [
              {
                text: '넣지 않고 닫기',
                onPress: () => {
                  setPlaceEditModalVisible(false);
                  setEditingPlace(null);
                },
              },
              {
                text: '다시 넣기',
                onPress: () => handlePlaceSaveRef.current(savedPlace, true),
              },
            ],
          });
          return false;
        }
        if (overnightEndTime) {
          continueOnNextDay(editingPlace, overnightEndTime, memo, startTime);
        }
        addPlaceToDay(selectedDayIndex, {
          ...editingPlace,
          id: editingPlace.placeRefId,
          memo,
          startTime: normalizeTime(startTime),
          endTime: normalizeTime(endTime),
        });
        setPlaceEditModalVisible(false);
        setEditingPlace(null);
        showToastAfterClose({
          type: 'success',
          text1: '장소를 다시 넣었어요',
          position: 'top',
        });
        return;
      }
      if (!livePlace) {
        setPlaceEditModalVisible(false);
        setEditingPlace(null);
        showToastAfterClose({
          type: 'error',
          text1: '저장하지 못했어요',
          text2: '다른 사람이 이 장소를 삭제했어요',
          position: 'top',
        });
        return;
      }
      const updatedPlace = { ...savedPlace, id: livePlace.id };
      // 자정을 넘기는 장소: 오늘은 24:00까지, 나머지는 다음 일차 00:00부터 이어 넣는다.
      if (updatedPlace.overnightEndTime) {
        if (!days[selectedDayIndex + 1]) return;
        continueOnNextDay(
          editingPlace,
          updatedPlace.overnightEndTime,
          updatedPlace.memo,
          updatedPlace.startTime,
        );
        updatePlaceDetails(selectedDayIndex, updatedPlace.id, {
          startTime: normalizeTime(updatedPlace.startTime),
          endTime: '24:00',
          memo: updatedPlace.memo,
          name: updatedPlace.name,
          address: updatedPlace.address,
        });
        setPlaceEditModalVisible(false);
        setEditingPlace(null);
        return;
      }

      const values = {
        startTime: normalizeTime(updatedPlace.startTime),
        endTime: normalizeTime(updatedPlace.endTime),
        memo: updatedPlace.memo,
        name: updatedPlace.name,
        address: updatedPlace.address,
      };
      const changes = Object.fromEntries(
        Object.entries(values).filter(([key, value]) => {
          const original =
            key === 'startTime' || key === 'endTime'
              ? normalizeTime(editingPlace?.[key])
              : editingPlace?.[key];
          return value !== original;
        }),
      );
      if (Object.keys(changes).length > 0) {
        updatePlaceDetails(selectedDayIndex, updatedPlace.id, changes);
      }

      setPlaceEditModalVisible(false);
      setEditingPlace(null);
    },
    [
      updatePlaceDetails,
      addPlaceToDay,
      continueOnNextDay,
      findLivePlace,
      showAlert,
      days,
      selectedDayIndex,
      editingPlace,
    ],
  );
  handlePlaceSaveRef.current = handlePlaceSave;

  const handleSaveTripName = useCallback(async () => {
    setIsEditingTripName(false);
    // 이름을 모두 지우고 끝내면 빈 제목이 화면에 남는다. 저장되어 있던 이름으로 되돌린다.
    if (!tripName.trim()) {
      const previousName = syncedTripNameRef.current || nameBeforeEditRef.current;
      if (previousName) setTripName(previousName);
      return;
    }
    if (!planId) return;
    if (tripName === syncedTripNameRef.current) return;

    const lastSyncedName = syncedTripNameRef.current;
    sendMessage('update', 'plan', buildPlanSyncPayload(planId, tripName));
    syncedTripNameRef.current = tripName;

    if (isPlanOwner && !isConnected) {
      try {
        await axios.patch(resolveApiUrl(`/api/plan/${planId}/name`), {
          planName: tripName,
        });
      } catch (err) {
        // 인터넷이 끊긴 것이면 위에서 쌓아 둔 변경이 다시 연결될 때 저장한다.
        if (!(err as { response?: unknown })?.response) return;
        // 저장에 실패했는데 동기화 표시를 남겨두면 완료 시에도 건너뛰어
        // 이름이 영영 저장되지 않는다. 되돌려 다시 시도되게 한다.
        syncedTripNameRef.current = lastSyncedName;
        console.error('Failed to update plan title on edit:', err);
        showAlert({
          title: '일정 이름을 저장하지 못했어요',
          message: getDisplayErrorMessage(
            err,
            '편집을 완료할 때 다시 저장할게요.',
          ),
        });
      }
    }
  }, [
    buildPlanSyncPayload,
    isConnected,
    isPlanOwner,
    planId,
    sendMessage,
    setIsEditingTripName,
    setTripName,
    showAlert,
    tripName,
  ]);

  saveTripNameOnLeaveRef.current = isEditingTripName
    ? () => void handleSaveTripName()
    : null;

  const handleOpenParticipants = useCallback(() => {
    guestGate('share', () => setParticipantsVisible(true));
  }, [guestGate]);

  const handleApplyOptimizedOrder = useCallback(
    (orderedPlaceIds: string[]) => {
      reorderPlacesInDay(selectedDayIndex, orderedPlaceIds);
      Toast.show({
        type: 'success',
        text1: '가까운 순서로 정리했어요',
        position: 'top',
        visibilityTime: 2000,
      });
    },
    [reorderPlacesInDay, selectedDayIndex],
  );

  const handleOpenMap = useCallback(() => {
    guestGate('route', () => setMapPreviewVisible(true));
  }, [guestGate]);

  const handleCloseMap = useCallback(() => {
    setMapPreviewVisible(false);
  }, []);

  const { undo: undoDraft, redo: redoDraft } = useDraftHistory(
    isDraft && !isInitialPlanLoading,
    days,
    setDays,
  );

  const { undo: undoOffline, redo: redoOffline } = useOfflineHistory(
    !!planId && !isDraft && !isInitialPlanLoading,
    isConnected,
    days,
  );

  /** 되돌리기가 달린 삭제 알림을 띄운 시각. 이미 되돌렸거나 화면을 떠나면 알림을 치운다. */
  const deleteToastAtRef = useRef(0);
  const hideDeleteToast = useCallback(() => {
    if (Date.now() - deleteToastAtRef.current > 4500) return;
    deleteToastAtRef.current = 0;
    Toast.hide();
  }, []);
  useEffect(() => hideDeleteToast, [hideDeleteToast]);

  const handleUndo = useCallback(() => {
    hideDeleteToast();
    if (isDraft) undoDraft();
    if (!planId || undoOffline()) return;
    sendMessage('undo', 'history', null);
  }, [hideDeleteToast, isDraft, undoDraft, planId, undoOffline, sendMessage]);

  const handleDeletePlaceWithUndo = useCallback(
    (placeId: string) => {
      deleteToastAtRef.current = Date.now();
      handleDeletePlace(placeId, handleUndo);
    },
    [handleDeletePlace, handleUndo],
  );

  const handleRedo = useCallback(() => {
    hideDeleteToast();
    if (isDraft) redoDraft();
    if (!planId || redoOffline()) return;
    sendMessage('redo', 'history', null);
  }, [hideDeleteToast, isDraft, redoDraft, planId, redoOffline, sendMessage]);

  const onConfirmScheduleEdit = (updatedDays: any[]) => {
    if (updatedDays.length === 0) return;
    const originalDays = scheduleEditBaseRef.current;

    if (!planId) {
      console.warn('[Schedule] planId 없음 — timetable 동기화를 건너뜁니다.');
    } else {
      const { creates, updates, deletes } = buildScheduleEditSync(
        originalDays,
        updatedDays,
        planId,
      );

      if (creates.length > 0) sendMessage('create', 'timetable', creates);
      if (updates.length > 0) sendMessage('update', 'timetable', updates);
      if (deletes.length > 0) sendMessage('delete', 'timetable', deletes);
    }

    setDays(prevDays =>
      mergeScheduleEditDays(prevDays, updatedDays, originalDays),
    );

    setScheduleEditVisible(false);
  };

  // 임시 일정을 서버 일정으로 올린다. 한 번에 하나만 돌고, 실패하면 기기의 임시 일정을 그대로 둔다.
  const promotingRef = useRef(false);
  // 완료를 눌러 로그인한 경우에만 저장 뒤 일정 보기로 보낸다.
  const completeAfterSaveRef = useRef(false);
  const promoteDraft = async () => {
    // 이미 서버 일정으로 바뀐 화면에서는 올릴 임시 일정이 없다.
    if (!isDraft || promotingRef.current) return;
    promotingRef.current = true;
    setIsSaving(true);
    try {
      await flushGuestDraft();
      // 올리는 동안 자동 저장이 지운 보관함을 다시 만들지 못하게 멈춘다.
      suspendGuestDraft();
      const newPlanId = await promoteGuestDraft({
        createPlan: createFullPlan,
        renamePlan: async (savedPlanId, name) => {
          await axios.patch(resolveApiUrl(`/api/plan/${savedPlanId}/name`), {
            planName: name,
          });
        },
      });

      // 새 일정이 내 일정 목록에 반영돼야 편집 권한이 맞게 판정된다.
      try {
        if (queryClient) await invalidatePlanCaches(queryClient);
      } catch (error) {
        console.warn('일정 목록 갱신 실패:', error);
      }

      const goToView = completeAfterSaveRef.current;
      completeAfterSaveRef.current = false;
      navigation.setParams({ planId: newPlanId, isDraft: false } as any);
      if (goToView) {
        isCompletingRef.current = true;
        setIsMovedToView(true);
        openViewAfterEdit(navigation, route.key, {
          days,
          tripName,
          planId: newPlanId,
          departure: route.params.departure,
          destination: route.params.destination,
          travelId: route.params.travelId,
          adults: route.params.adults,
          children: route.params.children,
          startDate: route.params.startDate,
          endDate: route.params.endDate,
        });
      }
    } catch (error) {
      console.error('임시 일정 저장 실패:', error);
      resumeGuestDraft();
      const wasCompleting = completeAfterSaveRef.current;
      completeAfterSaveRef.current = false;
      showAlert({
        title: '일정을 저장하지 못했어요',
        message: '작성한 내용은 이 기기에 그대로 있어요.\n잠시 후 다시 시도해 주세요.',
        buttons: [
          { text: '닫기', style: 'cancel' },
          {
            text: '다시 시도',
            onPress: () => {
              // 완료를 눌러 저장하던 중이었으면 이번에도 일정 보기로 보낸다.
              completeAfterSaveRef.current = wasCompleting;
              void promoteDraftRef.current();
            },
          },
        ],
      });
    } finally {
      promotingRef.current = false;
      setIsSaving(false);
    }
  };
  const promoteDraftRef = useRef(promoteDraft);
  promoteDraftRef.current = promoteDraft;

  // 임시 일정을 연 사람이 로그인한 상태라면(완료로 로그인했거나, 로그인한 뒤 이어 열었다면) 바로 올린다.
  const isLoggedInNow = !!currentUser;
  useEffect(() => {
    if (isDraft && isLoggedInNow) void promoteDraftRef.current();
  }, [isDraft, isLoggedInNow]);

  const onComplete = async () => {
    if (isDraft) {
      // 기기에는 바로 저장해 두고, 서버에 올리는 것은 로그인한 뒤에 한다.
      // 여기서 실패해도 서버에 올리기 전에 한 번 더 저장하므로 로그인은 막지 않는다.
      try {
        await flushGuestDraft();
      } catch (error) {
        console.warn('임시 일정 저장 실패:', error);
      }
      requireLogin('savePlan', () => {
        completeAfterSaveRef.current = true;
        void promoteDraftRef.current();
      });
      return;
    }
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setIsSaving(true);
    isCompletingRef.current = true;
    const nameChanged = tripName && tripName !== syncedTripNameRef.current;

    if (route.params.planId && nameChanged) {
      sendMessage(
        'update',
        'plan',
        buildPlanSyncPayload(route.params.planId, tripName),
      );
      syncedTripNameRef.current = tripName;
    }

    if (route.params.planId) {
      leaveRoom();

      if (isPlanOwner && nameChanged && !isConnected) {
        // 답이 늦어도 완료를 붙잡지 않는다.
        axios
          .patch(resolveApiUrl(`/api/plan/${route.params.planId}/name`), {
            planName: tripName,
          })
          .catch((err: any) => {
            // 인터넷이 끊긴 것이면 쌓아 둔 변경이 다시 연결될 때 저장한다.
            if (!err?.response || err.response.status === 403) return;
            console.error('Failed to update plan title on complete:', err);
            // 일정 자체는 실시간 동기화로 저장되므로 완료는 막지 않되,
            // 이름만 반영되지 않은 것을 알린다.
            showAlert({
              title: '일정 이름을 저장하지 못했어요',
              message: getDisplayErrorMessage(
                err,
                '일정은 저장됐어요. 이름은 다시 바꿔 주세요.',
              ),
            });
          });
      }

      if (queryClient) {
        void invalidatePlanCaches(queryClient);
      }

      openViewAfterEdit(navigation, route.key, {
        days,
        tripName,
        planId: route.params.planId,
        departure: route.params.departure,
        destination: route.params.destination,
        travelId: route.params.travelId,
        adults: route.params.adults,
        children: route.params.children,
        startDate: route.params.startDate,
        endDate: route.params.endDate,
      });
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    // 일정 ID 없이 열리는 경로는 화면 진입 때 막는다. 여기까지 왔다면 저장할 곳이
    // 없으므로 서버에 새로 만들지 않고 그대로 둔다.
    isCompletingRef.current = false;
    isSavingRef.current = false;
    setIsSaving(false);
  };

  /**
   * 첫 진입 안내를 시작해도 되는 상태인지. 무엇이 덮여 있으면 그 아래를 짚어
   * 봐야 보이지 않고, 이름을 고치는 중이면 손을 가로막는다. 볼 권한이 없는
   * 사람에게는 편집 버튼을 설명할 이유가 없다.
   */
  /**
   * 안내에 넘겨 주는 시간표 한 줄씩. 장소 담기와 시간 조절 단계는 이것이
   * 달라졌는지를 보고 '직접 해봤다'를 판정한다.
   *
   * 보고 있는 날만 추리지 않고 전부 넘긴다 - 안내 중에도 일차를 옮길 수 있어서
   * 다른 날에 담은 것이 안 담은 것으로 보이면 안내가 그 자리에 갇힌다.
   */
  const coachmarkPlaces = useMemo(
    () =>
      days.flatMap(day =>
        day.places.map(place => ({
          id: place.id,
          startTime: place.startTime,
          endTime: place.endTime,
        })),
      ),
    [days],
  );

  /**
   * 안내가 짚으려는 것이 화면 밖으로 밀려났을 때 다시 끌어온다.
   *
   * 장소를 담으면 시간표가 담은 자리로 굴러가서, 안내가 짚는 그날 첫 블록이
   * 위로 밀려난다. 그 자리를 다시 보이게 해야 시간 조절·수정 단계가 살아 있다.
   * 장소를 담았을 때 그 자리로 굴러가는 길이 이미 있으니 그것을 그대로 쓴다.
   */
  const revealCoachmarkTarget = useCallback(
    (target: CoachmarkTargetId) => {
      // 접혀 있던 장소 시트가 펴진 뒤에 재야 목록 전체를 짚는다.
      if (target === 'placeSheet') return true;
      if (target !== 'timelineBlock' && target !== 'blockActions') return false;
      const anchor = days[selectedDayIndex]?.places?.[0];
      if (!anchor) return false;
      setLastAddedPlaceId(anchor.id);
      return true;
    },
    [days, selectedDayIndex, setLastAddedPlaceId],
  );

  const isCoachmarkReady =
    canEdit &&
    !isAccessDenied &&
    !isInitialPlanLoading &&
    !isSaving &&
    !isBacking &&
    days.length > 0 &&
    !isEditingTripName &&
    !isPlanInfoVisible &&
    !isParticipantsVisible &&
    !isMapPreviewVisible &&
    !isShareModalVisible &&
    !isChecklistVisible &&
    !isPlaceEditModalVisible &&
    !isScheduleEditVisible &&
    !placeDetail;

  return (
    <CoachmarkProvider>
      <ItineraryEditorScreenView
        isPlanLoading={isInitialPlanLoading}
        days={days}
        selectedDayIndex={selectedDayIndex}
        setSelectedDayIndex={setSelectedDayIndex}
        tripName={tripName}
        isEditingTripName={isEditingTripName}
        setIsEditingTripName={setIsEditingTripName}
        setTripName={setTripName}
        onSaveTripName={handleSaveTripName}
        timelineScrollRef={timelineScrollRef}
        formatDate={formatDate}
        handleUpdatePlaceTimes={handleUpdatePlaceTimesWithSplit}
        handleDeletePlace={handleDeletePlaceWithUndo}
        handleAddPlace={handleAddPlaceOverride}
        onShowPlaceDetail={setPlaceDetail}
        onPlaceAt={handlePlacePlaceAt}
        pendingPlace={pendingPlace}
        previewStartTime={previewStartTime}
        previewEndTime={previewEndTime}
        setPreviewStartTime={setPreviewStartTime}
        setPreviewEndTime={setPreviewEndTime}
        onCancelPlacement={handleCancelPlacement}
        selectedDay={selectedDay}
        isScheduleEditVisible={isScheduleEditVisible}
        setScheduleEditVisible={(visible: boolean) => {
          if (visible) scheduleEditBaseRef.current = days;
          setScheduleEditVisible(visible);
        }}
        onConfirmScheduleEdit={onConfirmScheduleEdit}
        destination={destination || ''}
        onComplete={onComplete}
        isSaving={isSaving}
        isLocked={isSaving || isBacking}
        onOpenParticipants={handleOpenParticipants}
        onOpenMap={handleOpenMap}
        onOpenShare={() => guestGate('share', () => setShareModalVisible(true))}
        onOpenChecklist={() =>
          guestGate('checklist', () => setChecklistVisible(true))
        }
        onOpenChatbot={() =>
          guestGate('chatbot', () => setChatbotVisible(current => !current))
        }
        isChatbotOpen={isChatbotVisible}
        onCloseChatbot={() => setChatbotVisible(false)}
        // 반영은 서버에서 일정을 통째로 바꾼다. 지금 화면 것과 어긋나므로
        // 편집 중인 방의 최신 일정을 다시 받아 온다.
        connectionNotice={connectionNotice}
        onChatbotApplied={() => {
          noteServerEdit();
          void fetchPlanDetailsRef.current();
        }}
        onUndo={handleUndo}
        onRedo={handleRedo}
        participantsCount={onlineUsers.length}
        planId={planId ?? null}
        travelId={recommendationDestId}
        onOpenDetail={handleOpenDetail}
        weatherMap={weatherMap}
        onOpenPlanInfo={() => setPlanInfoVisible(true)}
        onGoBack={handleGoBack}
      />
      <ParticipantsModal
        visible={isParticipantsVisible}
        onClose={() => setParticipantsVisible(false)}
        users={onlineUsers}
        currentUserId={currentUser?.userId}
        isPlanOwner={isPlanOwner}
        onInvite={() => {
          setParticipantsVisible(false);
          setShareModalVisible(true);
        }}
      />

      <PlanMapModal
        dayLabel={selectedDay ? `${selectedDay.dayNumber}일차` : undefined}
        dateLabel={
          selectedDay
            ? formatShortMonthDayWeekday(selectedDay.date)
            : undefined
        }
        onPrevDay={
          selectedDayIndex > 0
            ? () => setSelectedDayIndex(selectedDayIndex - 1)
            : undefined
        }
        onNextDay={
          selectedDayIndex < days.length - 1
            ? () => setSelectedDayIndex(selectedDayIndex + 1)
            : undefined
        }
        visible={isMapPreviewVisible}
        onClose={handleCloseMap}
        onAddPlace={handleCloseMap}
        onApplyOptimizedOrder={handleApplyOptimizedOrder}
        places={
          selectedDay?.places.map(place => ({
            id: place.id,
            name: place.name,
            address: place.address,
            latitude: place.latitude,
            longitude: place.longitude,
            placeRefId: place.placeRefId,
            place_url: place.place_url,
          })) || []
        }
      />

      <ShareModal
        visible={isShareModalVisible}
        onClose={() => setShareModalVisible(false)}
        planId={planId as string}
        isOwner={isPlanOwner}
      />

      {isChecklistVisible && (
        <ChecklistSheet
          visible
          onClose={() => setChecklistVisible(false)}
          planId={planId ?? null}
        />
      )}
      {editingPlace && (
        <PlaceEditModal
          visible={isPlaceEditModalVisible}
          place={editingPlace}
          dayStartTime={selectedDay?.startTime || DEFAULT_DAY_START}
          dayEndTime={selectedDay?.endTime || DEFAULT_DAY_END}
          dayPlaces={selectedDay?.places}
          hasNextDay={selectedDayIndex < days.length - 1}
          onClose={() => {
            setPlaceEditModalVisible(false);
            setEditingPlace(null);
          }}
          onSave={handlePlaceSave}
          onDelete={placeId => {
            const livePlace = findLivePlace(editingPlace);
            // 이미 지워진 장소면 되돌리기를 주지 않는다. 누르면 내가 그전에 한 편집이 취소된다.
            if (livePlace) handleDeletePlaceWithUndo(livePlace.id);
            else handleDeletePlace(placeId);
          }}
          onShowDetail={
            editingPlace?.placeRefId
              ? () => {
                  // 창을 겹쳐 띄우지 않는다. 장소 정보를 닫으면 고치던 내용 그대로 돌아온다.
                  setPlaceEditModalVisible(false);
                  setPlaceDetail({
                    contentId: String(editingPlace.placeRefId),
                    name: editingPlace.name,
                    address: editingPlace.address,
                  });
                }
              : undefined
          }
        />
      )}
      <PlanInfoModal
        onEditName={
          canEdit
            ? () => {
                setPlanInfoVisible(false);
                cancelNameEditRef.current();
                cancelNameEditRef.current = afterDialogClose(() =>
                  setIsEditingTripName(true),
                );
              }
            : undefined
        }
        onEditPeriod={
          canEdit
            ? () => {
                setPlanInfoVisible(false);
                scheduleEditBaseRef.current = days;
                setScheduleEditVisible(true);
              }
            : undefined
        }
        visible={isPlanInfoVisible}
        onClose={() => setPlanInfoVisible(false)}
        planName={tripName}
        destination={
          planMetadata?.destinationName || route.params.destination || '미정'
        }
        startDate={
          days.length > 0
            ? formatDateLocal(days[0].date)
            : route.params.startDate
        }
        endDate={
          days.length > 0
            ? formatDateLocal(days[days.length - 1].date)
            : route.params.endDate
        }
        adultCount={planMetadata?.adultCount ?? route.params.adults ?? 1}
        childCount={planMetadata?.childCount ?? route.params.children ?? 0}
      />
      {/* 로딩이 끝나지 않으면 화면 전체를 덮는다 — 뒤로가기로 빠져나갈 수 있어야 한다 */}
      <Modal
        visible={
          !isAccessDenied &&
          !isMovedToView &&
          (isInitialPlanLoading || days.length === 0 || isWaitingWeather)
        }
        transparent={false}
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={handleGoBack}
      >
        {/* 비행기는 새 일정을 만들어 넘어올 때만 띄운다. */}
        {!isPlanLoadFailed && (route.params.createdFromHome || isDraft) ? (
          <AirplaneLoading />
        ) : (
          <ItineraryEditorLoading
            failed={isPlanLoadFailed}
            onRetry={retryPlanLoad}
            onBack={handleGoBack}
          />
        )}
      </Modal>
      {!!planId && isPlanOwner && <EditRequestPrompt planId={String(planId)} />}
      <EditAccessGate
        visible={isAccessDenied}
        planId={planId ?? null}
        onGoBack={handleGoBack}
        onStaleMembership={handleRefreshMembership}
      />
      <PlaceDetailSheet
        visible={!!placeDetail}
        contentId={placeDetail?.contentId ?? null}
        fallbackName={placeDetail?.name}
        fallbackAddress={placeDetail?.address}
        onAdd={placeDetail?.onAdd}
        onClose={() => {
          setPlaceDetail(null);
          if (editingPlace) setPlaceEditModalVisible(true);
        }}
      />
      <EditorCoachmark
        enabled={isCoachmarkReady}
        places={coachmarkPlaces}
        isPlacing={!!pendingPlace}
        onRevealTarget={revealCoachmarkTarget}
      />
    </CoachmarkProvider>
  );
}
