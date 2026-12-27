import React, { useEffect, useState } from 'react';
import {
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Check from 'lucide-react-native/dist/esm/icons/check';
import CircleX from 'lucide-react-native/dist/esm/icons/circle-x';
import Search from 'lucide-react-native/dist/esm/icons/search';
import EllipsisVertical from 'lucide-react-native/dist/esm/icons/ellipsis-vertical';
import Mail from 'lucide-react-native/dist/esm/icons/mail';
import Trash2 from 'lucide-react-native/dist/esm/icons/trash-2';
import User from 'lucide-react-native/dist/esm/icons/user';
import UserPlus from 'lucide-react-native/dist/esm/icons/user-plus';
import Toast from 'react-native-toast-message';
import BackTopBar from '../../../components/common/BackTopBar';
import PopupModal from '../../../components/modals/PopupModal';
import {
  Bone,
  CountBadge,
  EmptyState,
  Skeleton,
  UnderlineTabs,
} from '../../../components/ui';
import { useAlert } from '../../../contexts/AlertContext';
import { useScreenInsets } from '../../../hooks/useScreenInsets';
import { useAuthStore } from '../../../store/useAuthStore';
import {
  getBackendErrorMessage,
  getDisplayErrorMessage,
  NETWORK_ERROR_MESSAGE,
} from '../../../utils/errorHandler';
import { normalize } from '../../../utils/normalize';
import type { AppStackParamList } from '../../../navigation/types';
import UserAvatar from '../../community/components/UserAvatar';
import PublicProfileModal from '../../community/components/PublicProfileModal';
import type { SocialUser } from '../api';
import {
  useChatRooms,
  useFriendRequests,
  useFriends,
  useRemoveFriend,
  useRespondFriendRequest,
  useSendFriendRequest,
  useSentFriendRequestIds,
  useUserSearch,
} from '../hooks';
import { roomTime } from '../utils/chatTime';
import { styles } from './SocialScreen.styles';

type Tab = 'friends' | 'chats';

const FriendsSkeleton = () => (
  <Skeleton label="친구 목록을 불러오는 중" delayMs={0}>
    {[48, 64, 40, 56].map(width => (
      <View key={width} style={styles.userRow}>
        <View style={styles.userInfo}>
          <Bone width={40} height={40} radius={20} />
          <Bone width={width} height={14} />
        </View>
        <Bone width={66} height={40} radius={10} />
      </View>
    ))}
  </Skeleton>
);

const RoomsSkeleton = () => (
  <Skeleton
    label="쪽지함을 불러오는 중"
    delayMs={0}
    style={[styles.card, styles.roomCard]}
  >
    {[
      [44, 180],
      [52, 210],
      [40, 120],
      [48, 160],
    ].map(([name, last], index) => (
      <View key={name} style={[styles.roomRow, index > 0 && styles.roomLine]}>
        <Bone width={44} height={44} radius={22} />
        <View style={styles.roomBones}>
          <Bone width={name} height={14} />
          <Bone width={last} height={12} />
        </View>
        <Bone width={32} height={12} />
      </View>
    ))}
  </Skeleton>
);

/** 친구·받은 요청·쪽지함 — 웹 /social 과 같은 기능 */
export default function SocialScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { showAlert } = useAlert();
  const screenInsets = useScreenInsets();
  const myUserId = useAuthStore(state => state.user?.userId);
  const { params } = useRoute<RouteProp<AppStackParamList, 'Social'>>();
  const [tab, setTab] = useState<Tab>(params?.tab ?? 'friends');
  // 이 화면을 보던 중에 푸시를 눌러 다시 들어와도 그 탭을 연다.
  useEffect(() => {
    if (params?.tab) setTab(params.tab);
  }, [params]);
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [profileUser, setProfileUser] = useState<SocialUser | null>(null);
  // 닫히는 동안에도 닉네임이 남아 있도록 대상과 열림 여부를 따로 둔다.
  const [menuUser, setMenuUser] = useState<SocialUser | null>(null);
  const [menuVisible, setMenuVisible] = useState(false);

  const friendsQuery = useFriends();
  const requestsQuery = useFriendRequests();
  const roomsQuery = useChatRooms();
  const { data: sentIds = [] } = useSentFriendRequestIds();
  const friends = friendsQuery.data?.items ?? [];
  const requests = requestsQuery.data?.items ?? [];
  const rooms = roomsQuery.data?.items ?? [];
  const search = useUserSearch(query);
  const sendRequest = useSendFriendRequest();
  const respond = useRespondFriendRequest();
  const remove = useRemoveFriend();

  useEffect(() => {
    const timer = setTimeout(() => setQuery(input.trim()), 300);
    return () => clearTimeout(timer);
  }, [input]);

  const searching = !!input.trim();
  const clearSearch = () => {
    setInput('');
    setQuery('');
  };

  const friendIds = new Set(friends.map(f => f.userId));
  const found = (search.data?.items ?? []).filter(u => u.userId !== myUserId);
  const unread = rooms.reduce((sum, r) => sum + r.unreadCount, 0);

  const fail = (title: string, onRetry: () => void) => (error: unknown) =>
    showAlert({
      title,
      message: getBackendErrorMessage(error),
      buttons: [
        { text: '닫기', style: 'cancel' },
        { text: '다시 시도', onPress: onRetry },
      ],
    });

  const openChat = (user: SocialUser) =>
    navigation.navigate('Chat', {
      userId: user.userId,
      nickname: user.nickname,
      profileImageUrl: user.profileImageUrl,
      avatarHash: user.avatarHash,
    });

  const handleRequest = (user: SocialUser): Promise<void> =>
    sendRequest.mutateAsync(user.userId).then(result => {
      const accepted = result.status === 'ACCEPTED';
      Toast.show({
        type: 'success',
        text1: accepted
          ? `${user.nickname}님과 친구가 됐어요`
          : '친구 요청을 보냈어요',
      });
    }, fail('친구 요청을 보내지 못했어요', () => handleRequest(user)));

  const handleAccept = (id: number, user: SocialUser): Promise<void> =>
    respond.mutateAsync({ id, accept: true }).then(
      () =>
        Toast.show({
          type: 'success',
          text1: `${user.nickname}님과 친구가 됐어요`,
        }),
      fail('요청을 수락하지 못했어요', () => handleAccept(id, user)),
    );

  const handleReject = (id: number): Promise<unknown> =>
    respond
      .mutateAsync({ id, accept: false })
      .catch(fail('요청을 거절하지 못했어요', () => handleReject(id)));

  const removeFriend = (user: SocialUser): Promise<unknown> =>
    remove
      .mutateAsync(user.userId)
      .catch(fail('친구를 삭제하지 못했어요', () => removeFriend(user)));

  const handleRemove = (user: SocialUser) =>
    showAlert({
      title: '친구를 삭제할까요?',
      message: `${user.nickname}님이 친구 목록에서 사라져요.`,
      buttons: [
        { text: '취소', style: 'cancel' },
        {
          text: '삭제',
          style: 'destructive',
          onPress: () => removeFriend(user),
        },
      ],
    });

  const renderFailure = (
    title: string,
    error: unknown,
    onRetry: () => void,
  ) => (
    <View style={[styles.card, styles.failCard]}>
      <EmptyState
        plain
        title={title}
        description={getDisplayErrorMessage(error, NETWORK_ERROR_MESSAGE)}
        actionLabel="다시 시도"
        onAction={onRetry}
      />
    </View>
  );

  // 쪽지함이 비었거나 못 받았으면 카드 없이 흰 바탕 가운데에 글만 둔다.
  const isRoomsBlank =
    tab === 'chats' &&
    (roomsQuery.data ? rooms.length === 0 : roomsQuery.isError);

  const renderSearchAction = (user: SocialUser) => {
    if (friendIds.has(user.userId))
      return <Text style={styles.muted}>친구</Text>;
    if (sentIds.includes(user.userId))
      return (
        <View style={styles.sent}>
          <Check size={normalize(14)} color="#6B7280" strokeWidth={2.4} />
          <Text style={styles.muted}>요청함</Text>
        </View>
      );
    return chip(
      '친구 요청',
      () => handleRequest(user),
      'soft',
      <UserPlus size={normalize(13)} color={'#1344FF'} />,
    );
  };

  const renderUser = (
    user: SocialUser,
    right: React.ReactNode,
    sub?: string,
  ) => (
    <View key={user.userId} style={styles.userRow}>
      <TouchableOpacity
        style={styles.userInfo}
        onPress={() => setProfileUser(user)}
        accessibilityRole="button"
        accessibilityLabel={`${user.nickname} 프로필 보기`}
      >
        <UserAvatar
          name={user.nickname}
          imageUrl={user.profileImageUrl}
          avatarHash={user.avatarHash}
          size={normalize(40)}
        />
        <View style={styles.userTexts}>
          <Text style={styles.userName} numberOfLines={1}>
            {user.nickname}
          </Text>
          {!!sub && (
            <Text style={styles.userSub} numberOfLines={1}>
              {sub}
            </Text>
          )}
        </View>
      </TouchableOpacity>
      <View style={styles.rowActions}>{right}</View>
    </View>
  );

  const chip = (
    label: string,
    onPress: () => void,
    variant: 'primary' | 'soft' | 'muted' | 'neutral' = 'soft',
    icon?: React.ReactNode,
  ) => (
    <TouchableOpacity
      style={[styles.chip, styles[`chip_${variant}`]]}
      onPress={onPress}
      disabled={sendRequest.isPending || respond.isPending || remove.isPending}
      accessibilityRole="button"
    >
      {icon}
      <Text style={[styles.chipText, styles[`chipText_${variant}`]]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View
      style={[
        styles.container,
        isRoomsBlank && styles.containerBlank,
        { paddingBottom: screenInsets.paddingBottom },
      ]}
    >
      <StatusBar barStyle="dark-content" backgroundColor={'#FFFFFF'} />
      <BackTopBar
        title="친구·쪽지"
        onBack={() => navigation.goBack()}
        safeTop
        showDivider={false}
      />
      <UnderlineTabs
        items={[
          {
            key: 'friends',
            label: '친구',
            count: friendsQuery.data && friends.length,
          },
          {
            key: 'chats',
            label: '쪽지함',
            badge: unread,
            accessibilityLabel:
              unread > 0 ? `쪽지함, 안 읽은 쪽지 ${unread}개` : '쪽지함',
          },
        ]}
        variant="mono"
        scrollable={false}
        selectedKey={tab}
        onSelect={key => setTab(key as Tab)}
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          isRoomsBlank && styles.contentBlank,
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {tab === 'friends' ? (
          <>
            <View
              style={[
                styles.searchBox,
                searchFocused && styles.searchBoxActive,
              ]}
            >
              <Search size={normalize(18)} color="#6B7280" />
              <TextInput
                style={styles.searchInput}
                value={input}
                onChangeText={setInput}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                placeholder="닉네임으로 친구 찾기"
                placeholderTextColor="#6B7280"
                accessibilityLabel="닉네임 검색"
              />
              {input.length > 0 && (
                <TouchableOpacity
                  style={styles.clearButton}
                  onPress={clearSearch}
                  accessibilityRole="button"
                  accessibilityLabel="검색어 지우기"
                >
                  <CircleX
                    size={normalize(18)}
                    color="#6B7280"
                    strokeWidth={2}
                  />
                </TouchableOpacity>
              )}
            </View>

            {searching && (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>검색 결과</Text>
                {found.length === 0 ? (
                  search.isError && !search.isFetching ? (
                    <EmptyState
                      plain
                      title="친구를 찾지 못했어요"
                      description={getDisplayErrorMessage(
                        search.error,
                        NETWORK_ERROR_MESSAGE,
                      )}
                      actionLabel="다시 시도"
                      onAction={() => search.refetch()}
                      style={styles.sectionEmpty}
                    />
                  ) : !search.data ? (
                    <Text style={[styles.muted, styles.searchingText]}>
                      찾는 중…
                    </Text>
                  ) : (
                    <EmptyState
                      plain
                      title="일치하는 사용자가 없어요"
                      description="닉네임을 다시 확인해 주세요."
                      style={styles.sectionEmpty}
                    />
                  )
                ) : (
                  found.map(user => renderUser(user, renderSearchAction(user)))
                )}
              </View>
            )}

            {!searching && requests.length > 0 && (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>
                  받은 친구 요청 {requests.length}
                </Text>
                {requests.map(request =>
                  renderUser(
                    request.requester,
                    <>
                      {chip(
                        '거절',
                        () => handleReject(request.id),
                        'muted',
                      )}
                      {chip(
                        '수락',
                        () => handleAccept(request.id, request.requester),
                        'primary',
                      )}
                    </>,
                  ),
                )}
              </View>
            )}

            {/* 친구 목록까지 실패하면 아래 안내 하나로 알리고 함께 다시 받는다. */}
            {!searching &&
              requestsQuery.isError &&
              !requestsQuery.data &&
              !friendsQuery.isError &&
              renderFailure(
                '받은 친구 요청을 불러오지 못했어요',
                requestsQuery.error,
                () => requestsQuery.refetch(),
              )}

            {searching ? null : friendsQuery.isError && !friendsQuery.data ? (
              renderFailure(
                '친구 목록을 불러오지 못했어요',
                friendsQuery.error,
                () => {
                  friendsQuery.refetch();
                  if (!requestsQuery.data) requestsQuery.refetch();
                },
              )
            ) : (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>
                  {friendsQuery.data ? `내 친구 ${friends.length}` : '내 친구'}
                </Text>
                {!friendsQuery.data ? (
                  <FriendsSkeleton />
                ) : friends.length === 0 ? (
                  <EmptyState
                    plain
                    title="아직 친구가 없어요"
                    description="닉네임으로 찾아 친구 요청을 보내보세요."
                    style={styles.sectionEmpty}
                  />
                ) : (
                  friends.map(friend =>
                    renderUser(
                      friend,
                      <>
                        {chip(
                          '쪽지',
                          () => openChat(friend),
                          'neutral',
                          <Mail size={normalize(14)} color={'#4B5563'} />,
                        )}
                        <TouchableOpacity
                          style={styles.menuButton}
                          onPress={() => {
                            setMenuUser(friend);
                            setMenuVisible(true);
                          }}
                          accessibilityRole="button"
                          accessibilityLabel={`${friend.nickname} 메뉴 열기`}
                        >
                          <EllipsisVertical
                            size={normalize(18)}
                            color="#4B5563"
                            strokeWidth={2.4}
                          />
                        </TouchableOpacity>
                      </>,
                    ),
                  )
                )}
              </View>
            )}
          </>
        ) : roomsQuery.isError && !roomsQuery.data ? (
          <EmptyState
            plain
            title="쪽지함을 불러오지 못했어요"
            description={getDisplayErrorMessage(
              roomsQuery.error,
              NETWORK_ERROR_MESSAGE,
            )}
            actionLabel="다시 시도"
            onAction={() => roomsQuery.refetch()}
          />
        ) : !roomsQuery.data ? (
          <RoomsSkeleton />
        ) : rooms.length === 0 ? (
          <EmptyState
            plain
            title="주고받은 쪽지가 없어요"
            description="게시글 작성자나 친구에게 쪽지를 보내보세요."
          />
        ) : (
          <View style={[styles.card, styles.roomCard]}>
            {rooms.map((room, index) => (
              <TouchableOpacity
                key={room.roomId}
                style={[styles.roomRow, index > 0 && styles.roomLine]}
                onPress={() => openChat(room.partner)}
                accessibilityRole="button"
                accessibilityLabel={
                  room.unreadCount > 0
                    ? `${room.partner.nickname}님과의 쪽지, 안 읽은 쪽지 ${room.unreadCount}개`
                    : `${room.partner.nickname}님과의 쪽지`
                }
              >
                <UserAvatar
                  name={room.partner.nickname}
                  imageUrl={room.partner.profileImageUrl}
                  avatarHash={room.partner.avatarHash}
                  size={normalize(44)}
                />
                <View style={styles.roomTexts}>
                  <View style={styles.roomTop}>
                    <Text
                      style={[
                        styles.userName,
                        styles.roomName,
                        room.unreadCount > 0 && styles.userNameUnread,
                      ]}
                      numberOfLines={1}
                    >
                      {room.partner.nickname}
                    </Text>
                    {!!room.lastMessageAt && (
                      <Text style={styles.roomTime}>
                        {roomTime(room.lastMessageAt)}
                      </Text>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.roomLast,
                      room.unreadCount > 0 && styles.roomLastUnread,
                      !room.lastMessage &&
                        !!room.lastMessageAt &&
                        styles.roomLastDeleted,
                    ]}
                    numberOfLines={1}
                  >
                    {room.lastMessage ??
                      (room.lastMessageAt
                        ? '삭제된 쪽지예요'
                        : '아직 쪽지가 없어요')}
                  </Text>
                </View>
                {room.unreadCount > 0 && (
                  <CountBadge count={room.unreadCount} size={22} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      <PopupModal
        visible={menuVisible}
        title={menuUser?.nickname}
        titleSize="small"
        compactHeader
        onClose={() => setMenuVisible(false)}
        footer={null}
      >
        <View style={styles.menuList}>
          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => {
              setMenuVisible(false);
              setProfileUser(menuUser);
            }}
            activeOpacity={0.6}
            accessibilityRole="button"
          >
            <User size={normalize(20)} color="#4B5563" strokeWidth={2} />
            <Text style={styles.menuText}>프로필 보기</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => {
              setMenuVisible(false);
              if (menuUser) handleRemove(menuUser);
            }}
            disabled={remove.isPending}
            activeOpacity={0.6}
            accessibilityRole="button"
          >
            <Trash2 size={normalize(20)} color="#DC2626" strokeWidth={1.8} />
            <Text style={[styles.menuText, styles.menuTextDanger]}>
              친구 삭제
            </Text>
          </TouchableOpacity>
        </View>
      </PopupModal>

      <PublicProfileModal
        visible={!!profileUser}
        onClose={() => setProfileUser(null)}
        userId={profileUser?.userId ?? null}
        fallbackName={profileUser?.nickname}
        fallbackImageUrl={profileUser?.profileImageUrl}
        avatarHash={profileUser?.avatarHash}
      />
    </View>
  );
}
