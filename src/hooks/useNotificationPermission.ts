import { useEffect } from 'react';
import { AppState, Linking, PermissionsAndroid, Platform } from 'react-native';
import { create } from 'zustand';

/** null은 아직 확인하지 못했다는 뜻이다. 이때는 꺼져 있다고 안내하지 않는다. */
const usePermissionStore = create<{ isOn: boolean | null }>(() => ({
  isOn: null,
}));

// 여러 번 거부해 휴대폰이 허용 창을 더는 띄우지 않는 상태.
let isBlocked = false;

/** 테스트에서 앱을 새로 켠 것처럼 되돌린다. */
export const resetNotificationPermission = () => {
  isBlocked = false;
  usePermissionStore.setState({ isOn: null });
};

/** 휴대폰에서 이 앱의 알림이 켜져 있는지 다시 확인한다. 묻지는 않는다. */
const refreshNotificationPermission = async (): Promise<boolean | null> => {
  let isOn: boolean | null = null;
  try {
    if (Platform.OS !== 'android') {
      isOn = true;
    } else {
      const messaging = require('@react-native-firebase/messaging').default;
      isOn = (await messaging().hasPermission()) === 1;
    }
  } catch (error) {
    if (__DEV__) console.log('[FCM] 알림 권한을 확인하지 못했습니다:', error);
  }
  if (isOn) isBlocked = false;
  usePermissionStore.setState({ isOn });
  return isOn;
};

// 사람이 창을 보고 거부했다면 이보다 오래 걸린다. 더 빨리 거부로 돌아오면 창이 뜨지 않은 것이다.
const DIALOG_MIN_MS = 500;

/**
 * 알림을 켠다. 휴대폰의 허용 창을 띄우고, 더는 띄울 수 없으면 휴대폰 설정을 연다.
 *
 * 'settings'면 설정으로 보낸 것이라 결과를 아직 모른다. 앱으로 돌아올 때 다시 확인한다.
 */
export const turnOnNotifications = async (): Promise<
  'on' | 'off' | 'settings'
> => {
  if (Platform.OS === 'android' && Platform.Version >= 33 && !isBlocked) {
    const startedAt = Date.now();
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
    const elapsed = Date.now() - startedAt;
    if (await refreshNotificationPermission()) return 'on';
    if (result === PermissionsAndroid.RESULTS.DENIED) return 'off';
    if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      isBlocked = true;
      // 방금 창에서 거부한 사람을 곧바로 설정으로 끌고 가지 않는다.
      if (elapsed >= DIALOG_MIN_MS) return 'off';
    }
  }
  await Linking.openSettings();
  return 'settings';
};

/** 알림이 켜져 있는지. 설정에서 바꾸고 돌아오면 다시 확인한다. */
export const useNotificationPermission = () => {
  const isOn = usePermissionStore(state => state.isOn);

  useEffect(() => {
    void refreshNotificationPermission();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void refreshNotificationPermission();
    });
    return () => subscription.remove();
  }, []);

  return isOn;
};
