import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import Send from 'lucide-react-native/dist/esm/icons/send';
import BackTopBar from '../../../components/common/BackTopBar';
import { Bone, EmptyState, Skeleton } from '../../../components/ui';
import { Spinner } from '../../../components/common/LoadingSpinner';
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
import { markRoomRead, openChatRoom } from '../api';
import PublicProfileModal from '../../community/components/PublicProfileModal';
import { useMessages, useSendMessage } from '../hooks';
import { dayLabel, isSameDay } from '../utils/chatTime';
import { styles } from './ChatScreen.styles';

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('ko-KR', {
    hour: 'numeric',
    minute: '2-digit',
  });

/** 말풍선 자리. 상대는 왼쪽, 나는 오른쪽이다. */
const BUBBLES = [
  { width: 210, height: 42 },
  { width: 150, height: 42, mine: true },
  { width: 240, height: 64 },
  { width: 230, height: 42, mine: true },
  { width: 130, height: 42 },
  { width: 250, height: 64, mine: true },
  { width: 190, height: 42 },
];

const ChatSkeleton = () => (
  <Skeleton
    label="쪽지를 불러오는 중"
    delayMs={0}
    style={styles.skeleton}
    contentStyle={styles.skeletonBubbles}
  >
    {BUBBLES.map(({ width, height, mine }, index) => (
      <Bone
        key={index}
        width={width}
        height={height}
        radius={16}
        style={mine && styles.skeletonMine}
      />
    ))}
  </Skeleton>
);

/** 1:1 쪽지 — 상대와의 방을 열고(없으면 생성) 보이는 마지막 쪽지까지 읽음 처리한다 */
export default function ChatScreen() {
  const navigation = useNavigation();
  const { params } = useRoute<RouteProp<AppStackParamList, 'Chat'>>();
  const { showAlert } = useAlert();
  const qc = useQueryClient();
  const screenInsets = useScreenInsets();
  const myUserId = useAuthStore(state => state.user?.userId);
  const [roomId, setRoomId] = useState<number>();
  const [text, setText] = useState('');
  const [profileVisible, setProfileVisible] = useState(false);
  const [openError, setOpenError] = useState<unknown>();
  const messagesQuery = useMessages(roomId);
  const { data } = messagesQuery;
  const send = useSendMessage(roomId);
  // 서버가 최신순으로 주므로 inverted 목록에 그대로 넣으면 최신이 아래에 온다
  const messages = data?.messages ?? [];
  const latestId = messages[0]?.id;

  const openRoom = useCallback(() => {
    setOpenError(undefined);
    openChatRoom(params.userId)
      .then(room => setRoomId(room.roomId))
      .catch(setOpenError);
  }, [params.userId]);

  useEffect(openRoom, [openRoom]);

  // 이미 받아 둔 쪽지가 있으면 새로 확인하다 실패해도 화면을 가리지 않는다.
  const loadError = openError ?? (data ? undefined : messagesQuery.error);
  const isRetrying = !!messagesQuery.error && messagesQuery.isFetching;
  const handleRetry = () => {
    if (roomId == null) openRoom();
    else messagesQuery.refetch();
  };

  useEffect(() => {
    if (roomId == null || latestId == null) return;
    markRoomRead(roomId, latestId)
      .then(() => qc.invalidateQueries({ queryKey: ['social', 'rooms'] }))
      .catch(() => {});
  }, [roomId, latestId, qc]);

  const handleSend = async () => {
    const content = text.trim();
    if (!content || roomId == null || send.isPending) return;
    try {
      await send.mutateAsync(content);
      setText('');
    } catch (error) {
      showAlert({
        title: '쪽지를 보내지 못했어요',
        message: getBackendErrorMessage(error),
        buttons: [
          { text: '닫기', style: 'cancel' },
          { text: '다시 시도', onPress: () => void handleSend() },
        ],
      });
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, screenInsets]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="dark-content" backgroundColor={'#FFFFFF'} />
      <BackTopBar
        title={params.nickname}
        onBack={() => navigation.goBack()}
        showDivider={false}
        onTitlePress={() => setProfileVisible(true)}
        titleAccessibilityLabel={`${params.nickname} 프로필 보기`}
      />

      {loadError ? (
        <EmptyState
          plain
          title="쪽지를 불러오지 못했어요"
          description={getDisplayErrorMessage(loadError, NETWORK_ERROR_MESSAGE)}
          actionLabel={isRetrying ? '불러오는 중…' : '다시 시도'}
          actionDisabled={isRetrying}
          onAction={handleRetry}
          style={styles.center}
        />
      ) : !data ? (
        <ChatSkeleton />
      ) : (
        <FlatList
          inverted
          data={messages}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState
              plain
              title="아직 주고받은 쪽지가 없어요"
              description={`${params.nickname}님에게 첫 쪽지를 보내 보세요.`}
              style={styles.center}
            />
          }
          renderItem={({ item, index }) => {
            const mine = item.senderId === myUserId;
            // 최신순이라 다음 칸이 바로 앞에 주고받은 쪽지다.
            const previous = messages[index + 1];
            const startsDay =
              !previous || !isSameDay(previous.createdAt, item.createdAt);
            const bubble = (
              <View style={[styles.row, mine && styles.rowMine]}>
                <View
                  style={[
                    styles.bubble,
                    mine ? styles.bubbleMine : styles.bubbleTheirs,
                  ]}
                >
                  <Text
                    style={[
                      styles.bubbleText,
                      mine && styles.bubbleTextMine,
                      item.deleted && styles.deletedText,
                    ]}
                  >
                    {item.deleted ? '삭제된 쪽지예요' : item.content}
                  </Text>
                </View>
                <Text style={styles.time}>{formatTime(item.createdAt)}</Text>
              </View>
            );
            return startsDay ? (
              <View>
                <Text style={[styles.day, !previous && styles.dayFirst]}>
                  {dayLabel(item.createdAt)}
                </Text>
                {bubble}
              </View>
            ) : (
              bubble
            );
          }}
        />
      )}

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          placeholder="쪽지를 입력하세요"
          placeholderTextColor={'#6B7280'}
          maxLength={1000}
          multiline
          editable={roomId != null}
          accessibilityLabel="쪽지 내용"
        />
        <TouchableOpacity
          style={[
            styles.sendButton,
            (!text.trim() || send.isPending) && styles.sendButtonDisabled,
          ]}
          onPress={handleSend}
          disabled={!text.trim() || send.isPending}
          accessibilityRole="button"
          accessibilityLabel="보내기"
          accessibilityState={{
            disabled: !text.trim() || send.isPending,
            busy: send.isPending,
          }}
        >
          {send.isPending ? (
            <Spinner color={'#4B5563'} trackColor={'#D1D5DB'} />
          ) : (
            <Send
              size={normalize(18)}
              color={!text.trim() ? '#6B7280' : '#FFFFFF'}
            />
          )}
        </TouchableOpacity>
      </View>

      <PublicProfileModal
        visible={profileVisible}
        onClose={() => setProfileVisible(false)}
        userId={params.userId}
        fallbackName={params.nickname}
        fallbackImageUrl={params.profileImageUrl}
        avatarHash={params.avatarHash}
        fromChat
      />
    </KeyboardAvoidingView>
  );
}
