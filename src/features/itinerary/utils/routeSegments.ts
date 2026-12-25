import {
  RouteAlternative,
  RoutePoint,
  RouteTableResponse,
} from '../../../api/route';
import type { SegmentInfo } from '../hooks/useRouteQueries';

export type SegmentMode = 'transit' | 'driving' | 'foot';

/** 구간을 처음 볼 때 고르고 있는 이동 방법 */
export const DEFAULT_SEGMENT_MODE: SegmentMode = 'transit';

const secondsToMinutes = (seconds?: number | null): number | null =>
  seconds == null || Number.isNaN(seconds)
    ? null
    : Math.max(1, Math.round(seconds / 60));

export const segmentAlternatives = (
  table: RouteTableResponse | null | undefined,
  segmentIndex: number,
): RouteAlternative[] =>
  table?.legs?.find(leg => leg.fromIndex === segmentIndex)?.alternatives ?? [];

/** 구간 하나의 이동 시간(분)과 거리(m). 모르면 null. */
export const segmentRoute = (
  data: SegmentInfo | undefined,
  segmentIndex: number,
  mode: SegmentMode,
  alternativeIndex?: number,
): { minutes: number | null; meters: number | null } => {
  if (mode === 'transit') {
    const transit = data?.transit?.[segmentIndex];
    const best = transit?.available ? transit.routes?.[0] : null;
    return { minutes: best?.totalTime ?? null, meters: null };
  }
  const table = data?.[mode];
  const alternative =
    alternativeIndex == null
      ? undefined
      : segmentAlternatives(table, segmentIndex)[alternativeIndex];
  if (alternative) {
    return {
      minutes: secondsToMinutes(alternative.duration),
      meters: alternative.distance,
    };
  }
  return {
    minutes: secondsToMinutes(
      table?.durations?.[segmentIndex]?.[segmentIndex + 1],
    ),
    meters: table?.distances?.[segmentIndex]?.[segmentIndex + 1] ?? null,
  };
};

/** 순서대로 이어 갈 때 걸리는 시간(분). 한 구간이라도 모르면 null. */
export const tableTotalMinutes = (
  table: RouteTableResponse | null | undefined,
  pointCount: number,
): number | null => {
  let seconds = 0;
  for (let i = 0; i < pointCount - 1; i += 1) {
    const value = table?.durations?.[i]?.[i + 1];
    if (value == null) return null;
    seconds += value;
  }
  return Math.round(seconds / 60);
};

/** 전체 경로선을 장소마다 끊어 구간별 선으로 나눈다. */
export const splitPathByPoints = (
  path: RoutePoint[] | undefined,
  points: RoutePoint[],
): RoutePoint[][] | null => {
  if (!path || path.length < 2 || points.length < 2) return null;

  const cuts = [0];
  for (let i = 1; i < points.length - 1; i += 1) {
    let nearest = cuts[i - 1];
    let shortest = Infinity;
    for (let j = cuts[i - 1]; j < path.length; j += 1) {
      const distance =
        (path[j].lat - points[i].lat) ** 2 + (path[j].lng - points[i].lng) ** 2;
      if (distance < shortest) {
        shortest = distance;
        nearest = j;
      }
    }
    cuts.push(nearest);
  }
  cuts.push(path.length - 1);

  return points
    .slice(0, -1)
    .map((point, i) => [
      point,
      ...path.slice(cuts[i], cuts[i + 1] + 1),
      points[i + 1],
    ]);
};
