import { createNavigationContainerRef } from '@react-navigation/native';
import type { AppStackParamList } from './types';

/** 화면 바깥(로그인 시트, 로그인 상태 변화)에서 이동할 때 쓴다. */
export const navigationRef = createNavigationContainerRef<AppStackParamList>();
