import React, { useEffect, useRef } from 'react';
import Toast from 'react-native-toast-message';
import { usePendingInvitations } from '../../../hooks/usePendingInvitations';
import { useRequestDialog } from '../hooks/useRequestDialog';
import { fromInvitation, NotificationItem } from '../utils/notificationItem';
import RequestDialog from './RequestDialog';

/**
 * 일정을 편집하는 동안 그 일정의 편집 권한 요청이 새로 오면 알린다.
 * 보기를 누르면 편집 화면을 떠나지 않고 그 자리에서 답한다.
 */
export default function EditRequestPrompt({ planId }: { planId: string }) {
  const { data } = usePendingInvitations();
  const dialog = useRequestDialog();
  const openRef = useRef(dialog.open);
  openRef.current = dialog.open;

  // 화면을 열기 전에 와 있던 요청은 알림 화면에 있으므로 다시 알리지 않는다.
  const seenRef = useRef<Set<number> | null>(null);
  const isToastShownRef = useRef(false);

  useEffect(() => {
    if (!data) return;
    const seen = seenRef.current;
    seenRef.current = new Set(data.map(request => request.requestId));
    if (!seen) return;

    const arrived = data.find(
      request =>
        request.type === 'REQUEST' &&
        String(request.planId).toLowerCase() === planId.toLowerCase() &&
        !seen.has(request.requestId),
    );
    if (!arrived) return;

    const item: NotificationItem = fromInvitation(arrived);
    isToastShownRef.current = true;
    Toast.show({
      type: 'info',
      text1: '편집 권한 요청이 왔어요',
      props: { actionLabel: '보기' },
      position: 'top',
      visibilityTime: 5000,
      onHide: () => {
        isToastShownRef.current = false;
      },
      onPress: () => {
        Toast.hide();
        openRef.current(item);
      },
    });
  }, [data, planId]);

  // 편집 화면을 떠나면 보기를 눌러도 열 창이 없다.
  useEffect(
    () => () => {
      if (isToastShownRef.current) Toast.hide();
    },
    [],
  );

  const { item, processing } = dialog;
  return (
    <RequestDialog
      visible={dialog.isVisible}
      item={item}
      processing={
        processing && processing.key === item?.key
          ? processing.accept
            ? 'accept'
            : 'reject'
          : undefined
      }
      disabled={!!processing}
      onClose={dialog.close}
      onRespond={dialog.respond}
    />
  );
}
