import React, { useCallback, useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Share,
  NativeModules,
  Switch,
  Pressable,
  Animated,
} from 'react-native';
import Touch from '../ui/Touch';
import { useReducedMotion } from 'react-native-reanimated';
import { Spinner } from '../common/LoadingSpinner';
import Toast from 'react-native-toast-message';
import Share2 from 'lucide-react-native/dist/esm/icons/share-2';
import Copy from 'lucide-react-native/dist/esm/icons/copy';
import {
  getShareUrl,
  buildShareUrl,
  updateShareStatus,
  inviteEditor,
  getEditors,
  removeEditor,
} from '../../api/trips';
import PopupModal from './PopupModal';
import { EdgeScrollView } from '../ui';
import { useAlert } from '../../contexts/AlertContext';
import { getNicknameLengthError } from '../../utils/nickname';
import { normalize } from '../../utils/normalize';
import { keepWords } from '../../utils/keepWords';
import {
  getDisplayErrorMessage,
  parseBackendError,
} from '../../utils/errorHandler';
import { useSubmitLock } from '../../hooks/useSubmitLock';
import { retryButtons } from '../../utils/retryButtons';

const ALREADY_MEMBER_CODE = 'COLLAB_002';

const DUPLICATE_PENDING_CODE = 'COLLAB_003';

interface ShareModalProps {
  visible: boolean;
  onClose: () => void;
  planId: string;
  isMock?: boolean;
  isOwner?: boolean;
}

const INVITE_GUIDE = '초대를 받은 친구는 일정을 같이 고칠 수 있어요.';

export default function ShareModal({
  visible,
  onClose,
  planId,
  isMock = false,

  isOwner = false,
}: ShareModalProps) {
  const { showAlert } = useAlert();
  const shareLink = isMock
    ? 'https://planmate.cow/share/mock-trip-123'
    : planId
    ? buildShareUrl(planId)
    : '';
  const [nickname, setNickname] = useState('');
  const [isNicknameFocused, setNicknameFocused] = useState(false);
  const [isShared, setIsShared] = useState(true);
  const [editors, setEditors] = useState<any[]>([]);
  const shareStatusLock = useSubmitLock();
  const inviteLock = useSubmitLock();
  const canInvite = nickname.trim().length > 0 && !inviteLock.isSubmitting;
  const currentPlanIdRef = useRef(planId);
  currentPlanIdRef.current = planId;

  const fetchShareLink = useCallback(
    async (signal?: AbortSignal) => {
      if (isMock) {
        setIsShared(true);
        return;
      }
      try {
        const response = await getShareUrl(planId, signal);
        if (signal?.aborted) return;
        if (typeof response.isShared === 'boolean') {
          setIsShared(response.isShared);
        }
      } catch (error) {
        if (signal?.aborted) return;
        console.error('Failed to fetch share link:', error);
      }
    },
    [isMock, planId],
  );

  const handleToggleShare = (newValue: boolean): Promise<void> =>
    shareStatusLock.runExclusive(async () => {
      const targetPlanId = planId;
      const previousValue = isShared;
      setIsShared(newValue);
      if (isMock) return;
      try {
        await updateShareStatus(targetPlanId, newValue);
        if (currentPlanIdRef.current !== targetPlanId) return;
        Toast.show({
          type: 'success',
          text1: newValue ? '링크 공유를 켰어요' : '링크 공유를 껐어요',
          position: 'top',
          visibilityTime: 1500,
        });
      } catch (error) {
        if (currentPlanIdRef.current !== targetPlanId) return;
        console.error('Failed to update share status:', error);
        setIsShared(previousValue);
        showAlert({
          title: '공유 상태를 바꾸지 못했어요',
          message: '잠시 후 다시 시도해 주세요.',
          buttons: retryButtons(() => void handleToggleShare(newValue)),
        });
      }
    });

  const handleCopyLink = () => {
    if (!shareLink || !isShared) return;

    const hasNativeClipboard = !!NativeModules.RNCClipboard;
    if (hasNativeClipboard) {
      try {
        const Clipboard = require('@react-native-clipboard/clipboard').default;
        Clipboard.setString(shareLink);
        Toast.show({
          type: 'success',
          text1: '링크를 복사했어요',
          position: 'top',
          visibilityTime: 1500,
        });
        return;
      } catch (e) {
        console.warn('Failed to copy to native clipboard:', e);
      }
    }

    console.warn(
      'Native RNCClipboard module not available. Falling back to native Share API.',
    );
    handleShareLink();
  };

  const handleShareLink = async () => {
    if (!shareLink || !isShared) return;
    try {
      await Share.share({
        message: `[PlanMate] 완성된 여행 일정 링크예요!\n${shareLink}`,
      });
    } catch (error) {
      console.error('Share failed:', error);
    }
  };

  const fetchEditors = useCallback(
    async (signal?: AbortSignal) => {
      if (isMock) {
        setEditors(prev =>
          prev.length === 0
            ? [
                { userId: 1, nickname: '홍길동' },
                { userId: 2, nickname: '김철수' },
              ]
            : prev,
        );
        return;
      }
      try {
        const response = await getEditors(planId, signal);
        if (signal?.aborted) return;
        setEditors(Array.isArray(response) ? response : []);
      } catch (error) {
        if (signal?.aborted) return;
        console.error('Failed to fetch editors:', error);
      }
    },
    [isMock, planId],
  );

  useEffect(() => {
    const controller = new AbortController();
    if (visible && planId) {
      setEditors([]);
      void fetchShareLink(controller.signal);
      void fetchEditors(controller.signal);
    }
    return () => controller.abort();
  }, [visible, planId, fetchShareLink, fetchEditors]);

  const handleInvite = () => {
    const receiverNickname = nickname.trim();

    const lengthError = getNicknameLengthError(receiverNickname);
    if (lengthError) {
      showAlert({ title: '닉네임을 확인해 주세요', message: lengthError });
      return;
    }

    const targetPlanId = planId;
    return inviteLock.runExclusive(async () => {
      try {
        if (isMock) {
          await new Promise(resolve => setTimeout(resolve, 600));
          if (currentPlanIdRef.current !== targetPlanId) return;
          setEditors(prev => [
            ...prev,
            { userId: String(Date.now()), nickname: receiverNickname },
          ]);
          Toast.show({
            type: 'success',
            text1: '초대를 보냈어요',
            position: 'top',
            visibilityTime: 1500,
          });
          setNickname('');
        } else {
          await inviteEditor(targetPlanId, receiverNickname);
          if (currentPlanIdRef.current !== targetPlanId) return;
          Toast.show({
            type: 'success',
            text1: '초대를 보냈어요',
            position: 'top',
            visibilityTime: 1500,
          });
          setNickname('');
          fetchEditors();
        }
      } catch (error) {
        if (currentPlanIdRef.current !== targetPlanId) return;
        console.error('Invite failed:', error);

        const { code } = parseBackendError(error);
        if (code === ALREADY_MEMBER_CODE) {
          showAlert({
            title: '이미 함께 편집하고 있어요',
            message: '이 일정의 편집 권한이 있는 사용자예요.',
          });
        } else if (code === DUPLICATE_PENDING_CODE) {
          showAlert({
            title: '이미 초대를 보냈어요',
            message: '상대가 수락하면 함께 편집할 수 있어요.',
          });
        } else {
          showAlert({
            title: '초대하지 못했어요',
            message: getDisplayErrorMessage(error, '닉네임을 확인해 주세요.'),
          });
        }
      }
    });
  };

  const removeNow = async (userId: number) => {
    try {
      if (isMock) {
        setEditors(prev => prev.filter(e => e.userId !== userId));
      } else {
        await removeEditor(planId, userId);
        fetchEditors();
      }
    } catch (error) {
      console.error('Remove editor failed:', error);
      showAlert({
        title: '편집자를 삭제하지 못했어요',
        message: '잠시 후 다시 시도해 주세요.',
        buttons: retryButtons(() => void removeNow(userId)),
      });
    }
  };

  const handleRemoveEditor = async (userId: number) => {
    const editor = editors.find(e => e.userId === userId);
    const name = editor?.nickname ? `${editor.nickname}님이` : '이 사용자가';
    showAlert({
      title: '편집자를 삭제할까요?',
      message: `${name} 더 이상\n이 일정을 편집할 수 없어요.`,
      buttons: [
        { text: '취소', style: 'cancel' },
        {
          text: '삭제',
          style: 'destructive',
          onPress: () => void removeNow(userId),
        },
      ],
    });
  };

  const reduceMotion = useReducedMotion();
  const thumbAnim = useRef(new Animated.Value(isShared ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(thumbAnim, {
      toValue: isShared ? 1 : 0,
      duration: reduceMotion ? 0 : 160,
      useNativeDriver: true,
    }).start();
  }, [isShared, reduceMotion, thumbAnim]);

  const linkGuide = isShared
    ? '링크를 받은 사람은 보기만 할 수 있어요.'
    : '초대받은 편집자만 볼 수 있어요.';

  return (
    <PopupModal
      visible={visible}
      title="공유 및 초대"
      titleSize="small"
      onClose={onClose}
      footer={null}
      compactHeader
      avoidKeyboard
    >
      <EdgeScrollView
        frameStyle={styles.frame}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.section, styles.firstSection]}>
          <View>
            <View style={styles.switchRow}>
              <View style={styles.statusBody}>
                <Text style={styles.sectionTitle} accessibilityRole="header">
                  링크로 공유{' '}
                  <Text style={styles.sectionMeta}>
                    {isShared ? '켜짐' : '꺼짐'}
                  </Text>
                </Text>
                <Text
                  style={styles.sectionDescription}
                  accessibilityLabel={linkGuide}
                >
                  {keepWords(linkGuide)}
                </Text>
              </View>
              {isOwner && (
                <Pressable
                  accessibilityRole="switch"
                  accessibilityLabel="공유 링크 사용"
                  accessibilityState={{
                    checked: isShared,
                    disabled: shareStatusLock.isSubmitting,
                  }}
                  disabled={shareStatusLock.isSubmitting}
                  onPress={() => handleToggleShare(!isShared)}
                  hitSlop={{ top: 8, bottom: 8, left: 4 }}
                  style={[
                    styles.switchTrack,
                    {
                      backgroundColor: isShared ? '#1344FF' : '#8B93A0',
                    },
                    shareStatusLock.isSubmitting && styles.switchDisabled,
                  ]}
                >
                  <Animated.View
                    style={[
                      styles.switchThumb,
                      {
                        transform: [
                          {
                            translateX: thumbAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: [0, normalize(20)],
                            }),
                          },
                        ],
                      },
                    ]}
                  />
                  <View style={styles.hiddenNativeSwitch} pointerEvents="none">
                    <Switch
                      accessibilityLabel="공유 링크 사용"
                      value={isShared}
                      onValueChange={handleToggleShare}
                      disabled={shareStatusLock.isSubmitting}
                      accessibilityState={{
                        disabled: shareStatusLock.isSubmitting,
                      }}
                      trackColor={{
                        false: '#D1D5DB',
                        true: '#1344FF',
                      }}
                      thumbColor={'#FFFFFF'}
                    />
                  </View>
                </Pressable>
              )}
            </View>

            {/* 공유가 꺼지면 받은 사람이 열어도 볼 수 없으므로 웹처럼 링크를 감춘다. */}
            {isShared && (
              <>
                <View style={styles.linkBox}>
                  <Text
                    style={styles.linkText}
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    accessibilityLabel="공유 링크"
                  >
                    {shareLink}
                  </Text>
                </View>

                <View style={styles.actionRow}>
                  <Touch
                    style={styles.actionButton}
                    onPress={handleCopyLink}
                    accessibilityRole="button"
                    accessibilityLabel="공유 링크 복사"
                  >
                    <Copy
                      size={normalize(17)}
                      color={'#1A1A1A'}
                      strokeWidth={1.9}
                    />
                    <Text style={styles.actionText}>링크 복사</Text>
                  </Touch>
                  <Touch
                    style={styles.actionButton}
                    onPress={handleShareLink}
                    accessibilityRole="button"
                    accessibilityLabel="공유 링크 보내기"
                  >
                    <Share2
                      size={normalize(17)}
                      color={'#1A1A1A'}
                      strokeWidth={1.9}
                    />
                    <Text style={styles.actionText}>링크 보내기</Text>
                  </Touch>
                </View>
              </>
            )}
            {/* 스위치가 없는 사람에게 '켜면'이라고 하면 켤 방법을 찾게 되므로 주인에게만 보인다. */}
            {!isShared && isOwner && (
              <View style={styles.linkPlaceholder}>
                <Text style={styles.linkPlaceholderText}>
                  공유를 켜면 링크가 여기에 나와요
                </Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.divider} />

        <View
          style={[styles.section, editors.length === 0 && styles.lastSection]}
        >
          <Text style={styles.sectionTitle} accessibilityRole="header">
            편집자 초대
          </Text>
          <Text
            style={styles.sectionDescription}
            accessibilityLabel={INVITE_GUIDE}
          >
            {keepWords(INVITE_GUIDE)}
          </Text>
          <View style={styles.inviteRow}>
            <TextInput
              style={[styles.input, isNicknameFocused && styles.inputFocused]}
              placeholder="닉네임을 입력하세요"
              placeholderTextColor={'#646B78'}
              accessibilityLabel="초대할 사람 닉네임"
              value={nickname}
              onChangeText={setNickname}
              onFocus={() => setNicknameFocused(true)}
              onBlur={() => setNicknameFocused(false)}
              autoCapitalize="none"
              returnKeyType="send"
              onSubmitEditing={() => {
                if (canInvite) void handleInvite();
              }}
            />
            <Touch
              style={[
                styles.inviteButton,
                !canInvite && styles.inviteButtonDisabled,
              ]}
              onPress={handleInvite}
              disabled={!canInvite}
              accessibilityRole="button"
              accessibilityState={{ disabled: !canInvite }}
            >
              {inviteLock.isSubmitting ? (
                <Spinner color={'#4B5563'} trackColor={'#D1D5DB'} />
              ) : (
                <Text
                  style={[
                    styles.inviteText,
                    !canInvite && styles.inviteTextDisabled,
                  ]}
                >
                  초대
                </Text>
              )}
            </Touch>
          </View>
        </View>

        {editors.length > 0 && (
          <>
            <View style={styles.divider} />
            <View style={styles.editorSection}>
              <Text style={styles.sectionTitle} accessibilityRole="header">
                편집자{' '}
                <Text style={styles.sectionMeta}>{editors.length}명</Text>
              </Text>
              {editors.map((editor: any, index: number) => (
                <View
                  key={editor.userId}
                  style={[
                    styles.editorRow,
                    index > 0 && styles.editorRowDivider,
                  ]}
                >
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                      {editor.nickname ? editor.nickname.charAt(0) : '?'}
                    </Text>
                  </View>
                  <Text style={styles.editorName} numberOfLines={1}>
                    {editor.nickname}
                  </Text>
                  {isOwner && (
                    <Touch
                      onPress={() => handleRemoveEditor(editor.userId)}
                      style={styles.removeButton}
                      accessibilityRole="button"
                      accessibilityLabel={`${editor.nickname} 편집 권한 삭제`}
                    >
                      <Text style={styles.removeText}>삭제</Text>
                    </Touch>
                  )}
                </View>
              ))}
            </View>
          </>
        )}
      </EdgeScrollView>
    </PopupModal>
  );
}

const styles = StyleSheet.create({
  frame: {
    marginBottom: normalize(20),
  },
  firstSection: { paddingTop: normalize(4) },
  lastSection: {
    paddingBottom: 0,
  },
  section: {
    paddingHorizontal: normalize(16),
    paddingTop: normalize(16),
    paddingBottom: normalize(18),
  },
  editorSection: {
    paddingHorizontal: normalize(16),
    paddingTop: normalize(16),
  },
  divider: {
    height: 1,
    marginHorizontal: normalize(16),
    backgroundColor: '#E5E7EB',
  },
  sectionTitle: {
    fontSize: normalize(16),
    lineHeight: normalize(22),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  sectionMeta: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Medium',
    color: '#646B78',
  },
  sectionDescription: {
    marginTop: normalize(2),
    fontSize: normalize(13),
    lineHeight: normalize(19),
    fontFamily: 'Pretendard-Regular',
    color: '#646B78',
  },
  statusBody: {
    flex: 1,
    minWidth: 0,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
  },
  switchTrack: {
    width: normalize(48),
    height: normalize(28),
    borderRadius: normalize(14),
    padding: normalize(3),
    justifyContent: 'center',
  },
  switchDisabled: {
    opacity: 0.5,
  },
  switchThumb: {
    width: normalize(22),
    height: normalize(22),
    borderRadius: normalize(11),
    backgroundColor: '#FFFFFF',
  },
  hiddenNativeSwitch: {
    position: 'absolute',
    opacity: 0,
    width: 0,
    height: 0,
    overflow: 'hidden',
  },
  linkBox: {
    height: normalize(44),
    marginTop: normalize(12),
    justifyContent: 'center',
    paddingHorizontal: normalize(12),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: normalize(12),
  },
  linkText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
  },
  linkPlaceholder: {
    height: normalize(44),
    marginTop: normalize(12),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#D1D5DB',
    borderRadius: normalize(12),
  },
  linkPlaceholderText: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Regular',
    color: '#646B78',
  },
  actionRow: {
    flexDirection: 'row',
    gap: normalize(8),
    marginTop: normalize(8),
  },
  // 복사와 보내기는 같은 무게의 짝이라 같은 회색 면을 쓴다. 파란 채운 버튼은 초대 하나다.
  actionButton: {
    flex: 1,
    height: normalize(44),
    flexDirection: 'row',
    gap: normalize(6),
    borderRadius: normalize(12),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F3F5',
  },
  actionText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  inviteRow: {
    flexDirection: 'row',
    gap: normalize(8),
    marginTop: normalize(12),
  },
  input: {
    flex: 1,
    minWidth: 0,
    height: normalize(44),
    paddingHorizontal: normalize(12),
    paddingVertical: 0,
    borderRadius: normalize(12),
    // 누르기 전에도 테두리 자리를 잡아 두어 글자가 밀리지 않게 한다.
    borderWidth: 1,
    borderColor: '#F1F3F5',
    backgroundColor: '#F1F3F5',
    fontSize: normalize(15),
    fontFamily: 'Pretendard-Regular',
    color: '#1A1A1A',
  },
  inputFocused: {
    borderColor: '#1344FF',
  },
  inviteButton: {
    width: normalize(61),
    height: normalize(44),
    borderRadius: normalize(12),
    backgroundColor: '#1344FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteButtonDisabled: {
    backgroundColor: '#E5E7EB',
  },
  inviteText: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
  },
  inviteTextDisabled: {
    color: '#4B5563',
  },
  editorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(10),
    height: normalize(48),
  },
  editorRowDivider: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  avatar: {
    width: normalize(32),
    height: normalize(32),
    borderRadius: normalize(16),
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: '#4B5563',
  },
  editorName: {
    flex: 1,
    minWidth: 0,
    fontSize: normalize(15),
    fontFamily: 'Pretendard-SemiBold',
    color: '#1A1A1A',
  },
  removeButton: {
    height: normalize(44),
    minWidth: normalize(44),
    paddingLeft: normalize(14),
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  // 줄마다 붉은 글자가 반복되면 시선을 끌므로 평소엔 차분한 색으로 두고, 위험은 확인 창에서 드러낸다.
  removeText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-SemiBold',
    color: '#4B5563',
  },
});
