import { NativeModules } from 'react-native';
import { MAX_TEXT_SCALE } from './textScale';

/** 설정의 글자 크기. MainApplication.kt의 TEXT_SIZE_* 와 같은 값이다. */
export type TextSize = 'system' | 'normal' | 'large';

export const TEXT_SIZE_LABELS: Record<TextSize, string> = {
  system: '휴대폰 설정',
  normal: '보통',
  large: '크게',
};

/** 지금 고른 글자 크기. 바꿀 수 없는 기기에서는 null이다. */
export const getTextSize = (): TextSize | null =>
  NativeModules.TextSize?.current ?? null;

/** 이 크기를 고르면 글자에 곱해질 배율. 바꾸기 전에 미리 보여 줄 때 쓴다. */
export const scaleOfTextSize = (size: TextSize): number => {
  if (size === 'system') return NativeModules.TextSize?.phoneScale ?? 1;
  return size === 'large' ? MAX_TEXT_SCALE : 1;
};

/** 고른 크기를 저장한다. 앱이 처음 화면부터 다시 열린다. */
export const applyTextSize = (size: TextSize) =>
  NativeModules.TextSize?.setTextSize(size);
