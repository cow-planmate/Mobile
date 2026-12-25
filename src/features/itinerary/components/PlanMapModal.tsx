import React, { useRef } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import ChevronLeft from 'lucide-react-native/dist/esm/icons/chevron-left';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import XIcon from 'lucide-react-native/dist/esm/icons/x';
import Toast from 'react-native-toast-message';
import { toastConfig } from '../../../components/common/toastConfig';
import RouteMapSection, { RouteMapSectionHandle } from './RouteMapSection';
import { MapPlace } from './KakaoMapView';
import { normalize } from '../../../utils/normalize';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

export interface PlanMapModalProps {
  visible: boolean;
  onClose: () => void;
  places: MapPlace[];
  /** 예: '1일차' */
  dayLabel?: string;
  /** 예: '1.6(수)' */
  dateLabel?: string;
  /** 없으면(첫날·마지막 날) 그쪽 화살표를 끈다 */
  onPrevDay?: () => void;
  onNextDay?: () => void;
  onApplyOptimizedOrder?: (orderedPlaceIds: string[]) => void;
  onAddPlace?: () => void;
}

export default function PlanMapModal({
  visible,
  onClose,
  places,
  dayLabel,
  dateLabel,
  onPrevDay,
  onNextDay,
  onApplyOptimizedOrder,
  onAddPlace,
}: PlanMapModalProps) {
  const insets = useSafeAreaInsets();
  const sectionRef = useRef<RouteMapSectionHandle>(null);
  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => {
        if (!sectionRef.current?.dismissProposal()) onClose();
      }}
    >
      <GestureHandlerRootView style={styles.container}>
        <RouteMapSection
          ref={sectionRef}
          places={places}
          onApplyOptimizedOrder={onApplyOptimizedOrder}
          onAddPlace={onAddPlace}
        />

        <View style={[styles.topBar, { top: insets.top + normalize(12) }]}>
          <TouchableOpacity
            onPress={onPrevDay}
            disabled={!onPrevDay}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel="이전 날"
            accessibilityState={{ disabled: !onPrevDay }}
          >
            <ChevronLeft
              color={onPrevDay ? '#4B5563' : '#D1D5DB'}
              size={normalize(20)}
            />
          </TouchableOpacity>
          <View style={styles.heading}>
            <Text style={styles.title} numberOfLines={1}>
              {dayLabel ? `${dayLabel} 여행 동선` : '여행 동선'}
            </Text>
            <Text style={styles.subtitle} numberOfLines={1}>
              {dateLabel ? `${dateLabel} · ` : ''}
              {places.length}곳
            </Text>
          </View>
          <TouchableOpacity
            onPress={onNextDay}
            disabled={!onNextDay}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel="다음 날"
            accessibilityState={{ disabled: !onNextDay }}
          >
            <ChevronRight
              color={onNextDay ? '#4B5563' : '#D1D5DB'}
              size={normalize(20)}
            />
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity
            onPress={onClose}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel="여행 동선 닫기"
          >
            <XIcon color={'#4B5563'} size={normalize(22)} />
          </TouchableOpacity>
        </View>

        {/* 앱 맨 위의 알림은 이 창에 가려서 안 보이므로 창 안에 따로 둔다 */}
        <Toast config={toastConfig} topOffset={insets.top + normalize(88)} />
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topBar: {
    position: 'absolute',
    left: normalize(12),
    right: normalize(12),
    height: normalize(64),
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: normalize(6),
    borderRadius: normalize(16),
    backgroundColor: '#FFFFFF',
    shadowColor: '#1A1A1A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  heading: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
  },
  title: {
    fontSize: normalize(17),
    lineHeight: normalize(24),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
    fontVariant: ['tabular-nums'],
  },
  iconButton: {
    width: normalize(44),
    height: normalize(44),
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    width: 1,
    height: normalize(24),
    marginHorizontal: normalize(2),
    backgroundColor: '#E5E7EB',
  },
});
