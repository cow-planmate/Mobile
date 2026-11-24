import React, { useState, useEffect, useCallback, useRef } from 'react';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppState, AppStateStatus, Modal, BackHandler } from 'react-native';
import { AppStackParamList } from '../../../navigation/types';
import { useAuthStore } from '../../../store/useAuthStore';
import { HomeScreenView } from './HomeScreen.view';
import { acceptInvitation, rejectInvitation } from '../../../api/trips';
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
  usePendingInvitationActions,
  usePendingInvitations,
} from '../../../hooks/usePendingInvitations';
import { useQueryClient } from '@tanstack/react-query';
import { formatDateLocal, formatPeriod } from '../../../utils/timeUtils';
import {
  USER_PROFILE_QUERY_KEY,
  UserProfile,
} from '../../../hooks/useUserProfile';
import {
  acceptedInviteTarget,
  CollaborationRequestResult,
  describeAcceptResult,
  describeRejectResult,
  describeRequestResultMessage,
  describeRequestResultTitle,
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
import { useGuestDraftPrompt } from '../hooks/useGuestDraftPrompt';
type HomeScreenProps = NativeStackScreenProps<AppStackParamList, 'Home'>;

// 시트가 닫히고 다음 시트가 올라오기까지의 간격.
const SHEET_HANDOFF_MS = 220;

export default function HomeScreen({ navigation }: HomeScreenProps) {
  const user = useAuthStore(state => state.user);
  const { showAlert } = useAlert();
  const queryClient = useQueryClient();
  const createFullPlanMutation = useCreateFullPlan();

  // 비회원이 기기에 두고 간 임시 일정이 있으면 앱을 켠 뒤 한 번 이어 할지 묻는다.
  useGuestDraftPrompt(navigation);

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
  const [travelId, setTravelId] = useState<number>(0);

  const [isSearchModalVisible, setSearchModalVisible] = useState(false);
  const sheetHandOffRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (sheetHandOffRef.current) clearTimeout(sheetHandOffRef.current);
    },
    [],
  );
  const { data: pendingRequests = [] } = usePendingInvitations(!!user);
  const pendingInvitations = usePendingInvitationActions();
  const [isNotificationModalVisible, setNotificationModalVisible] =
    useState(false);
  const [appState, setAppState] = useState<AppStateStatus>(
    AppState.currentState,
  );

  const fetchPendingRequests = pendingInvitations.invalidate;

  const handleRequestResult = useCallback(
    (result: CollaborationRequestResult) => {
      if (result.status === 'ACCEPTED') {
        void invalidatePlanCaches(queryClient);
      }
      showAlert({
        title: describeRequestResultTitle(result),
        message: describeRequestResultMessage(result),
        type: result.status === 'ACCEPTED' ? 'success' : 'info',
      });
    },
    [showAlert, queryClient],
  );

  useInvitationSse({
    enabled: !!user,
    onInvitationEvent: () => fetchPendingRequests(),
    onConnected: () => invalidatePlanCaches(queryClient),
    onRequestResult: handleRequestResult,
  });

  /**
   * 알림을 눌러 들어왔으면 알림함을 연다.
   *
   * 목록만 새로 받고 끝내면 화면에 아무 변화가 없어 눌린 것조차 알 수 없었다.
   * 앱을 보고 있는 중에 온 알림은 안드로이드가 띄워 주지 않으므로, 대신 눌러서
   * 열 수 있는 토스트를 내준다.
   */
  const handleInvitationPush = useCallback(
    async (origin: InvitationPushOrigin, kind: InvitationPushKind) => {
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
        setNotificationModalVisible(true);
        return;
      }

      Toast.show({
        type: 'info',
        text1: '새 일정 알림이 왔어요',
        text2: '눌러서 확인하기',
        position: 'top',
        visibilityTime: 5000,
        onPress: () => {
          Toast.hide();
          setNotificationModalVisible(true);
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
        void invalidatePlanCaches(queryClient);
      }
    });

    return () => {
      subscription.remove();
    };
  }, [appState, fetchPendingRequests, queryClient, user]);

  const findRequestType = (requestId: number) =>
    pendingRequests.find(r => r.requestId === requestId)?.type;

  const handleAlreadyProcessed = async (requestId: number, error: unknown) => {
    if (!(await pendingInvitations.removeIfProcessed(requestId, error)))
      return false;
    showAlert({
      title: '이미 처리된 요청',
      message: '처리된 요청을 알림 목록에서 정리했어요.',
    });
    return true;
  };

  const handleAccept = async (requestId: number) => {
    const request = pendingRequests.find(r => r.requestId === requestId);
    const type = request?.type;
    const invitedPlanId = acceptedInviteTarget(request);
    try {
      await acceptInvitation(requestId);

      void invalidatePlanCaches(queryClient);
      await pendingInvitations.remove(requestId);
      // 초대를 받아들였으면 그 일정이 목적지다. 알림 창을 닫고 바로 넘긴다.
      if (invitedPlanId) {
        setNotificationModalVisible(false);
        navigation.navigate('ItineraryEditor', { planId: invitedPlanId });
        return;
      }
      showAlert({ title: '수락 완료', message: describeAcceptResult(type) });
      if (pendingRequests.length <= 1) {
        setNotificationModalVisible(false);
      }
    } catch (e) {
      if (await handleAlreadyProcessed(requestId, e)) return;
      showAlert({
        title: '수락하지 못했어요',
        message: '네트워크 상태를 확인하고 다시 시도해주세요.',
        buttons: [
          { text: '닫기', style: 'cancel' },
          { text: '다시 시도', onPress: () => void handleAccept(requestId) },
        ],
      });
    }
  };

  const rejectRequest = async (requestId: number) => {
    const type = findRequestType(requestId);
    try {
      await rejectInvitation(requestId);
      showAlert({ title: '거절 완료', message: describeRejectResult(type) });
      await pendingInvitations.remove(requestId);
      if (pendingRequests.length <= 1) {
        setNotificationModalVisible(false);
      }
    } catch (e) {
      if (await handleAlreadyProcessed(requestId, e)) return;
      showAlert({
        title: '거절하지 못했어요',
        message: '네트워크 상태를 확인하고 다시 시도해주세요.',
        buttons: [
          { text: '닫기', style: 'cancel' },
          { text: '다시 시도', onPress: () => void rejectRequest(requestId) },
        ],
      });
    }
  };

  const handleReject = (requestId: number) => {
    const request = pendingRequests.find(r => r.requestId === requestId);
    showAlert({
      title: '거절할까요?',
      message: request
        ? `${request.senderNickname}님의 요청은 거절하면 다시 받을 수 없어요.`
        : '거절하면 다시 받을 수 없어요.',
      type: 'confirm',
      buttons: [
        { text: '취소', style: 'cancel' },
        {
          text: '거절',
          style: 'destructive',
          onPress: () => void rejectRequest(requestId),
        },
      ],
    });
  };

  // 한 시트가 닫히는 도중에 다음 시트를 띄우면 iOS에서 표시가 어긋난다.
  // 완료를 누르면 한 박자 두고 다음 단계를 연다.
  const handOff = (open: () => void) => {
    if (sheetHandOffRef.current) clearTimeout(sheetHandOffRef.current);
    sheetHandOffRef.current = setTimeout(open, SHEET_HANDOFF_MS);
  };

  const handleNotificationPress = () => {
    if (pendingRequests.length === 0) {
      showAlert({ title: '알림', message: '새로운 알림이 없어요.' });
      return;
    }
    setNotificationModalVisible(true);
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

  const getDateText = () => {
    if (!startDate || !endDate) return '';
    return formatPeriod(startDate, endDate);
  };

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
        type: 'error',
      });
    }
  };

  const handleGuestCreate = () =>
    runCreateExclusive(async () => {
      const existing = await loadGuestDraft();
      // 장소가 담긴 일정이 있으면 새로 만들면서 지워지기 전에 한 번 묻는다.
      if (existing && countDraftPlaces(existing) > 0) {
        showAlert({
          title: '작성하던 일정이 지워져요',
          message: '새로 만들면 지금 작성하던 일정은 사라져요.',
          type: 'confirm',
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

  const handleCreateItinerary = () => {
    if (!destination || travelId <= 0) {
      showAlert({
        title: '알림',
        message: '여행지를 먼저 선택해 주세요.',
      });
      setSearchModalVisible(true);
      return;
    }

    if (!startDate || !endDate) {
      showAlert({
        title: '알림',
        message: '여행 기간을 선택해 주세요.',
      });
      setCalendarVisible(true);
      return;
    }

    if (adults === null) {
      showAlert({
        title: '알림',
        message: '인원을 선택해 주세요.',
      });
      setPaxModalVisible(true);
      return;
    }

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
      } catch (error) {
        console.error('일정 생성 준비 실패:', error);

        showAlert({
          title: '일정을 만들지 못했어요',
          message:
            '입력한 내용은 그대로 남아 있어요.\n네트워크 상태를 확인하고 다시 시도해주세요.',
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

  const onSelectLocation = (location: string, id?: number) => {
    setDestination(location);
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
      if (matchedId > 0) {
        setTravelId(matchedId);
      }

      Toast.show({
        type: 'info',
        text1: `'${targetRegion}'을(를) 여행지로 선택했어요.`,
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
        pendingRequestsCount={pendingRequests.length}
        destination={destination}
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
        onNotificationPress={handleNotificationPress}
        isNotificationModalVisible={isNotificationModalVisible}
        pendingRequestList={pendingRequests}
        onCloseNotificationModal={() => setNotificationModalVisible(false)}
        onAcceptNotification={handleAccept}
        onRejectNotification={handleReject}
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
      />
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
