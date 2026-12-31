import React, { useRef } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Touch from '../../../components/ui/Touch';
import { useQuery } from '@tanstack/react-query';
import { FAIL_WHEN_OFFLINE } from '../../../api/queryOptions';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Toast from 'react-native-toast-message';
import Check from 'lucide-react-native/dist/esm/icons/check';
import Lock from 'lucide-react-native/dist/esm/icons/lock';
import { fetchPublicProfile } from '../../../api/user';
import { Spinner } from '../../../components/common/LoadingSpinner';
import PopupModal from '../../../components/common/PopupModal';
import {
  Bone,
  EdgeScrollView,
  EmptyState,
  Skeleton,
} from '../../../components/ui';
import { useAlert } from '../../../contexts/AlertContext';
import type { AppStackParamList } from '../../../navigation/types';
import { useAuthStore } from '../../../store/useAuthStore';
import {
  getBackendErrorMessage,
  getResourceLoadError,
  parseBackendError,
} from '../../../utils/errorHandler';
import { normalize } from '../../../utils/normalize';
import {
  useFriendRelation,
  useRespondFriendRequest,
  useSendFriendRequest,
} from '../../social';
import UserAvatar from './UserAvatar';
import { retryButtons } from '../../../utils/retryButtons';

interface PublicProfileModalProps {
  visible: boolean;
  onClose: () => void;

  userId: string | null;

  fallbackName?: string;
  /** 비공개 프로필에 보여 줄, 목록에서 이미 받은 사진 */
  fallbackImageUrl?: string | null;
  avatarHash?: string | null;
  /** 이 사람과의 쪽지 대화에서 열었으면 켠다. '쪽지 보내기'를 빼고 보여 준다. */
  fromChat?: boolean;
}

const PROFILE_PRIVATE_CODE = 'USER_002';

const ProfileSkeleton = () => (
  <Skeleton
    label="프로필을 불러오는 중"
    delayMs={0}
    contentStyle={styles.skeleton}
  >
    <Bone width={64} height={64} radius={32} />
    <Bone width={72} height={18} style={styles.boneName} />
    <Bone width="100%" height={72} radius={16} />
    <View style={styles.themeSection}>
      <Bone width={56} height={14} style={styles.boneLabel} />
      <View style={styles.themeList}>
        {[50, 51, 52, 76].map(width => (
          <Bone key={width} width={width} height={30} radius={15} />
        ))}
      </View>
    </View>
  </Skeleton>
);

const ActionButton = ({
  label,
  onPress,
  primary = false,
  busy = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
  busy?: boolean;
  disabled?: boolean;
}) => (
  <Touch
    style={[
      styles.action,
      primary && styles.actionPrimary,
      busy && styles.actionBusy,
    ]}
    onPress={onPress}
    disabled={busy || disabled}
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{ disabled: busy || disabled, busy }}
  >
    {busy && <Spinner color={'#6B7280'} />}
    <Text
      style={[
        styles.actionText,
        primary && styles.actionTextPrimary,
        busy && styles.actionTextBusy,
      ]}
    >
      {label}
    </Text>
  </Touch>
);

export default function PublicProfileModal({
  visible,
  onClose,
  fromChat = false,
  ...target
}: PublicProfileModalProps) {
  // 닫으면서 대상이 비워져도, 사라지는 동안에는 보던 사람을 그대로 보여 준다.
  const shown = useRef(target);
  if (visible) shown.current = target;
  const { userId, fallbackName, fallbackImageUrl, avatarHash } = shown.current;

  const navigation =
    useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { showAlert } = useAlert();
  const myUserId = useAuthStore(state => state.user?.userId);
  const isOther = !!myUserId && !!userId && userId !== myUserId;
  const { relation, requestId, isLoading } = useFriendRelation(
    userId,
    visible && isOther,
  );
  const sendRequest = useSendFriendRequest();
  const respond = useRespondFriendRequest();
  const query = useQuery({
    ...FAIL_WHEN_OFFLINE,
    queryKey: ['publicProfile', userId],
    queryFn: ({ signal }) => fetchPublicProfile(userId as string, signal),
    enabled: visible && !!userId,
    retry: false,
    staleTime: 1000 * 60 * 5,
  });

  const isPrivate =
    query.isError &&
    parseBackendError(query.error).code === PROFILE_PRIVATE_CODE;
  const profile = query.data;
  const failure = getResourceLoadError(query.error, '프로필');
  // 이미 받아 둔 프로필은 새로 확인하다 연결이 끊겨도 가리지 않는다.
  const isFailed =
    query.isError && !isPrivate && (!profile || !failure.canRetry);
  // 관계를 모른 채 버튼을 먼저 보이면 친구에게도 '친구 요청'이 잠깐 뜬다.
  const isPending = !isFailed && (query.isLoading || isLoading);
  const isReady = !isPending && (!!profile || isPrivate);
  const nickname = profile?.nickname ?? fallbackName ?? '';
  const imageUrl = profile?.profileImageUrl ?? fallbackImageUrl ?? null;

  const fail = (title: string, onRetry: () => void) => (error: unknown) =>
    showAlert({
      title,
      message: getBackendErrorMessage(error),
      buttons: retryButtons(onRetry),
    });
  const notify = (text1: string) => Toast.show({ type: 'success', text1 });
  const notifyFriend = () => notify(`${nickname}님과 친구가 됐어요`);

  const handleFriendRequest = (): Promise<void> =>
    sendRequest
      .mutateAsync(userId as string)
      .then(
        ({ status }) =>
          status === 'ACCEPTED'
            ? notifyFriend()
            : notify('친구 요청을 보냈어요'),
        fail('친구 요청을 보내지 못했어요', () => void handleFriendRequest()),
      );

  const handleRespond = (accept: boolean): Promise<void> =>
    respond
      .mutateAsync({ id: requestId as number, accept })
      .then(
        () => (accept ? notifyFriend() : undefined),
        fail(
          accept ? '요청을 수락하지 못했어요' : '요청을 거절하지 못했어요',
          () => void handleRespond(accept),
        ),
      );

  const handleMessage = () => {
    onClose();
    navigation.navigate('Chat', {
      userId: userId as string,
      nickname,
      profileImageUrl: imageUrl,
      avatarHash: avatarHash ?? null,
    });
  };

  const renderActions = () => {
    if (!isOther || !isReady) return null;
    if (relation === 'received') {
      return (
        <>
          <ActionButton
            label="거절"
            onPress={() => handleRespond(false)}
            busy={respond.isPending && respond.variables?.accept === false}
            disabled={respond.isPending}
          />
          <ActionButton
            label="수락"
            onPress={() => handleRespond(true)}
            primary
            busy={respond.isPending && respond.variables?.accept === true}
            disabled={respond.isPending}
          />
        </>
      );
    }
    const canRequest = relation === 'none';
    if (fromChat && !canRequest) return null;
    return (
      <>
        {!fromChat && (
          <ActionButton
            label="쪽지 보내기"
            onPress={handleMessage}
            primary={!canRequest}
          />
        )}
        {canRequest && (
          <ActionButton
            label="친구 요청"
            onPress={handleFriendRequest}
            primary
            busy={sendRequest.isPending}
          />
        )}
      </>
    );
  };
  const actions = renderActions();

  return (
    <PopupModal
      visible={visible}
      accessibilityLabel="프로필"
      overlayClose
      onClose={onClose}
      footerDivider
      footer={actions && <View style={styles.actionRow}>{actions}</View>}
    >
      {isPending ? (
        <ProfileSkeleton />
      ) : !isReady ? (
        <EmptyState
          plain
          title={failure.title}
          description={failure.description}
          actionLabel={failure.canRetry && userId ? '다시 시도' : undefined}
          onAction={() => query.refetch()}
          style={styles.state}
        />
      ) : (
        <EdgeScrollView
          hideBottomEdge={!!actions}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.body,
            !!actions && styles.bodyWithActions,
          ]}
        >
          <UserAvatar
            name={nickname}
            imageUrl={imageUrl}
            avatarHash={avatarHash}
            size={normalize(64)}
          />
          <Text style={styles.nickname}>{nickname}</Text>
          {isOther && relation !== 'none' && (
            <View style={styles.relation}>
              {relation === 'sent' && (
                <Check
                  size={normalize(14)}
                  color={'#6B7280'}
                  strokeWidth={2.4}
                />
              )}
              <Text style={styles.relationText}>
                {relation === 'friend'
                  ? '친구'
                  : relation === 'sent'
                  ? '친구 요청함'
                  : '나에게 친구 요청을 보냈어요'}
              </Text>
            </View>
          )}

          {!profile ? (
            <View style={styles.privateBox}>
              <Lock size={normalize(16)} color={'#6B7280'} strokeWidth={2} />
              <Text style={styles.relationText}>비공개 프로필이에요</Text>
            </View>
          ) : (
            <>
              <View style={styles.statRow}>
                <View style={styles.statBlock}>
                  <Text style={styles.statValue}>{profile.myPlanCount}</Text>
                  <Text style={styles.statLabel}>만든 일정</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBlock}>
                  <Text style={styles.statValue}>
                    {profile.editablePlanCount}
                  </Text>
                  <Text style={styles.statLabel}>참여 일정</Text>
                </View>
              </View>

              {profile.preferredThemes.length > 0 && (
                <View style={styles.themeSection}>
                  <Text style={styles.themeLabel}>선호 테마</Text>
                  <View style={styles.themeList}>
                    {profile.preferredThemes.map(theme => (
                      <View
                        key={theme.preferredThemeId}
                        style={styles.themeTag}
                      >
                        <Text style={styles.themeTagText}>
                          {theme.preferredThemeName}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </>
          )}
        </EdgeScrollView>
      )}
    </PopupModal>
  );
}

const styles = StyleSheet.create({
  actionRow: {
    flexDirection: 'row',
    gap: normalize(8),
  },
  action: {
    flex: 1,
    height: normalize(56),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(8),
    borderRadius: normalize(16),
    backgroundColor: '#F1F3F5',
  },
  actionPrimary: { backgroundColor: '#1344FF' },
  actionBusy: { backgroundColor: '#E5E7EB' },
  actionText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  actionTextPrimary: { color: '#FFFFFF' },
  actionTextBusy: { color: '#6B7280' },
  state: {
    paddingTop: normalize(50),
    paddingBottom: normalize(42),
  },
  skeleton: {
    alignItems: 'center',
    paddingTop: normalize(32),
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(20),
  },
  boneName: { marginTop: normalize(15), marginBottom: normalize(19) },
  boneLabel: { marginTop: normalize(10), marginBottom: normalize(12) },
  body: {
    alignItems: 'center',
    gap: normalize(10),
    paddingTop: normalize(32),
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(20),
  },
  bodyWithActions: { paddingBottom: normalize(16) },
  nickname: {
    fontSize: normalize(20),
    lineHeight: normalize(28),
    fontFamily: 'Pretendard-Bold',
    letterSpacing: -0.4,
    color: '#1A1A1A',
    textAlign: 'center',
  },
  relation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
    marginTop: normalize(-6),
  },
  relationText: {
    fontSize: normalize(14),
    lineHeight: normalize(20),
    fontFamily: 'Pretendard-Medium',
    color: '#6B7280',
  },
  privateBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(6),
    marginTop: normalize(4),
    paddingVertical: normalize(18),
    paddingHorizontal: normalize(16),
    borderRadius: normalize(16),
    backgroundColor: '#F8F9FA',
  },
  // 시안: 만든 일정·참여 일정이 연한 회색 상자 하나.
  statRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: normalize(4),
    paddingVertical: normalize(14),
    borderRadius: normalize(16),
    backgroundColor: '#F8F9FA',
  },
  statBlock: {
    flex: 1,
    alignItems: 'center',
    gap: normalize(2),
  },
  statDivider: {
    width: 1,
    height: normalize(32),
    backgroundColor: '#E5E7EB',
  },
  statValue: {
    fontSize: normalize(20),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
  },
  themeSection: {
    width: '100%',
    marginTop: normalize(4),
  },
  themeLabel: {
    fontSize: normalize(14),
    lineHeight: normalize(20),
    fontFamily: 'Pretendard-SemiBold',
    color: '#6B7280',
    marginBottom: normalize(8),
  },
  themeList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: normalize(6),
  },
  themeTag: {
    backgroundColor: '#F1F3F5',
    height: normalize(30),
    justifyContent: 'center',
    paddingHorizontal: normalize(12),
    borderRadius: normalize(15),
  },
  themeTagText: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-SemiBold',
    color: '#4B5563',
  },
});
