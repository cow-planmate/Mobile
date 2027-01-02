import React, { useState, useEffect, useCallback, useRef } from 'react';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AppState,
  AppStateStatus,
  BackHandler,
  DeviceEventEmitter,
  Modal,
} from 'react-native';
import { AppStackParamList } from '../../../navigation/types';
import { navigationRef } from '../../../navigation/navigationRef';
import { useAuthStore } from '../../../store/useAuthStore';
import { HomeScreenView } from './HomeScreen.view';
import { useAlert } from '../../../contexts/AlertContext';
import { useInvitationSse } from '../../../hooks/useInvitationSse';
import Toast from 'react-native-toast-message';
import {
  InvitationPushKind,
  InvitationPushOrigin,
  IS_FCM_RUNTIME_ENABLED,
  useFcmNotifications,
} from '../../../hooks/useFcmNotifications';
import { AirplaneLoading } from '../../../components/common';
import { useCreateFullPlan } from '../../../hooks/usePlanQueries';
import { invalidatePlanCaches } from '../../../hooks/planCache';
import {
  PENDING_INVITATIONS_QUERY_KEY,
  usePendingInvitationActions,
} from '../../../hooks/usePendingInvitations';
import type { PendingInvitation } from '../../../api/trips';
import { showToastAfterClose } from '../../../utils/toast';
import { useQueryClient } from '@tanstack/react-query';
import { formatDateLocal } from '../../../utils/timeUtils';
import { formatPeriod } from '../utils/formatPeriod';
import {
  USER_PROFILE_QUERY_KEY,
  UserProfile,
} from '../../../hooks/useUserProfile';
import {
  CollaborationRequestResult,
  describeRequestResultMessage,
  describeRequestResultTitle,
  REQUEST_REJECTED_EVENT,
} from '../../../utils/collaborationRequest';
import { useSubmitLock } from '../../../hooks/useSubmitLock';
import { useDoublePressExit } from '../../../hooks/useDoublePressExit';
import { DESTINATIONS_28 } from '../../../constants/regions';
import { isRegionMatch } from '../../../utils/regionMatcher';
import { RegionSpot } from '../constants/regionSpots';
import {
  countDraftPlaces,
  createGuestDraft,
  loadGuestDraft,
  saveGuestDraft,
} from '../../itinerary';
import { NotificationGuide, useNotificationCount } from '../../notification';
import { FRIEND_REQUESTS_QUERY_KEY, SOCIAL_QUERY_KEY } from '../../social';
import { useResumableDraft } from '../hooks/useResumableDraft';
import { useCreatedPlan } from '../hooks/useCreatedPlan';
import { retryButtons } from '../../../utils/retryButtons';
type HomeScreenProps = NativeStackScreenProps<AppStackParamList, 'Home'>;

// 시트가 닫히고 다음 시트가 올라오기까지의 간격.
const SHEET_HANDOFF_MS = 220;

/** 지금 보고 있는 화면이 일정 편집이면 그 화면 정보를 준다. 홈은 탭 안에 있어 바깥 화면을 모른다. */
const getOpenEditor = () => {
  const route = navigationRef.isReady()
    ? navigationRef.getCurrentRoute()
    : undefined;
  return route?.name === 'ItineraryEditor' ? route : null;
};

export default function HomeScreen({ navigation }: HomeScreenProps) {
  const user = useAuthStore(state => state.user);
  const { showAlert } = useAlert();
  const queryClient = useQueryClient();
  const createFullPlanMutation = useCreateFullPlan();

  // 비회원이 기기에 두고 간 임시 일정. 남아 있는 동안 첫 화면에서 이어 할 수 있다.
  const resumableDraft = useResumableDraft(navigation);
  const { createdPlan, rememberCreatedPlan } = useCreatedPlan(navigation);

  const { isSubmitting: isCreating, runExclusive: runCreateExclusive } =
    useSubmitLock();

  useEffect(() => {
    if (!isCreating) return;
    const backAction = () => true;
    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction,
    );
    return () => backHandler.remove();
  }, [isCreating]);

  // 시작 탭이라 뒤로가기가 곧 앱 종료다. 생성 중에는 위 차단이 우선한다.
  useDoublePressExit(!isCreating);

  useEffect(() => {
    if (!isCreating) return;
    const unsubscribe = navigation.addListener('beforeRemove', e => {
      e.preventDefault();
    });
    return unsubscribe;
  }, [navigation, isCreating]);

  // 세 입력 모두 비어서 시작한다. 채우지 않은 값을 채운 것처럼 보이면 안 된다.
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [isCalendarVisible, setCalendarVisible] = useState(false);
  const [adults, setAdults] = useState<number | null>(null);
  const [children, setChildren] = useState<number | null>(null);
  const [isPaxModalVisible, setPaxModalVisible] = useState(false);

  const [destination, setDestination] = useState('');
  // 고른 여행지의 소속 시·도. 사진이 없는 곳에서 같은 시·도의 대표 사진을 찾는 데 쓴다.
  const [destinationSido, setDestinationSido] = useState('');
  const [travelId, setTravelId] = useState<number>(0);

  const [isSearchModalVisible, setSearchModalVisible] = useState(false);
  const sheetHandOffRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (sheetHandOffRef.current) clearTimeout(sheetHandOffRef.current);
    },
    [],
  );
  const notificationCount = useNotificationCount(!!user);
  const pendingInvitations = usePendingInvitationActions();
  const [appState, setAppState] = useState<AppStateStatus>(
    AppState.currentState,
  );

  const fetchPendingRequests = pendingInvitations.invalidate;

  const handleRequestResult = useCallback(
    (result: CollaborationRequestResult) => {
      // 일정을 편집하는 중이면 손을 멈추게 하는 창 대신 짧게 알린다.
      if (getOpenEditor()) {
        const isAccepted = result.status === 'ACCEPTED';
        const notify = () =>
          showToastAfterClose({
            type: isAccepted ? 'success' : 'info',
            text1: `${result.receiverNickname}님이 요청을 ${
              isAccepted ? '수락' : '거절'
            }했어요`,
          });
        if (!isAccepted) {
          DeviceEventEmitter.emit(REQUEST_REJECTED_EVENT);
          notify();
          return;
        }
        // 권한 없음 화면이 걷힌 뒤에 띄워야 함께 사라지지 않는다.
        void invalidatePlanCaches(queryClient).finally(notify);
        return;
      }
      if (result.status === 'ACCEPTED') {
        void invalidatePlanCaches(queryClient);
      }
      showAlert({
        title: describeRequestResultTitle(result),
        message: describeRequestResultMessage(result),
        // 서버가 어느 일정인지 알려 주지 않아 일정 목록을 연다.
        buttons:
          result.status === 'ACCEPTED'
            ? [
                { text: '닫기', style: 'cancel' },
                {
                  text: '내 일정 보기',
                  onPress: () => navigation.navigate('MySchedule'),
                },
              ]
            : undefined,
      });
    },
    [showAlert, queryClient, navigation],
  );

  useInvitationSse({
    enabled: !!user,
    onInvitationEvent: () => fetchPendingRequests(),
    onConnected: () => invalidatePlanCaches(queryClient),
    onRequestResult: handleRequestResult,
  });

  /**
   * 알림을 눌러 들어왔으면 알림 화면을 연다.
   *
   * 목록만 새로 받고 끝내면 화면에 아무 변화가 없어 눌린 것조차 알 수 없었다.
   * 앱을 보고 있는 중에 온 알림은 안드로이드가 띄워 주지 않으므로, 대신 눌러서
   * 열 수 있는 토스트를 내준다.
   */
  const handleInvitationPush = useCallback(
    async (origin: InvitationPushOrigin, kind: InvitationPushKind) => {
      // 친구·쪽지는 목록과 상단바 숫자를 새로 받고, 눌러 들어왔을 때만 화면을 연다.
      if (
        kind === 'friendRequest' ||
        kind === 'friendAccepted' ||
        kind === 'message'
      ) {
        void queryClient.invalidateQueries({ queryKey: SOCIAL_QUERY_KEY });
        if (origin !== 'opened') return;
        if (kind === 'friendRequest') {
          navigation.navigate('Notification');
          return;
        }
        // 푸시에 상대가 누구인지 실려 오지 않아 대화 대신 쪽지함을 연다.
        navigation.navigate('Social', {
          tab: kind === 'message' ? 'chats' : 'friends',
        });
        return;
      }

      // 내가 보낸 요청에 상대가 답한 것. 알림함에는 답할 것이 없고 바뀐 것은
      // 내 일정 쪽이라 권한 목록을 갱신한다. 화면 이동은 알림을 눌렀을 때만 한다.
      if (kind === 'result') {
        await invalidatePlanCaches(queryClient);
        if (origin !== 'opened') return;
        navigation.navigate('MySchedule');
        return;
      }

      await fetchPendingRequests();

      if (origin === 'opened') {
        navigation.navigate('Notification');
        return;
      }

      // 편집 중인 일정의 권한 요청은 편집 화면이 직접 알린다.
      const editorPlanId = (
        getOpenEditor()?.params as { planId?: string } | undefined
      )?.planId;
      const isShownInEditor =
        !!editorPlanId &&
        queryClient
          .getQueryData<PendingInvitation[]>(PENDING_INVITATIONS_QUERY_KEY)
          ?.some(
            request =>
              request.type === 'REQUEST' &&
              String(request.planId).toLowerCase() ===
                editorPlanId.toLowerCase(),
          );
      if (isShownInEditor) return;

      Toast.show({
        type: 'info',
        text1: '새 일정 알림이 왔어요',
        props: { actionLabel: '보기' },
        position: 'top',
        visibilityTime: 5000,
        onPress: () => {
          Toast.hide();
          navigation.navigate('Notification');
        },
      });
    },
    [fetchPendingRequests, navigation, queryClient],
  );

  useFcmNotifications({
    enabled: !!user && IS_FCM_RUNTIME_ENABLED,
    onInvitationPush: handleInvitationPush,
  });

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextState => {
      const wasBackground =
        appState === 'background' ||
        appState === 'inactive' ||
        appState === 'unknown';
      const isNowActive = nextState === 'active';

      setAppState(nextState);

      if (wasBackground && isNowActive && user) {
        void fetchPendingRequests();
        void queryClient.invalidateQueries({
          queryKey: FRIEND_REQUESTS_QUERY_KEY,
        });
        void invalidatePlanCaches(queryClient);
      }
    });

    return () => {
      subscription.remove();
    };
  }, [appState, fetchPendingRequests, queryClient, user]);

  // 한 시트가 닫히는 도중에 다음 시트를 띄우면 iOS에서 표시가 어긋난다.
  // 완료를 누르면 한 박자 두고 다음 단계를 연다.
  const handOff = (open: () => void) => {
    if (sheetHandOffRef.current) clearTimeout(sheetHandOffRef.current);
    sheetHandOffRef.current = setTimeout(open, SHEET_HANDOFF_MS);
  };

  const isFormValid =
    destination !== '' &&
    travelId > 0 &&
    startDate !== null &&
    endDate !== null &&
    adults !== null;

  const getPaxText = () => {
    if (adults === null) return '';
    let text = `성인 ${adults}명`;
    if (children && children > 0) {
      text += `, 어린이 ${children}명`;
    }
    return text;
  };

  const getDateText = () =>
    startDate && endDate ? formatPeriod(startDate, endDate) : '';

  // 로그인하지 않은 사람은 서버에 만들지 않고 기기에 임시 일정을 두고 편집 화면을 연다.
  const startGuestDraft = async () => {
    try {
      await saveGuestDraft(
        createGuestDraft({
          destination,
          destinationId: travelId,
          startDate: startDate as Date,
          endDate: endDate as Date,
          adults: adults ?? 1,
          children: children ?? 0,
        }),
      );
      navigation.navigate('ItineraryEditor', {
        isDraft: true,
        departure: 'SEOUL',
        destination,
        travelId,
        startDate: (startDate as Date).toISOString(),
        endDate: (endDate as Date).toISOString(),
        adults: adults ?? 1,
        children: children ?? 0,
      });
    } catch (error) {
      console.error('임시 일정 시작 실패:', error);
      showAlert({
        title: '일정을 시작하지 못했어요',
        message: '잠시 후 다시 시도해 주세요.',
        buttons: retryButtons(() => void startGuestDraft()),
      });
    }
  };

  const handleGuestCreate = () =>
    runCreateExclusive(async () => {
      const existing = await loadGuestDraft();
      // 장소가 담긴 일정이 있으면 새로 만들면서 지워지기 전에 한 번 묻는다.
      if (existing && countDraftPlaces(existing) > 0) {
        showAlert({
          title: '새로 만들까요?',
          message: '지금 작성하던 일정은 사라져요.',
          buttons: [
            { text: '취소', style: 'cancel' },
            {
              text: '새로 만들기',
              style: 'destructive',
              onPress: () => void startGuestDraft(),
            },
          ],
        });
        return;
      }
      await startGuestDraft();
    });

  // 빈 칸이 있으면 아무 창도 띄우지 않고 그대로 둔다. 빈 칸은 각 칸을 눌러 채운다.
  const handleCreateItinerary = () => {
    if (!isFormValid) return;

    if (!user) {
      return handleGuestCreate();
    }

    return runCreateExclusive(async () => {
      try {
        const start = new Date(startDate);
        const end = new Date(endDate);
        start.setHours(0, 0, 0, 0);
        end.setHours(0, 0, 0, 0);

        const timetableVOs: {
          date: string;
          timeTableStartTime: string;
          timeTableEndTime: string;
        }[] = [];
        const currentDate = new Date(start);

        while (currentDate.getTime() <= end.getTime()) {
          timetableVOs.push({
            date: formatDateLocal(currentDate),
            timeTableStartTime: '09:00:00',
            timeTableEndTime: '20:00:00',
          });
          currentDate.setDate(currentDate.getDate() + 1);
        }

        const result = await createFullPlanMutation.mutateAsync({
          planFrame: {
            destinationId: travelId,
            adultCount: adults ?? 1,
            childCount: children ?? 0,
          },
          timetables: timetableVOs,
          timetablePlaceBlocks: [],
        });

        const newPlanId = result?.planId;

        if (!newPlanId) {
          console.error(
            'Plan creation response did not include planId:',
            result,
          );
          showAlert({
            title: '일정을 확인할 수 없어요',
            message:
              '일정 생성 응답에 식별자가 없어요. 내 일정에서 생성됐는지 확인해 주세요.',
          });
          return;
        }

        queryClient.setQueryData<UserProfile>(
          USER_PROFILE_QUERY_KEY,
          previous => {
            if (
              !previous ||
              previous.myPlans.some(plan => plan.planId === newPlanId)
            ) {
              return previous;
            }

            return {
              ...previous,
              myPlans: [
                {
                  planId: newPlanId,
                  planName: destination || '여행 일정',
                  isShared: false,
                  startDate: formatDateLocal(start),
                  endDate: formatDateLocal(end),
                },
                ...previous.myPlans,
              ],
            };
          },
        );

        navigation.navigate('ItineraryEditor', {
          planId: newPlanId,
          createdFromHome: true,
          departure: 'SEOUL',
          destination,
          travelId: travelId || 0,
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
          adults: adults ?? 1,
          children: children ?? 0,
        });

        // 돌아왔을 때 같은 내용으로 또 만들지 않게 칸을 비우고, 만든 일정은 줄로 남긴다.
        rememberCreatedPlan({
          planId: newPlanId,
          destination,
          startDate: formatDateLocal(start),
          endDate: formatDateLocal(end),
        });
        setDestination('');
        setDestinationSido('');
        setTravelId(0);
        setStartDate(null);
        setEndDate(null);
        setAdults(null);
        setChildren(null);
      } catch (error) {
        console.error('일정 생성 준비 실패:', error);

        showAlert({
          title: '일정을 만들지 못했어요',
          message:
            '입력한 내용은 그대로 있어요.\n인터넷 연결을 확인하고 다시 시도해 주세요.',
          buttons: [
            { text: '닫기', style: 'cancel' },
            { text: '다시 시도', onPress: () => void handleCreateItinerary() },
          ],
        });
      }
    });
  };

  const openSearchModal = () => {
    setSearchModalVisible(true);
  };

  const onSelectLocation = (location: string, id?: number, sido?: string) => {
    setDestination(location);
    setDestinationSido(sido ?? '');
    if (id !== undefined) setTravelId(id);
  };

  const handleSelectSpot = useCallback(
    (spot: RegionSpot) => {
      const targetRegion = spot.region || destination;
      if (!targetRegion) return;

      const matched = DESTINATIONS_28.find(d =>
        isRegionMatch(d.name, targetRegion),
      );
      const matchedId = matched?.id ?? 0;

      setDestination(targetRegion);
      setDestinationSido('');
      if (matchedId > 0) {
        setTravelId(matchedId);
      }

      Toast.show({
        type: 'success',
        text1: '여행지를 정했어요',
        text2: targetRegion,
        position: 'top',
        visibilityTime: 2000,
      });
    },
    [destination],
  );

  return (
    <>
      <HomeScreenView
        nickname={user?.nickname}
        email={user?.email}
        pendingRequestsCount={notificationCount}
        destination={destination}
        destinationSido={destinationSido}
        dateText={getDateText()}
        paxText={getPaxText()}
        isFormValid={isFormValid}
        isSearchModalVisible={isSearchModalVisible}
        isCalendarVisible={isCalendarVisible}
        isPaxModalVisible={isPaxModalVisible}
        startDate={startDate}
        endDate={endDate}
        adults={adults}
        children={children}
        onNotificationPress={() => navigation.navigate('Notification')}
        onNavigateProfile={() => navigation.navigate('Profile')}
        onOpenSearchModal={openSearchModal}
        onCloseSearchModal={() => setSearchModalVisible(false)}
        onDoneSearchModal={() => {
          if (!startDate || !endDate) handOff(() => setCalendarVisible(true));
        }}
        onSelectLocation={onSelectLocation}
        onSelectSpot={handleSelectSpot}
        onOpenCalendar={() => setCalendarVisible(true)}
        onCloseCalendar={() => setCalendarVisible(false)}
        onDoneCalendar={() => {
          if (adults === null) handOff(() => setPaxModalVisible(true));
        }}
        onConfirmCalendar={({
          startDate: newStartDate,
          endDate: newEndDate,
        }) => {
          setStartDate(newStartDate);
          setEndDate(newEndDate);
        }}
        onOpenPaxModal={() => setPaxModalVisible(true)}
        onClosePaxModal={() => setPaxModalVisible(false)}
        onConfirmPax={({ adults: newAdults, children: newChildren }) => {
          setAdults(newAdults);
          setChildren(newChildren);
        }}
        onCreateItinerary={handleCreateItinerary}
        isCreating={isCreating}
        resumableDraft={resumableDraft}
        createdPlan={createdPlan}
      />
      <NotificationGuide enabled={!!user && IS_FCM_RUNTIME_ENABLED} />
      <Modal
        visible={isCreating}
        transparent={false}
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={() => {}}
      >
        <AirplaneLoading />
      </Modal>
    </>
  );
}
