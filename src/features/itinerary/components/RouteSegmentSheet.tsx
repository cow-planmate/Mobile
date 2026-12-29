import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Bus from 'lucide-react-native/dist/esm/icons/bus';
import Car from 'lucide-react-native/dist/esm/icons/car';
import Check from 'lucide-react-native/dist/esm/icons/check';
import ChevronDown from 'lucide-react-native/dist/esm/icons/chevron-down';
import ChevronUp from 'lucide-react-native/dist/esm/icons/chevron-up';
import Footprints from 'lucide-react-native/dist/esm/icons/footprints';
import Animated, {
  Easing,
  SharedValue,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Chip, EdgeScrollView } from '../../../components/ui';
import {
  RouteAlternative,
  TransitRouteOption,
  TransitStep,
} from '../../../api/route';
import { SegmentInfo } from '../hooks/useRouteQueries';
import {
  BUS_TYPE_LABELS,
  INTERCITY_TRAFFIC,
  PATH_TYPE,
  TRAFFIC_TYPE,
  TRANSIT_API_LIMIT_SUMMARY,
  isTransitApiLimitError,
  stepColor,
} from '../constants/transit';
import {
  DEFAULT_SEGMENT_MODE,
  SegmentMode,
  segmentAlternatives,
  segmentRoute,
} from '../utils/routeSegments';
import { formatMinutes } from '../utils/formatDuration';
import { keepWords } from '../../../utils/keepWords';
import { normalize } from '../../../utils/normalize';
import { FIXED_SLOT_TEXT_SCALE } from '../../../utils/textScale';
import { styles, COLORS } from './RouteSegmentSheet.styles';

/** 위쪽 막대가 끝나는 자리(상태바 아래로 12 띄운 64 높이) */
export const ROUTE_TOP_BAR_BOTTOM = normalize(76);

/** 시트를 펴도 남겨 둘 지도 높이(지도 단추 줄과 이름표 여백을 뺀 자리가 100쯤 된다) */
const MAP_ROOM = normalize(216);

const MODES = [
  { key: 'transit', label: '대중교통', Icon: Bus },
  { key: 'driving', label: '자동차', Icon: Car },
  { key: 'foot', label: '도보', Icon: Footprints },
] as const;

const formatMeters = (meters?: number | null): string | null => {
  if (meters == null || Number.isNaN(meters)) return null;
  return meters < 1000
    ? `${Math.round(meters)}m`
    : `${(meters / 1000).toFixed(1)}km`;
};

/** 서버는 요금을 모를 때 0을 준다. 공짜로 읽히지 않게 요금을 비운다. */
const formatPayment = (payment?: number | null): string | null => {
  if (!payment) return null;
  const grouped = String(Math.round(payment)).replace(
    /\B(?=(\d{3})+(?!\d))/g,
    ',',
  );
  return `${grouped}원`;
};

const intercityTraffic = (step: TransitStep) =>
  step.trafficType == null ? undefined : INTERCITY_TRAFFIC[step.trafficType];

/** 경로에서 타는 기차·고속/시외버스·비행기. 도시 안 경로면 비어 있다. */
const intercityLegs = (route?: TransitRouteOption) =>
  (route?.steps ?? []).flatMap(step => intercityTraffic(step) ?? []);

const uniqueJoin = (names: string[]): string =>
  Array.from(new Set(names)).join('+');

/** 경로를 거르는 칩에 적는 종류 이름 */
const routeKind = (route: TransitRouteOption): string | null => {
  const legs = intercityLegs(route);
  if (legs.length > 0) {
    const kind = uniqueJoin(legs.map(leg => leg.group).sort());
    return kind === '버스' ? '고속·시외버스' : kind;
  }
  switch (route.pathType) {
    case PATH_TYPE.BUS:
      return '버스';
    case PATH_TYPE.SUBWAY:
      return '지하철';
    case PATH_TYPE.SUBWAY_BUS:
      return '버스+지하철';
    default:
      return null;
  }
};

/** 갈아탄 횟수. 버스 한 번만 타면 환승이 아니므로 탄 횟수에서 하나를 뺀다. */
const formatTransfers = (route: TransitRouteOption): string | null => {
  // 도시를 오가는 경로는 서버가 탄 횟수를 0으로 주므로 타는 단계를 센다.
  const rides =
    intercityLegs(route).length > 0
      ? route.steps.filter(step => step.trafficType !== TRAFFIC_TYPE.WALK)
          .length
      : (route.busTransitCount ?? 0) + (route.subwayTransitCount ?? 0);
  const count = rides - 1;
  return count > 0 ? `환승 ${count}회` : null;
};

const joinParts = (...parts: (string | null | undefined)[]): string =>
  parts.filter(Boolean).join(' · ');

export const NumberBadge = ({ number }: { number: number }) => (
  <View style={styles.numberBadge}>
    <Text style={styles.numberBadgeText}>{number}</Text>
  </View>
);

const ModeTabs = ({
  segmentIndex,
  data,
  mode,
  alternativeIndex,
  onChange,
}: {
  segmentIndex: number;
  data?: SegmentInfo;
  mode: SegmentMode;
  alternativeIndex?: number;
  onChange: (mode: SegmentMode) => void;
}) => (
  <View style={styles.tabs} accessibilityRole="tablist">
    {MODES.map(({ key, label, Icon }) => {
      const selected = mode === key;
      const failed =
        key === 'transit'
          ? data?.failures?.transit[segmentIndex]
          : data?.failures?.[key];
      const { minutes } = segmentRoute(
        data,
        segmentIndex,
        key,
        selected ? alternativeIndex : undefined,
      );
      const time =
        formatMinutes(minutes) ?? (failed ? '조회 실패' : '경로 없음');
      return (
        <TouchableOpacity
          key={key}
          style={[styles.tab, selected && styles.tabActive]}
          onPress={() => onChange(key)}
          activeOpacity={0.7}
          accessibilityRole="tab"
          accessibilityLabel={`${segmentIndex + 1}구간 ${label} ${time}`}
          accessibilityState={{ selected }}
        >
          <Text
            style={[styles.tabTime, selected && styles.tabTimeActive]}
            numberOfLines={1}
            maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
          >
            {time}
          </Text>
          <View style={styles.tabLabelRow}>
            <Icon
              size={normalize(13)}
              color={selected ? COLORS.text : COLORS.textLabel}
              strokeWidth={1.8}
            />
            <Text style={[styles.tabLabel, selected && styles.tabLabelActive]}>
              {label}
            </Text>
          </View>
        </TouchableOpacity>
      );
    })}
  </View>
);

const RouteOption = ({
  title,
  minutes,
  meters,
  selected,
  onPress,
}: {
  title: string;
  minutes: number | null;
  meters: number | null;
  selected: boolean;
  onPress: () => void;
}) => (
  <TouchableOpacity
    style={[styles.option, selected && styles.optionSelected]}
    onPress={onPress}
    activeOpacity={0.75}
    accessibilityRole="radio"
    accessibilityLabel={title}
    accessibilityState={{ checked: selected }}
  >
    <Text style={[styles.optionTitle, selected && styles.optionTitleSelected]}>
      {title}
    </Text>
    <Text style={styles.optionMeta}>
      {joinParts(formatMinutes(minutes), formatMeters(meters))}
    </Text>
    {selected && (
      <Check size={normalize(18)} color={COLORS.primary} strokeWidth={2.4} />
    )}
  </TouchableOpacity>
);

const RoadOptions = ({
  data,
  segmentIndex,
  mode,
  alternatives,
  alternativeIndex,
  onSelect,
}: {
  data?: SegmentInfo;
  segmentIndex: number;
  mode: 'driving' | 'foot';
  alternatives: RouteAlternative[];
  alternativeIndex?: number;
  onSelect: (alternativeIndex?: number) => void;
}) => (
  <View
    style={styles.options}
    accessibilityRole="radiogroup"
    accessibilityLabel="경로 선택"
  >
    <RouteOption
      title="추천 경로"
      {...segmentRoute(data, segmentIndex, mode)}
      selected={alternativeIndex == null}
      onPress={() => onSelect(undefined)}
    />
    {alternatives.map((_, index) => (
      <RouteOption
        key={index}
        title={`대안 경로 ${index + 1}`}
        {...segmentRoute(data, segmentIndex, mode, index)}
        selected={alternativeIndex === index}
        onPress={() => onSelect(index)}
      />
    ))}
  </View>
);

const RouteBar = ({ steps }: { steps: TransitStep[] }) => (
  <View style={styles.bar}>
    {steps.map((step, i) => (
      <View
        key={i}
        style={[
          styles.barSegment,
          { flexGrow: step.sectionTime || 1, backgroundColor: stepColor(step) },
          i > 0 && !!intercityTraffic(step) && styles.barSegmentDivided,
        ]}
      >
        {step.sectionTime != null && (
          <Text
            style={[
              styles.barText,
              step.trafficType === TRAFFIC_TYPE.WALK && styles.barTextWalk,
            ]}
            numberOfLines={1}
          >
            {step.sectionTime}
          </Text>
        )}
      </View>
    ))}
  </View>
);

const StepRow = ({ step }: { step: TransitStep }) => {
  const [open, setOpen] = useState(false);
  const isBus = step.trafficType === TRAFFIC_TYPE.BUS;
  const isSubway = step.trafficType === TRAFFIC_TYPE.SUBWAY;
  const intercity = intercityTraffic(step);
  if (!isBus && !isSubway && !intercity) return null;

  const stops = step.passStops ?? [];
  const meta = joinParts(
    step.intervalTime != null
      ? `배차 ${formatMinutes(step.intervalTime)}`
      : null,
    isSubway && step.startExitNo ? `${step.startExitNo}번 출구` : null,
    stops.length > 0 ? `경유 정류장 ${stops.length}개` : null,
  );
  const StopsIcon = open ? ChevronUp : ChevronDown;

  let tag: string;
  let rideText: string | null;
  if (isBus) {
    tag = (step.busType != null && BUS_TYPE_LABELS[step.busType]) || '버스';
    rideText = step.startName;
  } else if (step.trafficType === TRAFFIC_TYPE.FLIGHT) {
    tag = intercity!.label;
    rideText = `${step.startName} 출발 ~ ${step.endName} 도착`;
  } else if (intercity && step.trafficType !== TRAFFIC_TYPE.TRAIN) {
    tag = intercity.label;
    rideText = `${step.startName} 승차 ~ ${step.endName} 하차`;
  } else {
    tag = intercity?.label ?? (step.laneName || '지하철');
    rideText = `${step.startName}역 승차 ~ ${step.endName}역 하차`;
  }

  return (
    <View style={styles.step}>
      <View style={[styles.stepTag, { backgroundColor: stepColor(step) }]}>
        <Text style={styles.stepTagText}>{tag}</Text>
      </View>
      <View style={styles.stepBody}>
        <Text style={styles.stepText}>
          {rideText && keepWords(rideText)}
          {isBus && !!step.laneName && (
            <Text style={styles.stepLane}> {step.laneName}</Text>
          )}
        </Text>
        {!!meta && (
          <TouchableOpacity
            style={styles.stepMetaRow}
            onPress={() => setOpen(prev => !prev)}
            disabled={stops.length === 0}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10 }}
            accessibilityRole={stops.length > 0 ? 'button' : undefined}
            accessibilityState={
              stops.length > 0 ? { expanded: open } : undefined
            }
          >
            <Text style={styles.cardMeta}>{meta}</Text>
            {stops.length > 0 && (
              <StopsIcon size={normalize(14)} color={COLORS.textMuted} />
            )}
          </TouchableOpacity>
        )}
        {open &&
          stops.map((stop, i) => (
            <Text key={i} style={styles.cardMeta}>
              {stop.stationName ?? '-'}
            </Text>
          ))}
      </View>
    </View>
  );
};

type LaneStatus = 'loading' | 'unavailable' | 'visible' | null;

const TransitRouteCard = ({
  route,
  isLaneActive,
  laneStatus,
  onToggleLane,
}: {
  route: TransitRouteOption;
  isLaneActive: boolean;
  laneStatus: LaneStatus;
  onToggleLane: () => void;
}) => {
  const meta = joinParts(
    formatTransfers(route),
    route.totalWalk ? `도보 ${route.totalWalk}m` : null,
  );

  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <Text style={styles.cardTime}>
          {formatMinutes(route.totalTime) ?? '—'}
        </Text>
        <Text style={styles.cardPayment}>{formatPayment(route.payment)}</Text>
      </View>
      {!!meta && <Text style={styles.cardMeta}>{meta}</Text>}

      <RouteBar steps={route.steps} />
      {route.steps.map((step, i) => (
        <StepRow key={i} step={step} />
      ))}

      {!!route.mapObj && (
        <>
          <TouchableOpacity
            style={[styles.mapToggle, isLaneActive && styles.mapToggleActive]}
            onPress={onToggleLane}
            activeOpacity={0.8}
            accessibilityRole="button"
          >
            <Text
              style={[
                styles.mapToggleText,
                isLaneActive && styles.mapToggleTextActive,
              ]}
            >
              {isLaneActive && laneStatus === 'loading'
                ? '경로 불러오는 중'
                : isLaneActive
                  ? '지도에서 숨기기'
                  : '지도에서 보기'}
            </Text>
          </TouchableOpacity>
          {isLaneActive && laneStatus === 'unavailable' && (
            <Text style={[styles.cardMeta, styles.mapUnavailable]}>
              대중교통 경로선을 불러오지 못했어요
            </Text>
          )}
        </>
      )}
    </View>
  );
};

/** 칩을 늘어놓는 순서 */
const KIND_ORDER = [
  '버스',
  '지하철',
  '버스+지하철',
  '기차',
  '고속·시외버스',
  '비행기',
  '기차+버스',
  '기차+비행기',
  '버스+비행기',
  '기차+버스+비행기',
];

const TransitRoutes = ({
  routes,
  segmentIndex,
  activeLaneKey,
  activeLaneStatus,
  onToggleLane,
}: {
  routes: TransitRouteOption[];
  segmentIndex: number;
  activeLaneKey: string | null;
  activeLaneStatus: LaneStatus;
  onToggleLane: (mapObj: string, key: string) => void;
}) => {
  const [filter, setFilter] = useState<string | null>(null);
  const kinds = KIND_ORDER.map(label => ({
    label,
    count: routes.filter(route => routeKind(route) === label).length,
  })).filter(kind => kind.count > 0);

  return (
    <View>
      {/* 고를 종류가 하나뿐이면 거르는 단추가 필요 없다 */}
      {kinds.length > 1 && (
        <View style={styles.chipRow}>
          <Chip
            size="s"
            label="전체"
            selected={filter === null}
            onPress={() => setFilter(null)}
          />
          {kinds.map(kind => (
            <Chip
              key={kind.label}
              size="s"
              label={kind.label}
              count={kind.count}
              selected={filter === kind.label}
              onPress={() => setFilter(kind.label)}
            />
          ))}
        </View>
      )}
      {routes.map((route, index) => {
        if (filter !== null && routeKind(route) !== filter) return null;
        const laneKey = `${segmentIndex}-${index}`;
        return (
          <TransitRouteCard
            key={laneKey}
            route={route}
            isLaneActive={activeLaneKey === laneKey}
            laneStatus={activeLaneStatus}
            onToggleLane={() => onToggleLane(route.mapObj as string, laneKey)}
          />
        );
      })}
    </View>
  );
};

const SegmentDetail = ({
  data,
  segmentIndex,
  mode,
  alternativeIndex,
  onSelectAlternative,
  activeLaneKey,
  activeLaneStatus,
  onToggleLane,
}: {
  data?: SegmentInfo;
  segmentIndex: number;
  mode: SegmentMode;
  alternativeIndex?: number;
  onSelectAlternative: (alternativeIndex?: number) => void;
  activeLaneKey: string | null;
  activeLaneStatus: LaneStatus;
  onToggleLane: (mapObj: string, key: string) => void;
}) => {
  const [expanded, setExpanded] = useState(false);

  const transit = data?.transit?.[segmentIndex];
  const routes = transit?.available ? transit.routes ?? [] : [];
  const alternatives =
    mode === 'transit' ? [] : segmentAlternatives(data?.[mode], segmentIndex);
  const { minutes, meters } = segmentRoute(
    data,
    segmentIndex,
    mode,
    alternativeIndex,
  );
  const failed =
    mode === 'transit'
      ? data?.failures?.transit[segmentIndex]
      : data?.failures?.[mode];
  const modeLabel = MODES.find(item => item.key === mode)!.label;

  let text: string;
  if (minutes == null && failed) {
    text = `${modeLabel} 정보를 불러오지 못했어요`;
  } else if (mode === 'transit' && routes.length === 0) {
    text = isTransitApiLimitError(transit)
      ? TRANSIT_API_LIMIT_SUMMARY
      : '자동차나 도보로 확인해 보세요';
  } else if (minutes == null) {
    text = '다른 이동 방법으로 확인해 보세요';
  } else if (mode === 'transit') {
    const legs = intercityLegs(routes[0]);
    const transfers = formatTransfers(routes[0]);
    const summary = joinParts(
      uniqueJoin(legs.map(leg => leg.label)),
      formatPayment(routes[0].payment),
      transfers,
    );
    // 서버가 주는 시간은 타는 시간뿐이라 역·터미널까지 가는 시간이 빠져 있다.
    // 환승까지 적으면 한 줄에 안 들어가므로 줄을 나눈다.
    text =
      legs.length > 0
        ? `${summary}${transfers ? '\n' : ' · '}타는 곳까지 이동 별도`
        : summary;
  } else {
    text = formatMeters(meters) ?? '';
  }

  const canExpand =
    mode === 'transit' ? routes.length > 0 : alternatives.length > 0;
  const ToggleIcon = expanded ? ChevronUp : ChevronDown;

  return (
    <>
      <View style={styles.detailRow}>
        <Text style={styles.detailText}>{text}</Text>
        {canExpand && (
          <TouchableOpacity
            style={styles.detailButton}
            onPress={() => setExpanded(prev => !prev)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`${segmentIndex + 1}구간 ${
              expanded ? '경로 접기' : '경로 자세히'
            }`}
            accessibilityState={{ expanded }}
          >
            <Text style={styles.detailButtonText}>
              {expanded ? '접기' : '경로 자세히'}
            </Text>
            <ToggleIcon size={normalize(16)} color={COLORS.textLabel} />
          </TouchableOpacity>
        )}
      </View>
      {expanded &&
        canExpand &&
        (mode === 'transit' ? (
          <TransitRoutes
            routes={routes}
            segmentIndex={segmentIndex}
            activeLaneKey={activeLaneKey}
            activeLaneStatus={activeLaneStatus}
            onToggleLane={onToggleLane}
          />
        ) : (
          <RoadOptions
            data={data}
            segmentIndex={segmentIndex}
            mode={mode}
            alternatives={alternatives}
            alternativeIndex={alternativeIndex}
            onSelect={onSelectAlternative}
          />
        ))}
    </>
  );
};

export interface RouteSegmentSheetProps {
  /** 장소가 바뀌면 달라지는 값. 펼쳐 둔 경로를 새 장소에 이어 붙이지 않는 데 쓴다. */
  listKey?: string;
  collapsed: boolean;
  onChangeCollapsed: (collapsed: boolean) => void;
  /** 시트가 차지하는 높이. 지도 단추가 움직임을 그대로 따라가게 밖에서 만들어 넘긴다. */
  height: SharedValue<number>;
  /** 시트가 멈출 높이가 정해졌을 때 */
  onSettle?: (height: number) => void;

  placeNames: string[];
  data?: SegmentInfo;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  /** 장소가 모자랄 때 누르는 버튼. 없으면(보기 화면) 버튼을 두지 않는다. */
  onAddPlace?: () => void;

  modes: Record<number, SegmentMode>;
  onChangeMode: (segmentIndex: number, mode: SegmentMode) => void;
  alternativeIndexes: Record<number, number | undefined>;
  onSelectAlternative: (
    segmentIndex: number,
    alternativeIndex?: number,
  ) => void;

  activeLaneKey: string | null;
  activeLaneStatus?: LaneStatus;
  onToggleLane: (mapObj: string, key: string) => void;
}

export default function RouteSegmentSheet({
  listKey,
  collapsed,
  onChangeCollapsed,
  height,
  onSettle,
  placeNames,
  data,
  isLoading,
  isError,
  onRetry,
  onAddPlace,
  modes,
  onChangeMode,
  alternativeIndexes,
  onSelectAlternative,
  activeLaneKey,
  activeLaneStatus = null,
  onToggleLane,
}: RouteSegmentSheetProps) {
  const insets = useSafeAreaInsets();
  const { height: winHeight } = useWindowDimensions();
  const segmentCount = Math.max(placeNames.length - 1, 0);
  const isEmpty = segmentCount === 0;
  const showLoading = isLoading && !data;

  const minHeight = normalize(76) + insets.bottom;
  // 작은 화면에서는 위쪽 지도에 장소를 맞춰 보여 줄 자리가 남게 시트를 낮춘다.
  const midHeight = Math.min(
    normalize(404) + insets.bottom,
    winHeight - insets.top - ROUTE_TOP_BAR_BOTTOM - MAP_ROOM,
  );
  const emptyHeight = normalize(212) + insets.bottom;
  const maxHeight = Math.max(
    midHeight,
    winHeight - insets.top - ROUTE_TOP_BAR_BOTTOM - normalize(12),
  );

  // 접었다 펴면 마지막으로 맞춰 둔 높이로 돌아간다.
  const openHeightRef = useRef(midHeight);
  const startHeight = useSharedValue(0);

  const settle = useCallback(
    (target: number) => {
      height.value = withTiming(target, {
        duration: 200,
        easing: Easing.out(Easing.cubic),
      });
      onSettle?.(target);
    },
    [height, onSettle],
  );

  useEffect(() => {
    settle(
      isEmpty ? emptyHeight : collapsed ? minHeight : openHeightRef.current,
    );
  }, [collapsed, isEmpty, emptyHeight, minHeight, settle]);

  const handleDragEnd = useCallback(
    (current: number, velocityY: number) => {
      let target = current;
      if (velocityY < -500) {
        target = current < midHeight ? midHeight : maxHeight;
      } else if (velocityY > 500) {
        target = current > midHeight ? midHeight : minHeight;
      } else if (current > maxHeight - normalize(32)) {
        target = maxHeight;
      } else if (current < minHeight + normalize(60)) {
        target = minHeight;
      }
      if (target > minHeight) openHeightRef.current = target;
      settle(target);
      onChangeCollapsed(target === minHeight);
    },
    [maxHeight, midHeight, minHeight, onChangeCollapsed, settle],
  );

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(!isEmpty)
        .onStart(() => {
          startHeight.value = height.value;
        })
        .onUpdate(event => {
          height.value = Math.max(
            minHeight,
            Math.min(maxHeight, startHeight.value - event.translationY),
          );
        })
        .onEnd(event => {
          runOnJS(handleDragEnd)(height.value, event.velocityY);
        }),
    [isEmpty, minHeight, maxHeight, handleDragEnd, height, startHeight],
  );

  const panelStyle = useAnimatedStyle(() => ({ height: height.value }));

  const total = useMemo(() => {
    if (isEmpty || isError) return '';
    if (showLoading) return '불러오는 중…';
    let sum = 0;
    let unknown = 0;
    let atLeast = false;
    for (let i = 0; i < segmentCount; i += 1) {
      const mode = modes[i] ?? DEFAULT_SEGMENT_MODE;
      const { minutes } = segmentRoute(data, i, mode, alternativeIndexes[i]);
      if (minutes == null) unknown += 1;
      else sum += minutes;
      if (
        mode === 'transit' &&
        minutes != null &&
        intercityLegs(data?.transit?.[i]?.routes?.[0]).length > 0
      ) {
        atLeast = true;
      }
    }
    if (unknown === segmentCount) return '';
    return `총 ${formatMinutes(sum)}${
      unknown > 0 || atLeast ? ' 이상' : ''
    }`;
  }, [
    alternativeIndexes,
    data,
    isEmpty,
    isError,
    modes,
    segmentCount,
    showLoading,
  ]);

  const CollapseIcon = collapsed ? ChevronUp : ChevronDown;

  const renderBody = () => {
    if (isEmpty) {
      return (
        <View style={styles.state}>
          <Text style={styles.stateTitle}>아직 이동할 구간이 없어요</Text>
          <Text style={styles.stateText}>
            장소를 2곳 이상 넣으면 이동 시간을 볼 수 있어요.
          </Text>
          {onAddPlace && (
            <TouchableOpacity
              style={styles.stateButton}
              onPress={onAddPlace}
              activeOpacity={0.8}
              accessibilityRole="button"
            >
              <Text style={styles.stateButtonText}>장소 추가하기</Text>
            </TouchableOpacity>
          )}
        </View>
      );
    }
    if (isError && !isLoading) {
      return (
        <View style={[styles.state, styles.stateCentered]}>
          <Text style={styles.stateTitle}>구간 정보를 불러오지 못했어요</Text>
          <Text style={styles.stateText}>
            인터넷 연결을 확인하고 다시 시도해 주세요.
          </Text>
          <TouchableOpacity
            style={styles.stateButton}
            onPress={onRetry}
            activeOpacity={0.8}
            accessibilityRole="button"
          >
            <Text style={styles.stateButtonText}>다시 시도</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return (
      <>
        {!!data?.failures && (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>
              일부 이동 정보를 불러오지 못했어요
            </Text>
            <TouchableOpacity
              style={styles.bannerButton}
              onPress={onRetry}
              disabled={isLoading}
              accessibilityRole="button"
              accessibilityState={{ disabled: isLoading }}
            >
              <Text style={styles.bannerButtonText}>
                {isLoading ? '불러오는 중…' : '다시 시도'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
        <EdgeScrollView
          key={listKey}
          frameStyle={[
            styles.scrollFrame,
            { marginBottom: insets.bottom + normalize(16) },
          ]}
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          {placeNames.slice(0, -1).map((name, i) => {
            const mode = modes[i] ?? DEFAULT_SEGMENT_MODE;
            return (
              <View key={i} style={styles.segment}>
                <View style={styles.rail}>
                  <NumberBadge number={i + 1} />
                  <View style={styles.railLine} />
                </View>
                <View style={styles.segmentBody}>
                  <Text style={styles.placeName} numberOfLines={1}>
                    {name}
                  </Text>
                  {showLoading ? (
                    <View style={styles.skeletonTabs}>
                      <View style={styles.skeletonBar} />
                      <View style={styles.skeletonBar} />
                      <View style={styles.skeletonBar} />
                    </View>
                  ) : (
                    <>
                      <ModeTabs
                        segmentIndex={i}
                        data={data}
                        mode={mode}
                        alternativeIndex={alternativeIndexes[i]}
                        onChange={next => onChangeMode(i, next)}
                      />
                      <SegmentDetail
                        data={data}
                        segmentIndex={i}
                        mode={mode}
                        alternativeIndex={alternativeIndexes[i]}
                        onSelectAlternative={index =>
                          onSelectAlternative(i, index)
                        }
                        activeLaneKey={activeLaneKey}
                        activeLaneStatus={activeLaneStatus}
                        onToggleLane={onToggleLane}
                      />
                    </>
                  )}
                </View>
              </View>
            );
          })}
          <View style={styles.destination}>
            <NumberBadge number={placeNames.length} />
            <Text style={styles.placeName} numberOfLines={1}>
              {placeNames[placeNames.length - 1]}
            </Text>
          </View>
        </EdgeScrollView>
      </>
    );
  };

  return (
    <Animated.View style={[styles.panel, panelStyle]}>
      <GestureDetector gesture={panGesture}>
        <View
          style={styles.grabArea}
          accessibilityRole="adjustable"
          accessibilityLabel="구간별 이동 높이 조절"
        >
          <View style={styles.grabber} />
        </View>
      </GestureDetector>
      <View style={styles.header}>
        <GestureDetector gesture={panGesture}>
          <View style={styles.heading}>
            <Text style={styles.title}>구간별 이동</Text>
            <Text
              style={styles.total}
              numberOfLines={1}
              accessibilityLiveRegion="polite"
            >
              {total}
            </Text>
          </View>
        </GestureDetector>
        {!isEmpty && (
          <TouchableOpacity
            style={styles.collapseButton}
            onPress={() => onChangeCollapsed(!collapsed)}
            accessibilityRole="button"
            accessibilityLabel={
              collapsed ? '구간별 이동 펼치기' : '구간별 이동 접기'
            }
            accessibilityState={{ expanded: !collapsed }}
          >
            <CollapseIcon size={normalize(20)} color={COLORS.textLabel} />
          </TouchableOpacity>
        )}
      </View>
      <View
        style={styles.body}
        importantForAccessibility={
          collapsed && !isEmpty ? 'no-hide-descendants' : 'auto'
        }
      >
        {renderBody()}
      </View>
    </Animated.View>
  );
}
