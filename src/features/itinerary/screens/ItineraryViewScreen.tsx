import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ScrollView } from 'react-native';
import axios from 'axios';
import { useQueryClient } from '@tanstack/react-query';
import { cachePlanComplete } from '../../../hooks/planCompleteCache';
import { resolveApiUrl } from '../../../utils/apiUrl';
import { toSecureImageUrl } from '../../../utils/imageUrl';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppStackParamList } from '../../../navigation/types';
import { Place } from '../components/TimelineItem';
import {
  DEFAULT_DAY_START,
  DEFAULT_DAY_END,
  formatDateLocal,
  normalizeTime,
  parseLocalDate,
} from '../../../utils/timeUtils';
import {
  Day,
  isFetchAtLeastAsComplete,
} from '../contexts/ItineraryContext';
import {
  PlaceBlockVO,
  SimpleWeatherInfo,
  fetchWeather,
} from '../../../api/trips';
import { useWebSocket } from '../../../contexts/WebSocketContext';
import { usePlanOwnership } from '../../../hooks/usePlanOwnership';
import { useWeatherWaitGate } from '../hooks/useWeatherWaitGate';
import ItineraryViewScreenView from './ItineraryViewScreen.view';

interface PlanFrameVO {
  planId: string;
  planName: string;
  destinationId: number;
  destinationName: string;
  adultCount: number;
  childCount: number;
}

interface GetCompletePlanResponse {
  message: string;
  planFrame: PlanFrameVO;
  placeBlocks: PlaceBlockVO[];
  timetables: {
    timetableId?: number;
    timeTableId?: number;
    date: string;
    timeTableStartTime?: string;
    timeTableEndTime?: string;
  }[];
}

const EMPTY_DAYS: Day[] = [];

/** 다시 연결된 뒤, 밀린 편집이 서버에 저장될 틈을 두고 일정을 다시 받는다. */
const RELOAD_DELAY_MS = 1000;

type Props = NativeStackScreenProps<AppStackParamList, 'ItineraryView'>;

export default function ItineraryViewScreen({ route, navigation }: Props) {
  const queryClient = useQueryClient();
  const {
    days: initialDays = EMPTY_DAYS,
    tripName: initialTripName = '',
    departure,
    destination: routeDestination,
    travelId,
    adults,
    children,
    planId,
    startDate: routeStartDate,
    endDate: routeEndDate,
  } = route.params || {};

  const [days, setDays] = useState<Day[]>(initialDays);
  const [tripName, setTripName] = useState(initialTripName);
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [isShareModalVisible, setShareModalVisible] = useState(false);
  const [isChecklistVisible, setChecklistVisible] = useState(false);
  const { connect, leaveRoom, isConnected } = useWebSocket();
  const { isOwner: isPlanOwner } = usePlanOwnership(planId);
  const [isMapVisible, setMapVisible] = useState(false);

  const handleGoBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);
  const scrollRef = useRef<ScrollView>(null);

  const [weatherMap, setWeatherMap] = useState<
    Record<string, SimpleWeatherInfo>
  >({});

  const [weatherDestinationId, setWeatherDestinationId] = useState<number | null>(
    route.params?.travelId ?? null,
  );
  const [destinationCity, setDestinationCity] = useState(
    routeDestination || '',
  );
  const [isWeatherLoading, setIsWeatherLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const isPlanFailedRef = useRef(false);

  const fetchCompletePlan = useCallback(async (
    signal?: AbortSignal,
    /** 편집하고 돌아왔을 때. 지운 장소도 반영되도록 받은 내용으로 바꾼다. */
    replace = false,
  ) => {
    if (!planId) return;
    try {
      setLoadError(false);
      isPlanFailedRef.current = false;

      const response = await axios.get<GetCompletePlanResponse>(
        resolveApiUrl(`/api/plan/${planId}/complete`),
        { signal },
      );
      if (signal?.aborted) return;

      cachePlanComplete(queryClient, String(planId), response.data);
      const { planFrame, placeBlocks, timetables } = response.data;

      const planDestinationId = planFrame?.destinationId ?? null;
      if (planDestinationId != null) {
        setWeatherDestinationId(Number(planDestinationId));
      }

      if (planFrame?.planName) {
        setTripName(prev => (prev && !replace ? prev : planFrame.planName));
      }
      if (planFrame?.destinationName) {
        setDestinationCity(planFrame.destinationName);
      }

      if (timetables && timetables.length > 0) {
        const fetchedDays: Day[] = timetables.map((tt, index) => {
          const ttId = tt.timetableId ?? tt.timeTableId;
          const blocks = placeBlocks.filter(
            pb => (pb.timeTableId ?? pb.timetableId) === ttId,
          );

          const parseTime = (time: any) => {
            if (typeof time === 'string') return normalizeTime(time);
            if (time && typeof time.hour === 'number') {
              return `${String(time.hour).padStart(2, '0')}:${String(
                time.minute,
              ).padStart(2, '0')}`;
            }
            return '12:00';
          };

          const places: Place[] = blocks.map(pb => {
            const blockCat = (pb as any).blockCategory;
            const contentTypeIdStr = String(pb.placeContentTypeId || '');
            const rawCategoryId = (pb.placeCategoryId ?? pb.placeCategory) as number;

            const normalizedCategoryId = (() => {
              if (blockCat === 'ATTRACTION' || contentTypeIdStr === '12' || [0, 12, 14, 15, 28].includes(rawCategoryId)) return 0;
              if (blockCat === 'ACCOMMODATION' || contentTypeIdStr === '32' || rawCategoryId === 1 || rawCategoryId === 32) return 1;
              if (blockCat === 'RESTAURANT' || contentTypeIdStr === '39' || rawCategoryId === 2 || rawCategoryId === 39) return 2;
              if (blockCat === 'FREE' || rawCategoryId === 3) return 3;
              if (blockCat === 'SEARCH' || rawCategoryId === 4) return 4;
              return [0, 1, 2, 3, 4].includes(rawCategoryId) ? rawCategoryId : 4;
            })();

            const typeName = (() => {
              switch (normalizedCategoryId) {
                case 0: return '관광지';
                case 1: return '숙소';
                case 2: return '식당';
                case 3: return '직접 추가';
                default: return '검색';
              }
            })();

            return {
              id: String(pb.blockId ?? pb.timetablePlaceBlockId),
              categoryId: normalizedCategoryId,
              placeRefId: pb.placeId,
              name: pb.placeName,
              address: pb.placeAddress,
              type: typeName as any,
              startTime: parseTime(pb.startTime ?? pb.blockStartTime),
              endTime: parseTime(pb.endTime ?? pb.blockEndTime),
              latitude: pb.latitude ?? pb.yLocation ?? pb.ylocation ?? 0,
              longitude: pb.longitude ?? pb.xLocation ?? pb.xlocation ?? 0,
              imageUrl: toSecureImageUrl(
                pb.photoUrl || pb.placeLink || pb.placeThumbnailUrl,
              ),
              memo: pb.memo || '',
              place_url: pb.placeLink || '',
              contentTypeId: pb.placeContentTypeId || '',
              copyrightDivCd: pb.placeCopyrightDivCd || '',
            };
          });

          return {
            date: parseLocalDate(String(tt.date).substring(0, 10)),
            dayNumber: index + 1,
            startTime: tt.timeTableStartTime || DEFAULT_DAY_START,
            endTime: tt.timeTableEndTime || DEFAULT_DAY_END,
            places: places,
            timetableId: ttId,
          };
        });

        setDays(prevDays =>
          replace || isFetchAtLeastAsComplete(fetchedDays, prevDays)
            ? fetchedDays
            : prevDays,
        );
      }
    } catch (error) {
      if (signal?.aborted) return;
      console.error('Failed to fetch plan:', error);
      isPlanFailedRef.current = true;
      setIsWeatherLoading(false);
      setDays(prevDays => {
        if (prevDays.length === 0) setLoadError(true);
        return prevDays;
      });
    }
  }, [planId, queryClient]);

  useEffect(() => {
    if (initialDays.length > 0) {
      setDays(prevDays =>
        isFetchAtLeastAsComplete(initialDays, prevDays) ? initialDays : prevDays,
      );
    }
    const controller = new AbortController();
    if (planId) {
      void fetchCompletePlan(controller.signal);
    } else if (initialDays.length === 0 && !planId) {
      setIsWeatherLoading(false);
    }
    return () => controller.abort();
  }, [planId, fetchCompletePlan, initialDays]);

  // 다른 화면에 다녀오면 그사이 편집한 내용을 다시 받는다.
  useEffect(() => {
    if (!planId) return;
    let hasLeft = false;
    let controller: AbortController | undefined;
    const unsubscribeBlur = navigation.addListener('blur', () => {
      hasLeft = true;
      controller?.abort();
    });
    const unsubscribeFocus = navigation.addListener('focus', () => {
      if (!hasLeft) return;
      hasLeft = false;
      controller = new AbortController();
      void fetchCompletePlan(controller.signal, true);
    });
    return () => {
      controller?.abort();
      unsubscribeBlur();
      unsubscribeFocus();
    };
  }, [fetchCompletePlan, navigation, planId]);

  // 편집하며 일수를 줄였으면 사라진 날 대신 마지막 날을 보여 준다.
  useEffect(() => {
    if (days.length > 0 && selectedDayIndex > days.length - 1) {
      setSelectedDayIndex(days.length - 1);
    }
  }, [days.length, selectedDayIndex]);

  useEffect(() => {
    if (!planId) return;

    connect(planId);
    const unsubscribeFocus = navigation.addListener('focus', () => connect(planId));
    const unsubscribeBlur = navigation.addListener('blur', leaveRoom);

    return () => {
      unsubscribeFocus();
      unsubscribeBlur();
      leaveRoom();
    };
  }, [connect, leaveRoom, navigation, planId]);

  // 일정 응답을 기다리지 않고 이전 화면에서 받은 날짜로 날씨를 먼저 요청한다.
  // 응답의 날짜가 다르면 아래 effect가 다시 요청한다.
  const routeRangeStart = routeStartDate
    ? formatDateLocal(new Date(routeStartDate))
    : '';
  const routeRangeEnd = routeEndDate
    ? formatDateLocal(new Date(routeEndDate))
    : '';
  const weatherRangeStart =
    days.length > 0 ? formatDateLocal(days[0].date) : routeRangeStart;
  const weatherRangeEnd =
    days.length > 0
      ? formatDateLocal(days[days.length - 1].date)
      : routeRangeEnd;

  // 현재 날씨 요청 조건이 아직 결과(성공·실패)를 받지 못했는지 렌더 중에 바로 계산한다.
  const weatherKey =
    weatherDestinationId && weatherRangeStart && weatherRangeEnd
      ? `${weatherDestinationId}|${weatherRangeStart}|${weatherRangeEnd}`
      : '';
  const [settledWeatherKey, setSettledWeatherKey] = useState('');
  const isWaitingWeather = useWeatherWaitGate(
    days.length > 0,
    weatherKey !== '' && settledWeatherKey !== weatherKey,
  );

  // 끊긴 동안 일정이나 날씨를 받지 못했으면 다시 연결됐을 때 한 번 더 받는다.
  const isWeatherFailedRef = useRef(false);
  const [weatherRetryCount, setWeatherRetryCount] = useState(0);
  useEffect(() => {
    if (!isConnected) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      if (isPlanFailedRef.current) {
        void fetchCompletePlan(controller.signal, true);
      }
      if (isWeatherFailedRef.current) {
        setWeatherRetryCount(count => count + 1);
      }
    }, RELOAD_DELAY_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [fetchCompletePlan, isConnected]);

  useEffect(() => {
    isWeatherFailedRef.current = false;
    if (!weatherDestinationId || !weatherRangeStart || !weatherRangeEnd) {
      setWeatherMap({});
      setIsWeatherLoading(false);
      return;
    }
    setIsWeatherLoading(true);

    const startDate = weatherRangeStart;
    const endDate = weatherRangeEnd;

    const controller = new AbortController();

    fetchWeather(
      weatherDestinationId,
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
        setIsWeatherLoading(false);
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

  useEffect(() => {
    navigation.setOptions({
      title: tripName,
      headerBackVisible: false,
    });
  }, [navigation, tripName]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ y: 0, animated: false });
    }
  }, [selectedDayIndex]);

  const openEditor = (initialDayIndex?: number) =>
    navigation.navigate('ItineraryEditor', {
      planId,
      tripName,
      destination: destinationCity || routeDestination,
      departure,
      travelId,
      adults,
      children,
      startDate: routeStartDate || days[0]?.date.toISOString(),
      endDate: routeEndDate || days[days.length - 1]?.date.toISOString(),
      ...(initialDayIndex !== undefined ? { initialDayIndex } : {}),
    });

  return (
    <ItineraryViewScreenView
      days={days}
      selectedDayIndex={selectedDayIndex}
      setSelectedDayIndex={setSelectedDayIndex}
      isMapVisible={isMapVisible}
      setMapVisible={setMapVisible}
      isShareModalVisible={isShareModalVisible}
      setShareModalVisible={setShareModalVisible}
      isChecklistVisible={isChecklistVisible}
      setChecklistVisible={setChecklistVisible}
      isPlanOwner={isPlanOwner}
      scrollRef={scrollRef}
      goBack={handleGoBack}
      handleEdit={() => openEditor()}
      onAddToEmptyDay={() => openEditor(selectedDayIndex)}
      planId={planId}
      weatherMap={weatherMap}
      tripName={tripName}
      destination={destinationCity || routeDestination}
      isWeatherLoading={isWeatherLoading}
      isWaitingWeather={isWaitingWeather}
      loadError={loadError}
      onRetryLoad={() => void fetchCompletePlan()}
    />
  );
}
