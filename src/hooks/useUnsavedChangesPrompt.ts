import { useCallback, useEffect, useRef } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useAlert } from '../contexts/AlertContext';

interface UnsavedChangesPromptOptions {
  hasUnsavedChanges: boolean;
  title?: string;
  message?: string;
  /**
   * 등록했거나 나가기로 해서 화면을 정말 떠날 때 부른다. 앱이 꺼져서 화면이
   * 사라질 때는 부르지 않는다.
   */
  onLeave?: () => void;
}

/**
 * 작성 중인 내용이 있을 때 화면 이탈을 확인받는다.
 *
 * beforeRemove 하나로 헤더 뒤로가기·하드웨어 백 버튼·제스처를 모두 잡는다.
 * 저장에 성공해 화면을 넘길 때는 allowLeave()로 확인을 건너뛴다.
 */
export function useUnsavedChangesPrompt({
  hasUnsavedChanges,
  title = '글쓰기를 그만둘까요?',
  message = '작성 중인 내용은 사라져요.',
  onLeave,
}: UnsavedChangesPromptOptions) {
  const navigation = useNavigation<any>();
  const { showAlert } = useAlert();
  const bypassRef = useRef(false);
  const onLeaveRef = useRef(onLeave);
  onLeaveRef.current = onLeave;

  const allowLeave = useCallback(() => {
    bypassRef.current = true;
  }, []);

  useEffect(
    () =>
      navigation.addListener('beforeRemove', (e: any) => {
        if (bypassRef.current || !hasUnsavedChanges) {
          onLeaveRef.current?.();
          return;
        }

        e.preventDefault();
        showAlert({
          title,
          message,
          buttons: [
            { text: '계속 쓰기', style: 'cancel' },
            {
              text: '나가기',
              style: 'destructive',
              onPress: () => {
                bypassRef.current = true;
                onLeaveRef.current?.();
                navigation.dispatch(e.data.action);
              },
            },
          ],
        });
      }),
    [navigation, showAlert, hasUnsavedChanges, title, message],
  );

  return { allowLeave };
}
