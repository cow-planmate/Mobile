import { tokens } from '../../theme/tokens';
export const COLORS = {
  bg: tokens.colors.white,
  surface: tokens.colors.surface,
  surfaceRaised: tokens.colors.white,
  border: tokens.colors.border,
  borderStrong: '#D1D5DB',
  text: tokens.colors.text,
  textSecondary: tokens.colors.textSecondary,
  textDisabled: tokens.colors.textTertiary,
  primary: tokens.colors.primary,
  primaryPressed: tokens.colors.primaryPressed,
  onPrimary: tokens.colors.white,
  error: tokens.tones.danger.fg,
  errorBorder: '#FECDCA',
  errorSurface: '#FEF3F2',
  success: '#067647',
  successBorder: '#A6F4C5',
  successSurface: '#ECFDF3',
  scrim: 'rgba(16,20,27,0.45)',
} as const;

export const RADIUS = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
  full: 9999,
} as const;

export const FONTS = {
  regular: 'Pretendard-Regular',
  medium: 'Pretendard-Medium',
  semibold: 'Pretendard-SemiBold',
  bold: 'Pretendard-Bold',
} as const;

export const TYPO = {
  display: {
    fontSize: 28,
    lineHeight: 36,
    letterSpacing: -0.56,
    fontFamily: FONTS.bold,
  },
  title: {
    fontSize: 22,
    lineHeight: 30,
    letterSpacing: -0.4,
    fontFamily: FONTS.bold,
  },
  headline: {
    fontSize: 18,
    lineHeight: 26,
    letterSpacing: -0.22,
    fontFamily: FONTS.semibold,
  },
  bodyLg: {
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0,
    fontFamily: FONTS.regular,
  },
  body: {
    fontSize: 14,
    lineHeight: 22,
    letterSpacing: 0,
    fontFamily: FONTS.regular,
  },
  label: {
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0,
    fontFamily: FONTS.medium,
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.24,
    fontFamily: FONTS.medium,
  },
  button: {
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0,
    fontFamily: FONTS.semibold,
  },
} as const;

// 로그인·비밀번호 찾기·비밀번호 변경 화면(시안 A안)이 쓰는 값. 시안의 값을 그대로 옮겼다.
export const AUTH_A = {
  primary: '#1344FF',
  text: '#1A1A1A',
  textStrong: '#4B5563',
  // 연회색(#F1F3F5)·회색 버튼(#E5E7EB) 위에서도 4.5:1을 넘기는 값.
  textMuted: '#5B6472',
  fill: '#F1F3F5',
  panel: '#F8F9FA',
  line: '#E5E7EB',
  error: '#DC2626',
  eye: '#666666',
  tint: '#EFF6FF',
  white: '#FFFFFF',
  // 홈·여행기처럼 회색 바탕 위에 흰 카드를 올리는 화면 구성에 쓴다.
  ground: '#F1F3F5',
  cardRadius: 20,
  cardPadding: 16,
  cardGap: 12,
} as const;
