import { PixelRatio, useWindowDimensions } from 'react-native';

/** 휴대폰 글자 크기 설정을 이만큼까지만 따른다. */
export const MAX_TEXT_SCALE = 1.3;
/** 시간표 눈금처럼 칸 크기가 정해진 곳은 더 적게 키운다. Text의 maxFontSizeMultiplier에 준다. */
export const FIXED_SLOT_TEXT_SCALE = 1.15;

const clamp = (scale: number) => Math.min(MAX_TEXT_SCALE, Math.max(1, scale));

/** 지금 글자에 곱해지는 배율(1~1.3). 1보다 크면 글자를 키운 상태다. */
export const useTextScale = () => clamp(useWindowDimensions().fontScale || 1);

/** 모든 글자에 기본으로 주는 속성. 기본보다 작게 한 설정은 따르지 않는다. */
export const getTextScaleProps = () =>
  PixelRatio.getFontScale() > 1
    ? { allowFontScaling: true, maxFontSizeMultiplier: MAX_TEXT_SCALE }
    : { allowFontScaling: false };
