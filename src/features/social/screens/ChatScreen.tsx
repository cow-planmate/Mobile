import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Text,
  TextInput,
  View,
} from 'react-native';
import Touch from '../../../components/ui/Touch';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import ArrowDown from 'lucide-react-native/dist/esm/icons/arrow-down';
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
import { markRoomRead, openChatRoom, type ChatMessage } from '../api';
import PublicProfileModal from '../../community/components/PublicProfileModal';
import { useLoadOlderMessages, useMessages, useSendMessage } from '../hooks';
import { dayLabel, isSameDay } from '../utils/chatTime';
import { styles } from './ChatScreen.styles';

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('ko-KR', {
    hour: 'numeric',
    minute: '2-digit',
  });

/** 이만큼 위로 올리면 최근 쪽지로 내려가는 버튼을 보여 준다. */
const JUMP_BUTTON_OFFSET = normalize(200);

/** 지난 쪽지를 불러오는 자리의 높이. */
const OLDER_ROW_HEIGHT = normalize(44);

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
  const older = useLoadOlderMessages(roomId);
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const atOldest = useRef(false);
  const [awayFromLatest, setAwayFromLatest] = useState(false);
  // 서버가 최신순으로 주므로 inverted 목록에 그대로 넣으면 최신이 아래에 온다
  const messages = data?.messages ?? [];
  const latestId = messages[0]?.id;
  const oldestId = messages[messages.length - 1]?.id;

  const loadOlder = () => {
    if (!data?.hasMore || oldestId == null || older.isPending) return;
    older.mutate(oldestId);
  };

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
        <View style={styles.listArea}>
          <FlatList
            ref={listRef}
            inverted
            data={messages}
            keyExtractor={item => String(item.id)}
            contentContainerStyle={styles.list}
            onScroll={({ nativeEvent }) => {
              const { contentOffset, contentSize, layoutMeasurement } =
                nativeEvent;
              setAwayFromLatest(contentOffset.y > JUMP_BUTTON_OFFSET);
              atOldest.current =
                contentSize.height -
                  layoutMeasurement.height -
                  contentOffset.y <
                OLDER_ROW_HEIGHT;
            }}
            // 실패한 뒤에는 스크롤로 되풀이하지 않고 '다시 시도'를 기다린다.
            onEndReached={older.isError ? undefined : loadOlder}
            ListFooterComponent={
              !data.hasMore ? null : older.isError ? (
                <View
                  style={styles.olderError}
                  // 불러오는 자리보다 높아 위로 넘치므로, 맨 위를 보고 있었으면 마저 올린다.
                  onLayout={() => {
                    if (atOldest.current) listRef.current?.scrollToEnd();
                  }}
                >
                  <Text style={styles.olderErrorText} accessibilityRole="alert">
                    이전 쪽지를 불러오지 못했어요
                  </Text>
                  <Touch
                    style={styles.olderRetry}
                    onPress={loadOlder}
                    accessibilityRole="button"
                    accessibilityLabel="이전 쪽지 다시 시도"
                  >
                    <Text style={styles.olderRetryText}>다시 시도</Text>
                  </Touch>
                </View>
              ) : (
                // 맨 위에서 불러오기 시작해도 화면 밖에 생기지 않게 자리를 늘 비워 둔다.
                <View style={styles.olderLoading}>
                  {older.isPending && (
                    <View
                      accessible
                      accessibilityRole="progressbar"
                      accessibilityLabel="이전 쪽지를 불러오는 중"
                    >
                      <Spinner />
                    </View>
                  )}
                </View>
              )
            }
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
              const content = item.deleted ? '삭제된 쪽지예요' : item.content;
              const bubble = (
                <View
                  style={[styles.row, mine && styles.rowMine]}
                  // 누가 보냈는지는 좌우 자리로만 보여서, 읽어 줄 때는 이름을 붙인다.
                  accessible
                  accessibilityLabel={`${
                    mine ? '나' : params.nickname
                  }, ${content}, ${formatTime(item.createdAt)}`}
                >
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
                      {content}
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
          {awayFromLatest && (
            <Touch
              style={styles.jumpButton}
              onPress={() =>
                listRef.current?.scrollToOffset({ offset: 0, animated: true })
              }
              accessibilityRole="button"
              accessibilityLabel="최근 쪽지로 내려가기"
            >
              <ArrowDown
                size={normalize(20)}
                color={'#1A1A1A'}
                strokeWidth={2}
              />
            </Touch>
          )}
        </View>
      )}

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          placeholder="쪽지를 입력하세요"
          placeholderTextColor={'#646B78'}
          maxLength={1000}
          multiline
          editable={roomId != null}
          accessibilityLabel="쪽지 내용"
        />
        <Touch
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
              color={!text.trim() ? '#646B78' : '#FFFFFF'}
            />
          )}
        </Touch>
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
