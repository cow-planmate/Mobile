import React, { useCallback, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import CalendarPlus from 'lucide-react-native/dist/esm/icons/calendar-plus';
import Check from 'lucide-react-native/dist/esm/icons/check';
import PenLine from 'lucide-react-native/dist/esm/icons/pen-line';
import PopupModal from '../../../components/modals/PopupModal';
import { FCM_PERMISSION_NOTICE_KEY } from '../../../constants/storageKeys';
import {
  turnOnNotifications,
  useNotificationPermission,
} from '../../../hooks/useNotificationPermission';
import { normalize } from '../../../utils/normalize';
import { showToastAfterClose } from '../../../utils/toast';
import { countDraftPlaces, loadGuestDraft } from '../../itinerary';

const TITLE = '일정 소식을 알림으로 받을까요?';

// 서버가 휴대폰으로 보내 주는 소식만 적는다.
const NEWS = [
  {
    Icon: CalendarPlus,
    label: '일정 초대',
    description: '친구가 여행 일정에 초대했을 때',
  },
  {
    Icon: PenLine,
    label: '편집 권한 요청',
    description: '내 일정을 같이 편집하려 할 때',
  },
  {
    Icon: Check,
    label: '요청 결과',
    description: '내가 보낸 요청에 답이 왔을 때',
  },
];

/**
 * 휴대폰의 알림 허용 창을 띄우기 전에 어떤 소식을 받는지 알려 주는 창.
 * 기기마다 한 번만 뜬다. 그 뒤에는 알림 화면의 '알림 켜기'로 켠다.
 */
export default function NotificationGuide({ enabled }: { enabled: boolean }) {
  const isOn = useNotificationPermission();
  const [visible, setVisible] = useState(false);
  const shouldAsk = enabled && isOn === false;

  // 다른 화면을 보는 중에 그 위로 뜨지 않도록 이 화면이 보일 때만 확인한다.
  useFocusEffect(
    useCallback(() => {
      if (!shouldAsk) return;
      let cancelled = false;
      const open = async () => {
        if (await AsyncStorage.getItem(FCM_PERMISSION_NOTICE_KEY)) return;
        // 작성하던 일정을 이어 할지 묻는 창과 겹치지 않게 다음으로 미룬다.
        const draft = await loadGuestDraft();
        if (cancelled || (draft && countDraftPlaces(draft) > 0)) return;
        await AsyncStorage.setItem(FCM_PERMISSION_NOTICE_KEY, '1');
        if (!cancelled) setVisible(true);
      };
      open().catch(() => {});
      return () => {
        cancelled = true;
      };
    }, [shouldAsk]),
  );

  const close = () => setVisible(false);

  const handleAccept = async () => {
    close();
    try {
      if ((await turnOnNotifications()) !== 'off') return;
    } catch {
      // 허용 창도 설정도 열지 못했다. 아래 안내로 다시 켤 곳을 알린다.
    }
    showToastAfterClose({
      type: 'info',
      text1: '알림이 꺼져 있어요',
      text2: '알림 화면에서 다시 켤 수 있어요',
      position: 'top',
      visibilityTime: 4000,
    });
  };

  return (
    <PopupModal
      visible={visible}
      accessibilityLabel={TITLE}
      hideClose
      leading={
        <Text style={styles.title} accessibilityRole="header">
          {TITLE}
        </Text>
      }
      onClose={close}
      footerDivider
      footer={
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.button}
            onPress={close}
            activeOpacity={0.75}
            accessibilityRole="button"
          >
            <Text style={styles.buttonText}>나중에</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, styles.accept]}
            onPress={handleAccept}
            activeOpacity={0.75}
            accessibilityRole="button"
          >
            <Text style={[styles.buttonText, styles.acceptText]}>
              알림 받기
            </Text>
          </TouchableOpacity>
        </View>
      }
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        alwaysBounceVertical={false}
      >
        <Text style={styles.message}>앱을 닫아 두어도 바로 알 수 있어요.</Text>
        {NEWS.map(({ Icon, label, description }) => (
          <View key={label} style={styles.row}>
            <View style={styles.icon}>
              <Icon size={normalize(20)} color="#4B5563" strokeWidth={2} />
            </View>
            <View style={styles.texts}>
              <Text style={styles.label}>{label}</Text>
              <Text style={styles.description}>{description}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </PopupModal>
  );
}

const styles = StyleSheet.create({
  title: {
    flex: 1,
    paddingTop: normalize(10),
    paddingRight: normalize(12),
    fontSize: normalize(18),
    lineHeight: normalize(26),
    fontFamily: 'Pretendard-Bold',
    letterSpacing: -0.4,
    color: '#1A1A1A',
  },
  scroll: { flexGrow: 0 },
  content: {
    paddingHorizontal: normalize(20),
    paddingBottom: normalize(14),
  },
  message: {
    marginBottom: normalize(14),
    fontSize: normalize(15),
    lineHeight: normalize(23),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: normalize(12),
    paddingVertical: normalize(10),
  },
  icon: {
    width: normalize(40),
    height: normalize(40),
    borderRadius: normalize(20),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F3F5',
  },
  texts: { flex: 1, minWidth: 0 },
  label: {
    fontSize: normalize(15),
    lineHeight: normalize(22),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  description: {
    fontSize: normalize(14),
    lineHeight: normalize(20),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
  },
  actions: { flexDirection: 'row', gap: normalize(8) },
  // 확인창과 같은 크기와 모서리.
  button: {
    flex: 1,
    height: normalize(56),
    borderRadius: normalize(16),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F3F5',
  },
  accept: { backgroundColor: '#1344FF' },
  buttonText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  acceptText: { color: '#FFFFFF' },
});
