import { Platform, StatusBar } from 'react-native';
import { normalize } from '../../../../utils/normalize';

/** 놓일 자리를 블록보다 사방으로 얼마나 넓게 그릴지(px). */
export const PREVIEW_OUTSET = 6;

export const PREVIEW_SPRING_CONFIG = {
  damping: 22,
  stiffness: 220,
  mass: 0.6,
};

/** 손끝이 시간표 위아래 이 안쪽에 들어오면 그쪽으로 굴린다(px). */
export const AUTO_SCROLL_EDGE = 90;
/** 한 번에 굴리는 최대 거리(px). 가장자리에 붙을수록 이 값에 가까워진다. */
export const AUTO_SCROLL_MAX_STEP = 12;
/**
 * 구간에 들어오면 적어도 이만큼은 움직인다.
 *
 * 거리에만 비례시키면 경계 바로 안쪽에서 한 번에 1px씩 움직여, 굴러가는
 * 중인지 멈춘 것인지 알 수 없다.
 */
export const AUTO_SCROLL_MIN_STEP = 4;
export const AUTO_SCROLL_TICK_MS = 16;

/**
 * 시간표 맨 위에 고정되는 날씨 띠의 높이(px).
 * 시간표는 이만큼 아래에서 시작하고, 끌어놓기 눈금 계산도 같은 값을 쓴다.
 */
export const WEATHER_BAND_HEIGHT = 42;

/** 날씨 띠 바로 아래에 끼는 '놓을 자리' 안내 띠의 높이(px). */
export const PLACEMENT_BAND_HEIGHT = 44;

/**
 * 손끝(제스처의 absoluteY)은 화면 맨 위가 0인데, 시간표를 재는 measureInWindow는
 * 안드로이드에서 상태바 높이를 뺀 값을 준다. 둘을 그대로 견주면 상태바만큼
 * 놓일 자리가 아래로 밀리므로, 손끝 자리를 잰 자리와 같은 기준으로 옮겨 쓴다.
 */
export const toWindowY = (screenY: number) =>
  screenY - (Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0);

/** 시트 갈래 줄과 그 아래 입력 줄의 옆 여백. 두 줄의 양 끝이 맞아야 한다. */
export const SHEET_ROW_PADDING = normalize(14);
/** 갈래 줄의 '검색'과 입력 줄 오른쪽 단추(검색·추가)의 너비. 위아래로 놓여 같은 폭을 쓴다. */
export const SHEET_ACTION_WIDTH = normalize(60);
