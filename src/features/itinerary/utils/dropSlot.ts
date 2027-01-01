/** 이미 자리를 차지한 구간. 분 단위다. */
export type BusySlot = { start: number; end: number };

/** 이보다 좁은 틈에는 놓지 않는다. 15분 눈금 한 칸이다. */
const MIN_BLOCK = 15;

/** 시간표에 놓을 때 맞추는 눈금(분). */
const STEP = 15;
const floorStep = (minutes: number) => Math.floor(minutes / STEP) * STEP;
const ceilStep = (minutes: number) => Math.ceil(minutes / STEP) * STEP;

/**
 * busy를 합쳐, 하루 안에서 비어 있는 구간들을 앞에서부터 돌려준다.
 * 놓은 시각은 15분 눈금으로 반올림되므로, 이웃이 눈금 사이(10:05)에서 끝나면
 * 빈칸을 안쪽 눈금까지 줄인다. 그대로 두면 반올림한 뒤 이웃과 겹친다.
 */
const freeGaps = (busy: BusySlot[], bounds: { min: number; max: number }) => {
  const gaps: BusySlot[] = [];
  let cursor = bounds.min;
  [...busy]
    .sort((a, b) => a.start - b.start)
    .forEach(b => {
      if (b.start > cursor) gaps.push({ start: cursor, end: Math.min(floorStep(b.start), bounds.max) });
      cursor = Math.max(cursor, ceilStep(b.end));
    });
  if (cursor < bounds.max) gaps.push({ start: cursor, end: bounds.max });
  return gaps;
};

/**
 * 시간표를 눌러 고르는 대신 목록에서 고를 수 있게, 놓을 만한 시간을 앞에서부터 늘어놓는다.
 * 빈칸마다 맨 앞 시간을 넣고, 칸이 길면 그 뒤로 매 정각을 더한다.
 * 빈칸이 놓을 길이보다 짧으면 findDropSlot처럼 그 칸에 맞춰 줄인다.
 */
export const listDropSlots = (
  duration: number,
  busy: BusySlot[],
  bounds: { min: number; max: number },
): { start: number; end: number; isGapStart: boolean }[] =>
  freeGaps(busy, bounds).flatMap(gap => {
    const length = Math.min(duration, gap.end - gap.start);
    if (length < MIN_BLOCK) return [];
    const slots = [
      { start: gap.start, end: gap.start + length, isGapStart: true },
    ];
    let hour = (Math.floor(gap.start / 60) + 1) * 60;
    for (; hour + duration <= gap.end; hour += 60) {
      slots.push({ start: hour, end: hour + duration, isGapStart: false });
    }
    return slots;
  });

/**
 * 놓으려는 자리에 가장 가까운 빈자리를 찾는다.
 *
 * 빈칸이 놓을 길이보다 짧아도 15분 이상이면 그 칸에 맞춰 길이를 줄여 놓는다.
 * 조용히 다른 데로 옮기면 겨냥한 곳과 달라 놀란다. 그래서 이 함수는 끄는
 * 동안에도 불려, 손을 떼기 전에 점선이 이미 비켜서 있게 만든다.
 * 같은 거리면 앞쪽을 먼저 본다 — 앞당기는 쪽이 하루를 덜 늘린다.
 *
 * @param want     손가락이 가리키는 시작 분(15분 눈금에 이미 맞춰진 값)
 * @param duration 놓을 길이(분). 빈칸이 짧으면 이보다 줄어든다
 * @param busy     이미 찬 구간들
 * @param bounds   하루의 시작과 끝(분)
 * @param maxShift 이만큼(분)을 넘겨 밀어야 하면 포기한다
 * @returns 놓을 자리(시작·끝)와 비켜섰는지 여부. 자리가 없으면 null.
 */
export const findDropSlot = (
  want: number,
  duration: number,
  busy: BusySlot[],
  bounds: { min: number; max: number },
  maxShift = 120,
): { start: number; end: number; moved: boolean } | null => {
  const base = Math.max(
    bounds.min,
    Math.min(Math.round(want / STEP) * STEP, bounds.max - duration),
  );

  let best: { start: number; end: number; distance: number } | null = null;
  for (const gap of freeGaps(busy, bounds)) {
    const length = Math.min(duration, gap.end - gap.start);
    if (length < MIN_BLOCK) continue;
    const start = Math.max(gap.start, Math.min(base, gap.end - length));
    const distance = Math.abs(start - base);
    if (distance > maxShift) continue;
    if (!best || distance < best.distance) {
      best = { start, end: start + length, distance };
    }
  }

  return best
    ? { start: best.start, end: best.end, moved: best.start !== base }
    : null;
};
