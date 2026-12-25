import Toast, { type ToastShowParams } from 'react-native-toast-message';

/** 창이 사라지는 시간(160ms)보다 조금 길게 잡는다. */
const AFTER_CLOSE_MS = 200;

/**
 * 창을 닫으면서 띄우는 토스트. 바로 띄우면 닫히는 창 안에 떠서 창과 함께 사라지므로
 * 창이 닫힌 뒤에 띄운다.
 */
export const showToastAfterClose = (params: ToastShowParams) => {
  setTimeout(() => Toast.show(params), AFTER_CLOSE_MS);
};
