import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import Toast from 'react-native-toast-message';
import { usePendingInvitations } from '../../../hooks/usePendingInvitations';
import {
  turnOnNotifications,
  useNotificationPermission,
} from '../../../hooks/useNotificationPermission';
import type { AppStackParamList } from '../../../navigation/types';
import { useAuthStore } from '../../../store/useAuthStore';
import { useFriendRequests } from '../../social';
import { useRequestDialog } from '../hooks/useRequestDialog';
import { fromFriendRequest, fromInvitation } from '../utils/notificationItem';
import NotificationScreenView, {
  NotificationTab,
} from './NotificationScreen.view';

type Props = NativeStackScreenProps<AppStackParamList, 'Notification'>;

/** 답할 일정 요청과 친구 요청을 모아 보여 주고, 한 건씩 수락하거나 거절한다. */
export default function NotificationScreen({ navigation }: Props) {
  const isLoggedIn = useAuthStore(state => !!state.user);
  const invitations = usePendingInvitations(isLoggedIn);
  const friendRequests = useFriendRequests(isLoggedIn);

  const [tab, setTab] = useState<NotificationTab>('all');
  const dialog = useRequestDialog(planId =>
    navigation.navigate('ItineraryEditor', { planId }),
  );

  const isPermissionOn = useNotificationPermission();
  const wasPermissionOnRef = useRef(isPermissionOn);
  useEffect(() => {
    // 허용 창에서 켰든 휴대폰 설정에서 켜고 돌아왔든 똑같이 알린다.
    if (wasPermissionOnRef.current === false && isPermissionOn) {
      Toast.show({ type: 'success', text1: '알림을 켰어요' });
    }
    wasPermissionOnRef.current = isPermissionOn;
  }, [isPermissionOn]);

  const handleTurnOnNotifications = () => {
    turnOnNotifications().catch(() =>
      Toast.show({
        type: 'error',
        text1: '알림을 켜지 못했어요',
        text2: '휴대폰 설정에서 알림을 켜 주세요',
      }),
    );
  };

  // 종을 누른 순간의 목록을 보여 준다. 받아 둔 것이 있으면 그것부터 보인다.
  const refetchRef = useRef(() => {});
  refetchRef.current = () => {
    // 이미 받는 중이면 그 요청을 그대로 쓴다.
    void invitations.refetch({ cancelRefetch: false });
    void friendRequests.refetch({ cancelRefetch: false });
  };
  useEffect(() => {
    if (isLoggedIn) refetchRef.current();
  }, [isLoggedIn]);

  const planItems = useMemo(
    () => invitations.data?.map(fromInvitation),
    [invitations.data],
  );
  const friendItems = useMemo(
    () => friendRequests.data?.items.map(fromFriendRequest),
    [friendRequests.data],
  );

  return (
    <NotificationScreenView
      tab={tab}
      onSelectTab={setTab}
      isNotificationOff={isPermissionOn === false}
      onTurnOnNotifications={handleTurnOnNotifications}
      planItems={planItems}
      friendItems={friendItems}
      planFailed={invitations.isError && !invitations.data}
      friendFailed={friendRequests.isError && !friendRequests.data}
      onRetry={() => refetchRef.current()}
      onBack={() => navigation.goBack()}
      onPressItem={dialog.open}
      dialogItem={dialog.item}
      isDialogVisible={dialog.isVisible}
      onCloseDialog={dialog.close}
      processing={dialog.processing}
      onRespond={dialog.respond}
    />
  );
}
