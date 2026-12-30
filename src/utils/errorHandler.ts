import { AxiosError } from 'axios';
import { ApiErrorResponse, BACKEND_ERROR_MESSAGES } from '../types/error';

// 프록시·게이트웨이가 JSON 대신 HTML이나 빈 본문을 내려주는 경우가 있어,
// 그때 axios의 영문 메시지가 그대로 노출되지 않도록 상태 코드로 대응한다.
const STATUS_FALLBACK_CODE: Record<number, string> = {
  400: 'COMMON_001',
  401: 'COMMON_002',
  403: 'COMMON_003',
  404: 'COMMON_004',
};

export const NETWORK_ERROR_MESSAGE =
  '인터넷 연결을 확인하고 다시 시도해 주세요.';

/** 연결이 안 돼 실패한 요청에는 response가 아예 없어서, 서버 요청 오류인지도 함께 본다. */
const isRequestError = (error: unknown): boolean =>
  !!error &&
  typeof error === 'object' &&
  ('response' in error || (error as AxiosError).isAxiosError === true);

export function parseBackendError(error: unknown): ApiErrorResponse {
  if (isRequestError(error)) {
    const axiosError = error as AxiosError<ApiErrorResponse>;
    const responseData = axiosError.response?.data;

    if (responseData && typeof responseData === 'object') {
      const code = responseData.code || 'COMMON_005';
      const message =
        responseData.message ||
        BACKEND_ERROR_MESSAGES[code] ||
        '서버에 문제가 생겼어요.';

      return { code, message };
    }

    const status = axiosError.response?.status;
    if (status !== undefined) {
      const code = STATUS_FALLBACK_CODE[status] || 'COMMON_005';
      return { code, message: BACKEND_ERROR_MESSAGES[code] };
    }

    // 응답 자체가 없으면 서버 오류가 아니라 연결 실패다.
    return { code: 'COMMON_005', message: NETWORK_ERROR_MESSAGE };
  }

  return {
    code: 'COMMON_005',
    message: '서버에 문제가 생겼어요.',
  };
}

export function getBackendErrorMessage(error: unknown): string {
  const parsed = parseBackendError(error);
  return parsed.message;
}

export interface ResourceLoadError {
  title: string;
  description?: string;
  canRetry: boolean;
  /** 지워졌거나 없는 것을 열려고 한 경우 */
  isMissing?: boolean;
}

/** 화면이 못 열렸을 때 보여 줄 제목과 설명. 다시 시도해도 소용없는 이유면 canRetry가 false다. */
export function getResourceLoadError(
  error: unknown,
  resource: string,
): ResourceLoadError {
  const { code } = parseBackendError(error);
  const status = (error as AxiosError | undefined)?.response?.status;
  if (status === 404 || code === 'COMMON_004' || code === 'USER_001') {
    return {
      title: `${withObjectParticle(resource)} 찾을 수 없어요`,
      canRetry: false,
      isMissing: true,
    };
  }
  if (status === 401 || code === 'COMMON_002') {
    return { title: '로그인 후 다시 이용해 주세요', canRetry: false };
  }
  if (status === 403 || code === 'COMMON_003' || code === 'USER_002') {
    return { title: `${resource}에 접근할 수 없어요`, canRetry: false };
  }
  return {
    title: `${withObjectParticle(resource)} 불러오지 못했어요`,
    description: NETWORK_ERROR_MESSAGE,
    canRetry: true,
  };
}

/** 받침이 있으면 '을', 없으면 '를'을 붙인다. */
const withObjectParticle = (word: string) =>
  `${word}${(word.charCodeAt(word.length - 1) - 0xac00) % 28 ? '을' : '를'}`;

export function getDisplayErrorMessage(
  error: unknown,
  fallback: string,
): string {
  if (isRequestError(error)) {
    const { response } = error as AxiosError<ApiErrorResponse>;
    // 연결이 안 된 것을 "인증번호가 올바르지 않아요"처럼 입력 탓으로 알리지 않는다.
    if (!response) return NETWORK_ERROR_MESSAGE;
    if (response.data && typeof response.data === 'object') {
      return parseBackendError(error).message || fallback;
    }
  }
  return fallback;
}
