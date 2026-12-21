/**
 * 두 번째 붙는 자리의 높이(dp). 갈래 줄과 장소 행 셋이 잘리지 않고 들어가는 만큼이다.
 * 비율로 두면 화면 크기에 따라 보이는 장소 수가 달라져 목록이라는 것이 안 드러난다.
 */
export const SHEET_PEEK_HEIGHT = 260;

/**
 * 시트 최대 높이에서 붙는 자리를 뽑는다 - 1단계 접힘(손잡이·되돌리기·다시 하기·
 * 도움말만) / 2단계 장소 셋이 보이는 높이 / 3단계 날씨 띠 바로 밑까지.
 * 작은 화면에서도 2단계가 3단계보다 낮도록 최대 높이의 절반을 넘지 않게 한다.
 */
export const getSheetSnaps = (max: number) => {
  const top = Math.round(max);
  return [0, Math.min(SHEET_PEEK_HEIGHT, Math.round(top / 2)), top];
};

/**
 * 시트가 자리에 붙을 때의 스프링. 반동 없이 부드럽게 내려앉는다.
 * 감쇠를 거의 임계(2·√stiffness ≈ 33)로 맞추고, 넘치는 것은 막아
 * 최대 높이를 넘거나 0 밑으로 가지 않게 한다.
 */
export const SHEET_SPRING = {
  mass: 1,
  damping: 30,
  stiffness: 280,
  overshootClamping: true,
};

/** 손을 뗄 때 속도를 이어받되, 너무 빠른 플릭에 튀지 않도록 상한을 둔다. */
export const SHEET_MAX_RELEASE_VELOCITY = 3000;

export const clampReleaseVelocity = (velocity: number) =>
  Math.max(
    -SHEET_MAX_RELEASE_VELOCITY,
    Math.min(SHEET_MAX_RELEASE_VELOCITY, velocity),
  );

export const nearestSnap = (value: number, points: number[]) =>
  points.reduce((a, b) => (Math.abs(b - value) < Math.abs(a - value) ? b : a));
