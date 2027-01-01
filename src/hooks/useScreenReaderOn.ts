import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** 휴대폰의 화면 읽기(TalkBack 등)가 켜져 있는지. */
export const useScreenReaderOn = (): boolean => {
  const [isOn, setIsOn] = useState(false);

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isScreenReaderEnabled()
      .catch(() => false)
      .then(enabled => {
        if (!cancelled) setIsOn(enabled);
      });
    const sub = AccessibilityInfo.addEventListener(
      'screenReaderChanged',
      setIsOn,
    );
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, []);

  return isOn;
};
