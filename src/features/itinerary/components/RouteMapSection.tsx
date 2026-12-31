import React, {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Linking,
  PermissionsAndroid,
  Platform,
  useWindowDimensions,
} from 'react-native';
import Touch from '../../../components/ui/Touch';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { Spinner } from '../../../components/common/LoadingSpinner';
import Geolocation from '@react-native-community/geolocation';
import Wand2 from 'lucide-react-native/dist/esm/icons/wand-sparkles';
import LocateFixed from 'lucide-react-native/dist/esm/icons/locate-fixed';
import KakaoMapView, {
  KakaoMapViewHandle,
  MapPlace,
  MapSegment,
} from './KakaoMapView';
import OptimizedOrderSheet from './OptimizedOrderSheet';
import RouteSegmentSheet, { ROUTE_TOP_BAR_BOTTOM } from './RouteSegmentSheet';
import {
  pointsKey,
  useDirections,
  useSegmentInfo,
  useTransitLane,
} from '../hooks/useRouteQueries';
import {
  fetchRouteTable,
  fetchRouteTrip,
  isRouteFallback,
  RoutePoint,
} from '../../../api/route';
import { normalize } from '../../../utils/normalize';
import {
  buildOptimizedOrder,
  hasMapPosition,
  isSameOrder,
} from '../utils/routeOptimization';
import {
  DEFAULT_SEGMENT_MODE,
  SegmentMode,
  segmentAlternatives,
  splitPathByPoints,
  tableTotalMinutes,
} from '../utils/routeSegments';
import { useAlert } from '../../../contexts/AlertContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { retryButtons } from '../../../utils/retryButtons';

Geolocation.setRNConfiguration({
  skipPermissionRequests: true,
  locationProvider: 'playServices',
});

export interface RouteMapSectionHandle {
  /** 순서 확인 시트가 떠 있으면 닫고 true. 뒤로 가기가 지도까지 닫지 않게 한다. */
  dismissProposal: () => boolean;
}

interface RouteMapSectionProps {
  places: MapPlace[];

  onApplyOptimizedOrder?: (orderedPlaceIds: string[]) => void;
  onAddPlace?: () => void;
  ref?: React.Ref<RouteMapSectionHandle>;
}

interface OrderProposal {
  orderedIds: string[];
  places: MapPlace[];
  beforeMinutes: number | null;
  afterMinutes: number | null;
}

const NO_POINTS: RoutePoint[] = [];

const toRoutePoint = (place: MapPlace): RoutePoint => {
  const placeId = place.placeRefId?.trim();

  return {
    lat: place.latitude,
    lng: place.longitude,
    ...(placeId && !placeId.startsWith('custom_') ? { placeId } : {}),
  };
};

export default function RouteMapSection({
  places,
  onApplyOptimizedOrder,
  onAddPlace,
  ref,
}: RouteMapSectionProps) {
  const { showAlert } = useAlert();
  const insets = useSafeAreaInsets();
  const { height: winHeight } = useWindowDimensions();
  const mapRef = useRef<KakaoMapViewHandle>(null);
  // 지도 조작 단추는 아래쪽 시트 바로 위에 붙어 함께 움직인다. 시트가 멈춘 높이는
  // 단추를 감출지, 지도에서 장소를 어디에 보여 줄지 정하는 데 쓴다.
  const sheetHeight = useSharedValue(0);
  const [settledHeight, setSettledHeight] = useState(0);
  const [openHeight, setOpenHeight] = useState(0);
  const [proposalHeight, setProposalHeight] = useState(0);
  const [isCollapsed, setCollapsed] = useState(false);
  const [isLocating, setLocating] = useState(false);
  const [isOptimizing, setOptimizing] = useState(false);
  const [proposal, setProposal] = useState<OrderProposal | null>(null);
  const optimizeControllerRef = useRef<AbortController | null>(null);

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      optimizeControllerRef.current?.abort();
    };
  }, []);

  const validPlaces = useMemo(() => places.filter(hasMapPosition), [places]);
  const points = useMemo(() => validPlaces.map(toRoutePoint), [validPlaces]);
  const key = pointsKey(points);

  const [activeLane, setActiveLane] = useState<{
    key: string;
    mapObj: string;
  } | null>(null);
  const [modes, setModes] = useState<Record<number, SegmentMode>>({});
  const [alternativeIndexes, setAlternativeIndexes] = useState<
    Record<number, number | undefined>
  >({});

  useEffect(() => {
    optimizeControllerRef.current?.abort();
    optimizeControllerRef.current = null;
    setOptimizing(false);
    setProposal(null);
    setActiveLane(null);
    setModes({});
    setAlternativeIndexes({});
  }, [key]);

  // 좌표가 같아도 그날 장소가 바뀌면 찾아 둔 순서를 그대로 적용할 수 없다.
  const placeIds = places.map(place => place.id).join('|');
  useEffect(() => {
    optimizeControllerRef.current?.abort();
    optimizeControllerRef.current = null;
    setOptimizing(false);
    setProposal(null);
  }, [placeIds]);

  useImperativeHandle(
    ref,
    () => ({
      dismissProposal: () => {
        if (!proposal) return false;
        setProposal(null);
        return true;
      },
    }),
    [proposal],
  );

  const proposalPoints = useMemo(
    () => proposal?.places.map(toRoutePoint) ?? NO_POINTS,
    [proposal],
  );
  const usesFoot = Object.values(modes).includes('foot');
  const drivingQuery = useDirections(points, 'driving');
  const footQuery = useDirections(usesFoot ? points : NO_POINTS, 'foot');
  const proposalQuery = useDirections(proposalPoints, 'driving');
  const segmentQuery = useSegmentInfo(points, true);
  const laneQuery = useTransitLane(activeLane?.mapObj ?? null);

  const handleRetry = () => {
    segmentQuery.refetch();
    if (drivingQuery.isError) drivingQuery.refetch();
    if (footQuery.isError) footQuery.refetch();
    mapRef.current?.reloadIfFailed();
  };

  const lanePath = useMemo(
    () => (laneQuery.data?.lanes ?? []).flatMap(lane => lane.path ?? []),
    [laneQuery.data],
  );

  const segments: MapSegment[] = useMemo(() => {
    const split = (
      query: ReturnType<typeof useDirections>,
      target: RoutePoint[],
    ) =>
      isRouteFallback(query.data)
        ? null
        : splitPathByPoints(query.data?.path, target);

    if (proposal) {
      const paths = split(proposalQuery, proposalPoints);
      return proposalPoints.slice(0, -1).map((point, i) => ({
        path: paths?.[i] ?? [point, proposalPoints[i + 1]],
        dashed: false,
      }));
    }

    const drivingPaths = split(drivingQuery, points);
    const footPaths = split(footQuery, points);
    return points.slice(0, -1).map((point, i) => {
      const next = points[i + 1];
      const mode = modes[i] ?? DEFAULT_SEGMENT_MODE;
      if (mode === 'transit') {
        // 노선을 지도에서 보는 중이면 그 길을 실선으로, 아니면 대강의 길을 점선으로
        return activeLane?.key.startsWith(`${i}-`) && lanePath.length > 1
          ? { path: [point, ...lanePath, next], dashed: false }
          : { path: drivingPaths?.[i] ?? [point, next], dashed: true };
      }
      const alternativeIndex = alternativeIndexes[i];
      const alternative =
        alternativeIndex == null
          ? undefined
          : segmentAlternatives(segmentQuery.data?.[mode], i)[alternativeIndex];
      const paths = mode === 'foot' ? footPaths : drivingPaths;
      return {
        path: alternative?.path ?? paths?.[i] ?? [point, next],
        dashed: false,
      };
    });
    // 질의 객체는 그릴 때마다 새로 생겨서 실제로 쓰는 응답만 지켜본다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeLane,
    alternativeIndexes,
    drivingQuery.data,
    footQuery.data,
    lanePath,
    modes,
    points,
    proposal,
    proposalPoints,
    proposalQuery.data,
    segmentQuery.data,
  ]);

  const activeLaneStatus = useMemo(() => {
    if (!activeLane) {
      return null;
    }
    if (laneQuery.isFetching) {
      return 'loading' as const;
    }
    if (
      laneQuery.isError ||
      laneQuery.isPaused ||
      (laneQuery.isSuccess && lanePath.length === 0)
    ) {
      return 'unavailable' as const;
    }
    return 'visible' as const;
  }, [
    activeLane,
    laneQuery.isError,
    laneQuery.isFetching,
    laneQuery.isPaused,
    laneQuery.isSuccess,
    lanePath.length,
  ]);

  const handleToggleLane = useCallback((mapObj: string, laneKey: string) => {
    setActiveLane(prev =>
      prev?.key === laneKey ? null : { key: laneKey, mapObj },
    );
  }, []);

  const handleChangeMode = useCallback(
    (segmentIndex: number, mode: SegmentMode) => {
      setModes(prev => ({ ...prev, [segmentIndex]: mode }));
      setAlternativeIndexes(prev => ({ ...prev, [segmentIndex]: undefined }));
      setActiveLane(prev =>
        prev?.key.startsWith(`${segmentIndex}-`) ? null : prev,
      );
    },
    [],
  );

  const handleSelectAlternative = useCallback(
    (segmentIndex: number, alternativeIndex?: number) => {
      setAlternativeIndexes(prev => ({
        ...prev,
        [segmentIndex]: alternativeIndex,
      }));
    },
    [],
  );

  const placeNames = useMemo(() => validPlaces.map(p => p.name), [validPlaces]);

  // 실패 창의 '다시 시도'가 최신 상태로 다시 부르게 한다.
  const locateRef = useRef<() => void>(() => undefined);
  const optimizeRef = useRef<() => void>(() => undefined);

  const handleLocateResult = useCallback(
    (ok: boolean) => {
      if (!isMountedRef.current) {
        return;
      }
      setLocating(false);
      if (!ok) {
        showAlert({
          title: '현재 위치를 가져오지 못했어요',
          message: '휴대폰의 위치 기능이 켜져 있는지 확인해 주세요.',
          buttons: retryButtons(() => locateRef.current()),
        });
      }
    },
    [showAlert],
  );

  // 두 번 거절하면 허용 창이 다시 뜨지 않아, 켤 수 있는 곳으로 바로 보내 준다.
  const handleLocationDenied = useCallback(() => {
    if (!isMountedRef.current) {
      return;
    }
    setLocating(false);
    showAlert({
      title: '위치 권한이 꺼져 있어요',
      message: '휴대폰 설정에서 켜면 내 위치를 볼 수 있어요.',
      buttons: [
        { text: '닫기', style: 'cancel' },
        { text: '설정 열기', onPress: () => void Linking.openSettings() },
      ],
    });
  }, [showAlert]);

  const handleLocate = useCallback(async () => {
    if (isLocating) {
      return;
    }
    setLocating(true);

    try {
      if (Platform.OS === 'android') {
        const permissions = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
        ]);
        const granted = [
          permissions[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION],
          permissions[PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION],
        ].includes(PermissionsAndroid.RESULTS.GRANTED);
        if (!granted) {
          handleLocationDenied();
          return;
        }
      }

      const moveToCurrentLocation = () => {
        Geolocation.getCurrentPosition(
          position => {
            if (!isMountedRef.current || !mapRef.current) {
              handleLocateResult(false);
              return;
            }
            mapRef.current.moveToLocation(
              position.coords.latitude,
              position.coords.longitude,
            );
          },
          () => handleLocateResult(false),
          {
            enableHighAccuracy: false,
            timeout: 15_000,
            maximumAge: 30_000,
          },
        );
      };

      if (Platform.OS === 'ios') {
        Geolocation.requestAuthorization(
          moveToCurrentLocation,
          handleLocationDenied,
        );
        return;
      }

      moveToCurrentLocation();
    } catch {
      handleLocateResult(false);
    }
  }, [isLocating, handleLocateResult, handleLocationDenied]);

  const handleOptimizeOrder = useCallback(async () => {
    if (!onApplyOptimizedOrder || points.length < 3 || isOptimizing) {
      return;
    }
    const controller = new AbortController();
    optimizeControllerRef.current = controller;
    setOptimizing(true);
    try {
      const result = await fetchRouteTrip(
        points,
        'driving',
        false,
        controller.signal,
      );
      if (!isMountedRef.current || controller.signal.aborted) return;

      const orderedIds = buildOptimizedOrder(places, result?.visitOrder);

      if (!orderedIds) {
        showAlert({
          title: '순서를 정리하지 못했어요',
          message: '잠시 후 다시 시도해 주세요.',
          buttons: retryButtons(() => optimizeRef.current()),
        });
        return;
      }

      const showAlreadyBest = () =>
        showAlert({
          title: '이미 최적 순서예요',
          message: '지금 순서가 가장 짧은 동선이에요.',
        });

      if (isSameOrder(places, orderedIds)) {
        showAlreadyBest();
        return;
      }

      const ordered = result.visitOrder.map(index => validPlaces[index]);
      // 순서를 찾는 계산과 구간별 시간은 서로 다른 곳에서 와서 바로 비교하면 어긋난다.
      // 지금 순서와 새 순서를 같은 표로 다시 물어 비교한다. 못 받으면 시간만 뺀다.
      const [before, after] = await Promise.all(
        [points, ordered.map(toRoutePoint)].map(target =>
          fetchRouteTable(target, 'driving', controller.signal)
            .then(table => tableTotalMinutes(table, target.length))
            .catch(() => null),
        ),
      );
      if (!isMountedRef.current || controller.signal.aborted) return;

      if (before != null && after != null && after >= before) {
        showAlreadyBest();
        return;
      }

      setProposal({
        orderedIds,
        places: ordered,
        beforeMinutes: before,
        afterMinutes: after,
      });
    } catch (e) {
      if (!isMountedRef.current || controller.signal.aborted) return;
      console.warn('순서 최적화 실패:', e);
      showAlert({
        title: '순서를 정리하지 못했어요',
        message: '잠시 후 다시 시도해 주세요.',
        buttons: retryButtons(() => optimizeRef.current()),
      });
    } finally {
      if (optimizeControllerRef.current === controller) {
        optimizeControllerRef.current = null;
        if (isMountedRef.current) setOptimizing(false);
      }
    }
  }, [
    onApplyOptimizedOrder,
    places,
    points,
    validPlaces,
    isOptimizing,
    showAlert,
  ]);

  useEffect(() => {
    locateRef.current = () => void handleLocate();
    optimizeRef.current = () => void handleOptimizeOrder();
  }, [handleLocate, handleOptimizeOrder]);

  const handleApplyProposal = useCallback(() => {
    if (!proposal) return;
    setProposal(null);
    onApplyOptimizedOrder?.(proposal.orderedIds);
  }, [onApplyOptimizedOrder, proposal]);

  const handleSettle = useCallback((height: number) => {
    setSettledHeight(height);
  }, []);

  // 접었을 때는 지도가 다시 움직이지 않도록 펼친 높이만 기억한다.
  useEffect(() => {
    if (!isCollapsed) setOpenHeight(settledHeight);
  }, [isCollapsed, settledHeight]);

  const topBarBottom = insets.top + ROUTE_TOP_BAR_BOTTOM;
  // 시트가 위쪽 막대에 닿을 만큼 올라오면 단추 놓을 자리가 없다.
  const showMapControls =
    !proposal &&
    settledHeight + normalize(12 + 44 + 12) < winHeight - topBarBottom;
  const controlsStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -sheetHeight.value }],
  }));

  const markerRoom = normalize(12) + 17;
  const mapPadding = useMemo(
    () => ({
      top: topBarBottom + markerRoom,
      bottom: proposal
        ? proposalHeight + markerRoom
        : openHeight + normalize(12 + 44) + markerRoom,
    }),
    [markerRoom, openHeight, proposal, proposalHeight, topBarBottom],
  );

  return (
    <View style={sectionStyles.container}>
      <KakaoMapView
        ref={mapRef}
        onLocateResult={handleLocateResult}
        keepMapWhenEmpty
        places={proposal?.places ?? places}
        segments={segments}
        padding={mapPadding}
        style={sectionStyles.edgeMap}
      />

      {showMapControls && (
        <Animated.View style={[sectionStyles.mapControls, controlsStyle]}>
          {onApplyOptimizedOrder && points.length >= 3 && (
            <Touch
              style={[sectionStyles.mapControl, sectionStyles.optimizeButton]}
              onPress={handleOptimizeOrder}
              disabled={isOptimizing}
              accessibilityRole="button"
              accessibilityState={{ disabled: isOptimizing, busy: isOptimizing }}
            >
              {isOptimizing ? (
                <Spinner color={'#4B5563'} trackColor={'#D1D5DB'} />
              ) : (
                <Wand2
                  size={normalize(17)}
                  color={'#1A1A1A'}
                  strokeWidth={1.9}
                />
              )}
              <Text
                style={[
                  sectionStyles.optimizeText,
                  isOptimizing && sectionStyles.optimizeTextBusy,
                ]}
              >
                {isOptimizing ? '순서 찾는 중…' : '가까운 순서로 정리'}
              </Text>
            </Touch>
          )}

          <Touch
            style={sectionStyles.mapControl}
            onPress={handleLocate}
            disabled={isLocating}
            accessibilityRole="button"
            accessibilityLabel="내 위치로 이동"
            accessibilityState={{ disabled: isLocating }}
          >
            {isLocating ? (
              <Spinner />
            ) : (
              <LocateFixed
                size={normalize(20)}
                color={'#1A1A1A'}
                strokeWidth={1.9}
              />
            )}
          </Touch>
        </Animated.View>
      )}

      {proposal ? (
        <OptimizedOrderSheet
          items={proposal.places.map(place => ({
            id: place.id,
            name: place.name,
            originalNumber: validPlaces.findIndex(p => p.id === place.id) + 1,
          }))}
          beforeMinutes={proposal.beforeMinutes}
          afterMinutes={proposal.afterMinutes}
          onCancel={() => setProposal(null)}
          onApply={handleApplyProposal}
          onLayoutHeight={setProposalHeight}
        />
      ) : (
        <RouteSegmentSheet
          listKey={key}
          collapsed={isCollapsed}
          onChangeCollapsed={setCollapsed}
          height={sheetHeight}
          onSettle={handleSettle}
          placeNames={placeNames}
          data={segmentQuery.data}
          isLoading={segmentQuery.isFetching}
          // 인터넷이 없으면 요청이 멈춰 있을 뿐 오류로 끝나지 않는다.
          isError={
            segmentQuery.isError ||
            (segmentQuery.isPending && segmentQuery.isPaused)
          }
          onRetry={handleRetry}
          onAddPlace={onAddPlace}
          modes={modes}
          onChangeMode={handleChangeMode}
          alternativeIndexes={alternativeIndexes}
          onSelectAlternative={handleSelectAlternative}
          activeLaneKey={activeLane?.key ?? null}
          activeLaneStatus={activeLaneStatus}
          onToggleLane={handleToggleLane}
        />
      )}
    </View>
  );
}

const sectionStyles = StyleSheet.create({
  container: {
    flex: 1,
  },
  edgeMap: { borderRadius: 0 },
  mapControls: {
    position: 'absolute',
    right: normalize(12),
    bottom: normalize(12),
    flexDirection: 'row',
    gap: normalize(8),
  },
  mapControl: {
    width: normalize(44),
    height: normalize(44),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: normalize(22),
    backgroundColor: '#FFFFFF',
    shadowColor: '#1A1A1A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  optimizeButton: {
    width: 'auto',
    flexDirection: 'row',
    gap: normalize(6),
    paddingHorizontal: normalize(14),
  },
  optimizeText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  optimizeTextBusy: { color: '#4B5563' },
});
