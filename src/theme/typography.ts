import type { TextStyle } from 'react-native';
import { normalize } from '../utils/normalize';
import { tokens } from './tokens';

/** 시트·팝업 제목. 본문(14)보다 한 단계 위인 ml(18)로 제목이 먼저 읽히게 한다. */
export const sheetTitle: TextStyle = {
  fontSize: normalize(tokens.fontSize.ml),
  fontFamily: tokens.fontFamily.bold,
  color: tokens.colors.text,
  letterSpacing: -0.4,
};
