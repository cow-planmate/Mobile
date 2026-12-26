import Toast from 'react-native-toast-message';

/** 놓는 순간의 안내와 시간 수정 알림이 거의 같이 오므로 이만큼은 한 번의 동작으로 본다. */
const SAME_DROP_MS = 1000;

let shownAt = 0;

/** 하루 시간 밖으로 끌었을 때 알린다. */
export const showTimeOverflowToast = () => {
  shownAt = Date.now();
  Toast.show({
    type: 'info',
    text1: '하루 시간 안에서만 옮길 수 있어요',
    position: 'top',
    visibilityTime: 2500,
  });
};

/** 방금 알렸는지. 곧이어 뜨는 '시간을 수정했어요'가 이 안내를 덮지 않게 한다. */
export const isTimeOverflowJustShown = () =>
  Date.now() - shownAt < SAME_DROP_MS;
