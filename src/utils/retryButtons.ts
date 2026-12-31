/** 다시 해 볼 수 있는 실패 창의 버튼. 왼쪽은 닫기, 오른쪽은 같은 일을 다시 한다. */
export const retryButtons = (onRetry: () => void) => [
  { text: '닫기', style: 'cancel' as const },
  { text: '다시 시도', onPress: onRetry },
];
