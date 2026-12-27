import React from 'react';
import {
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import BellOff from 'lucide-react-native/dist/esm/icons/bell-off';
import CalendarPlus from 'lucide-react-native/dist/esm/icons/calendar-plus';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import PenLine from 'lucide-react-native/dist/esm/icons/pen-line';
import UserPlus from 'lucide-react-native/dist/esm/icons/user-plus';
import BackTopBar from '../../../components/common/BackTopBar';
import {
  Bone,
  EmptyState,
  Skeleton,
  UnderlineTabs,
} from '../../../components/ui';
import { useScreenInsets } from '../../../hooks/useScreenInsets';
import { NETWORK_ERROR_MESSAGE } from '../../../utils/errorHandler';
import { keepWords } from '../../../utils/keepWords';
import { normalize } from '../../../utils/normalize';
import RequestDialog from '../components/RequestDialog';
import { NOTIFICATION_LABELS, NotificationItem } from '../utils/notificationItem';
import { styles } from './NotificationScreen.styles';

export type NotificationTab = 'all' | 'plan' | 'friend';

export interface NotificationScreenViewProps {
  tab: NotificationTab;
  onSelectTab: (tab: NotificationTab) => void;
  /** 휴대폰에서 이 앱의 알림이 꺼져 있을 때. */
  isNotificationOff: boolean;
  onTurnOnNotifications: () => void;
  /** 아직 못 받은 목록의 수는 undefined다. */
  planItems?: NotificationItem[];
  friendItems?: NotificationItem[];
  planFailed: boolean;
  friendFailed: boolean;
  onRetry: () => void;
  onBack: () => void;
  onPressItem: (item: NotificationItem) => void;
  dialogItem: NotificationItem | null;
  isDialogVisible: boolean;
  onCloseDialog: () => void;
  processing: { key: string; accept: boolean } | null;
  onRespond: (accept: boolean) => void;
}

const ICONS = {
  invite: CalendarPlus,
  editRequest: PenLine,
  friend: UserPlus,
};

const EMPTY: Record<NotificationTab, { title: string; description: string }> = {
  all: {
    title: '새로운 알림이 없어요',
    description: '일정 초대나 친구 요청이 오면 여기에 보여요.',
  },
  plan: {
    title: '받은 일정 요청이 없어요',
    description: '일정 초대나 편집 권한 요청이 오면 여기에 보여요.',
  },
  friend: {
    title: '받은 친구 요청이 없어요',
    description: '친구 요청이 오면 여기에 보여요.',
  },
};

const NotificationSkeleton = () => (
  <Skeleton label="알림을 불러오는 중" delayMs={0}>
    {[
      [80, 250],
      [110, 230],
      [80, 200],
      [80, 240],
      [110, 220],
      [80, 190],
    ].map(([label, text]) => (
      <View key={text} style={styles.row}>
        <Bone width={40} height={40} radius={20} />
        <View style={styles.bones}>
          <Bone width={label} height={14} />
          <Bone width={text} height={14} />
        </View>
      </View>
    ))}
  </Skeleton>
);

/** 0이거나 아직 모르는 수는 탭에 쓰지 않는다. */
const tabCount = (count: number) => count || undefined;

export default function NotificationScreenView({
  tab,
  onSelectTab,
  isNotificationOff,
  onTurnOnNotifications,
  planItems,
  friendItems,
  planFailed,
  friendFailed,
  onRetry,
  onBack,
  onPressItem,
  dialogItem,
  isDialogVisible,
  onCloseDialog,
  processing,
  onRespond,
}: NotificationScreenViewProps) {
  const { paddingBottom } = useScreenInsets();
  const showPlans = tab !== 'friend';
  const showFriends = tab !== 'plan';
  const planCount = planItems?.length ?? 0;
  const friendCount = friendItems?.length ?? 0;

  const items = [
    ...((showPlans && planItems) || []),
    ...((showFriends && friendItems) || []),
  ];
  const isLoading =
    (showPlans && !planItems && !planFailed) ||
    (showFriends && !friendItems && !friendFailed);
  const hasFailure =
    (showPlans && planFailed) || (showFriends && friendFailed);

  const renderFailure = (title: string, style: object) => (
    <EmptyState
      plain
      title={title}
      description={NETWORK_ERROR_MESSAGE}
      actionLabel="다시 시도"
      onAction={onRetry}
      style={style}
    />
  );

  const renderItem = (item: NotificationItem) => {
    const Icon = ICONS[item.kind];
    return (
      <TouchableOpacity
        key={item.key}
        style={styles.row}
        onPress={() => onPressItem(item)}
        activeOpacity={0.6}
        accessibilityRole="button"
        accessibilityHint="거절하거나 수락할 수 있는 창을 열어요"
      >
        <View style={styles.icon}>
          <Icon size={normalize(20)} color="#4B5563" strokeWidth={2} />
        </View>
        <View style={styles.texts}>
          <Text style={styles.label}>{NOTIFICATION_LABELS[item.kind]}</Text>
          <Text style={styles.description}>
            {item.kind === 'friend' ? (
              keepWords(`${item.nickname}님이 친구 요청을 보냈어요.`)
            ) : (
              <>
                {keepWords(`${item.nickname}님이 `)}
                <Text style={styles.planName}>
                  {keepWords(item.planName ?? '')}
                </Text>
                {keepWords(
                  item.kind === 'invite'
                    ? ' 일정에 초대했어요.'
                    : ' 일정을 함께 편집하고 싶어 해요.',
                )}
              </>
            )}
          </Text>
        </View>
        <View style={styles.chevron}>
          <ChevronRight size={normalize(18)} color="#6B7280" strokeWidth={2} />
        </View>
      </TouchableOpacity>
    );
  };

  const renderContent = () => {
    if (isLoading) return <NotificationSkeleton />;
    if (items.length > 0) {
      return (
        <>
          {items.map(renderItem)}
          {hasFailure &&
            renderFailure(
              planFailed
                ? '일정 요청을 불러오지 못했어요'
                : '친구 요청을 불러오지 못했어요',
              styles.partialFailure,
            )}
        </>
      );
    }
    if (hasFailure)
      return renderFailure('알림을 불러오지 못했어요', styles.fill);
    return <EmptyState plain {...EMPTY[tab]} style={styles.fill} />;
  };

  return (
    <View style={[styles.container, { paddingBottom }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <BackTopBar title="알림" onBack={onBack} safeTop showDivider={false} />
      <UnderlineTabs
        items={[
          {
            key: 'all',
            label: '전체',
            count: tabCount(planCount + friendCount),
          },
          { key: 'plan', label: '일정', count: tabCount(planCount) },
          { key: 'friend', label: '친구', count: tabCount(friendCount) },
        ]}
        variant="mono"
        scrollable={false}
        selectedKey={tab}
        onSelect={key => onSelectTab(key as NotificationTab)}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {isNotificationOff && (
          <View style={styles.offNotice}>
            <BellOff size={normalize(20)} color="#4B5563" strokeWidth={2} />
            <View style={styles.texts}>
              <Text style={styles.label}>알림이 꺼져 있어요</Text>
              <Text style={styles.offDescription}>
                켜면 일정 초대를 바로 알 수 있어요
              </Text>
            </View>
            <TouchableOpacity
              style={styles.turnOn}
              onPress={onTurnOnNotifications}
              activeOpacity={0.6}
              accessibilityRole="button"
            >
              <Text style={styles.turnOnText}>알림 켜기</Text>
            </TouchableOpacity>
          </View>
        )}
        {renderContent()}
      </ScrollView>
      <RequestDialog
        visible={isDialogVisible}
        item={dialogItem}
        processing={
          processing && processing.key === dialogItem?.key
            ? processing.accept
              ? 'accept'
              : 'reject'
            : undefined
        }
        disabled={!!processing}
        onClose={onCloseDialog}
        onRespond={onRespond}
      />
    </View>
  );
}
