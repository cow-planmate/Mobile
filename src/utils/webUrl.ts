import { WEB_URL } from '@env';

/** 웹 주소와 경로를 이을 때 슬래시가 한 번만 들어가게 한다. 설정값은 슬래시로 끝나기도 한다. */
export const joinWebUrl = (base: string, path: string): string =>
  `${(base ?? '').trim().replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;

/** 웹 앱의 페이지 주소. 예: `buildWebUrl('travel/7')` */
export const buildWebUrl = (path: string): string => joinWebUrl(WEB_URL, path);
