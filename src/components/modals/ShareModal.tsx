import React, { useCallback, useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ScrollView,
  Share,
  NativeModules,
  Switch,
  Pressable,
  Animated,
} from 'react-native';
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
import { SectionHeader } from '../ui';
import { useAlert } from '../../contexts/AlertContext';
import { getNicknameLengthError } from '../../utils/nickname';
import { normalize } from '../../utils/normalize';
import { tokens } from '../../theme/tokens';
import {
  getDisplayErrorMessage,
  parseBackendError,
} from '../../utils/errorHandler';
import { useSubmitLock } from '../../hooks/useSubmitLock';

const ALREADY_MEMBER_CODE = 'COLLAB_002';

const DUPLICATE_PENDING_CODE = 'COLLAB_003';

interface ShareModalProps {
  visible: boolean;
  onClose: () => void;
  planId: string;
  isMock?: boolean;
  isOwner?: boolean;
}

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
  const [isShared, setIsShared] = useState(true);
  const [editors, setEditors] = useState<any[]>([]);
  const shareStatusLock = useSubmitLock();
  const inviteLock = useSubmitLock();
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

  const handleToggleShare = (newValue: boolean) =>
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
          text1: newValue ? '일정 공유를 켰습니다.' : '일정 공유를 껐습니다.',
          position: 'top',
          visibilityTime: 1500,
        });
      } catch (error) {
        if (currentPlanIdRef.current !== targetPlanId) return;
        console.error('Failed to update share status:', error);
        setIsShared(previousValue);
        showAlert({ title: '오류', message: '공유 상태 변경에 실패했습니다.' });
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
          text1: '링크가 복사되었습니다.',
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
      showAlert({ title: '오류', message: lengthError });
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
            text1: '초대를 보냈습니다.',
            position: 'top',
            visibilityTime: 1500,
          });
          setNickname('');
        } else {
          await inviteEditor(targetPlanId, receiverNickname);
          if (currentPlanIdRef.current !== targetPlanId) return;
          Toast.show({
            type: 'success',
            text1: '초대를 보냈습니다.',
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
            title: '이미 참여 중',
            message: '이미 이 일정의 편집 권한이 있는 사용자예요.',
          });
        } else if (code === DUPLICATE_PENDING_CODE) {
          showAlert({
            title: '초대 대기 중',
            message:
              '이미 초대를 보낸 사용자예요. 상대방의 수락을 기다려 주세요.',
          });
        } else {
          showAlert({
            title: '오류',
            message: getDisplayErrorMessage(
              error,
              '사용자를 초대하지 못했어요. 닉네임을 확인해 주세요.',
            ),
          });
        }
      }
    });
  };

  const handleRemoveEditor = async (userId: number) => {
    showAlert({
      title: '편집자 삭제',
      message: '해당 사용자의 편집 권한을 삭제하시겠습니까?',
      type: 'confirm',
      buttons: [
        { text: '취소', style: 'cancel' },
        {
          text: '삭제',
          style: 'destructive',
          onPress: async () => {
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
                title: '오류',
                message: '편집자를 삭제하지 못했어요.',
              });
            }
          },
        },
      ],
    });
  };

  const thumbAnim = useRef(new Animated.Value(isShared ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(thumbAnim, {
      toValue: isShared ? 1 : 0,
      duration: 160,
      useNativeDriver: true,
    }).start();
  }, [isShared, thumbAnim]);

  return (
    <PopupModal
      visible={visible}
      title="공유 및 초대"
      onClose={onClose}
      footer={null}
      size="fixed"
      fixedHeightRatio={0.6}
      avoidKeyboard
    >
      <ScrollView
        contentContainerStyle={styles.body}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.box}>
          <SectionHeader
            title="링크로 공유"
            size="compact"
            style={styles.headerGap}
          />
          <View style={styles.sharePanel}>
            <View style={styles.switchRow}>
              <View style={styles.statusBody}>
                <Text style={styles.statusDescription}>
                  {isShared
                    ? '링크를 아는 사람은 일정을 볼 수 있어요.'
                    : '초대받은 사용자만 일정에 접근할 수 있어요.'}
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
                  hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
                  style={[
                    styles.switchTrack,
                    {
                      backgroundColor: isShared
                        ? tokens.colors.primary
                        : tokens.colors.borderStrong,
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
                        false: tokens.colors.borderStrong,
                        true: tokens.colors.primary,
                      }}
                      thumbColor={tokens.colors.white}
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
                  <TouchableOpacity
                    style={[styles.actionButton, styles.copyButton]}
                    onPress={handleCopyLink}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel="공유 링크 복사"
                  >
                    <Copy size={normalize(16)} color={tokens.colors.text} />
                    <Text style={styles.copyText}>링크 복사</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionButton, styles.shareButton]}
                    onPress={handleShareLink}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel="공유 링크 보내기"
                  >
                    <Share2 size={normalize(16)} color={tokens.colors.text} />
                    <Text style={styles.shareText}>공유하기</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
            {!isShared && (
              <View style={styles.linkPlaceholder}>
                <Text style={styles.linkPlaceholderText}>
                  공유를 켜면 링크가 여기에 나와요
                </Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.box}>
          <SectionHeader
            title="편집자 초대"
            size="compact"
            style={styles.headerGap}
          />
          <View style={styles.inviteRow}>
            <TextInput
              style={styles.input}
              placeholder="닉네임"
              placeholderTextColor={tokens.colors.textTertiary}
              value={nickname}
              onChangeText={setNickname}
              autoCapitalize="none"
            />
            <TouchableOpacity
              style={[
                styles.inviteButton,
                inviteLock.isSubmitting && styles.inviteButtonOff,
              ]}
              onPress={handleInvite}
              disabled={inviteLock.isSubmitting}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityState={{ disabled: inviteLock.isSubmitting }}
            >
              {inviteLock.isSubmitting ? (
                <Spinner color={tokens.colors.white} trackColor="transparent" />
              ) : (
                <Text style={styles.inviteText}>초대</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {editors.length > 0 && (
          <View style={styles.box}>
            <SectionHeader
              title={`편집자 · ${editors.length}명`}
              size="compact"
              style={styles.headerGap}
            />
            {editors.map((editor: any, index: number) => (
              <View
                key={editor.userId}
                style={[styles.editorRow, index > 0 && styles.editorRowDivider]}
              >
                <View style={styles.editorInfo}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                      {editor.nickname ? editor.nickname.charAt(0) : '?'}
                    </Text>
                  </View>
                  <Text style={styles.editorName} numberOfLines={1}>
                    {editor.nickname}
                  </Text>
                </View>
                {isOwner && (
                  <TouchableOpacity
                    onPress={() => handleRemoveEditor(editor.userId)}
                    style={styles.removeButton}
                    accessibilityRole="button"
                    accessibilityLabel={`${editor.nickname} 편집 권한 삭제`}
                  >
                    <Text style={styles.removeText}>삭제</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </PopupModal>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: normalize(16),
    paddingTop: normalize(6),
    paddingBottom: normalize(18),
    gap: normalize(10),
  },
  // 시안: 구역마다 연한 회색 상자 하나.
  box: {
    padding: normalize(14),
    borderRadius: normalize(16),
    backgroundColor: '#F8F9FA',
  },
  headerGap: {
    marginBottom: normalize(8),
  },
  // 카드로 감싸지 않는다. 구역 제목과 구분선만으로 나눈다.
  sharePanel: {},
  statusBody: {
    flex: 1,
  },
  // 켜짐·꺼짐은 스위치가 보여 주므로 그 결과를 알리는 이 한 줄만 둔다.
  statusDescription: {
    fontSize: normalize(13),
    lineHeight: normalize(19),
    fontFamily: tokens.fontFamily.regular,
    color: '#6B7280',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: normalize(12),
    gap: normalize(8),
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
    backgroundColor: tokens.colors.white,
  },
  hiddenNativeSwitch: {
    position: 'absolute',
    opacity: 0,
    width: 0,
    height: 0,
    overflow: 'hidden',
  },
  // 주소는 회색 면 하나에 한 줄로 두고, 그 아래 같은 크기의 두 동작을 나란히 놓는다.
  linkBox: {
    height: normalize(44),
    justifyContent: 'center',
    paddingHorizontal: normalize(14),
    backgroundColor: tokens.colors.white,
    borderRadius: normalize(12),
  },
  linkText: {
    fontSize: normalize(14),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
    textAlign: 'left',
  },
  // 공유를 꺼도 링크 상자와 두 버튼이 있던 높이(44 + 8 + 44)를 그대로 비워 아래 초대 영역이 움직이지 않게 한다.
  linkPlaceholder: {
    height: normalize(96),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tokens.colors.pageGround,
    borderRadius: normalize(12),
  },
  linkPlaceholderText: {
    fontSize: normalize(13),
    fontFamily: tokens.fontFamily.regular,
    color: '#6B7280',
  },
  actionRow: {
    flexDirection: 'row',
    gap: normalize(8),
    marginTop: normalize(8),
  },
  actionButton: {
    flex: 1,
    height: normalize(44),
    flexDirection: 'row',
    gap: normalize(6),
    borderRadius: normalize(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 복사와 공유는 같은 무게의 짝이라 같은 흰 면과 선을 쓴다. 파란 채운 버튼은 초대 하나다.
  copyButton: {
    backgroundColor: tokens.colors.white,
  },
  copyText: {
    fontSize: normalize(15),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
  },
  shareButton: {
    backgroundColor: tokens.colors.white,
  },
  shareText: {
    fontSize: normalize(15),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
  },
  inviteRow: {
    flexDirection: 'row',
    gap: normalize(8),
  },
  input: {
    flex: 1,
    height: normalize(44),
    backgroundColor: tokens.colors.white,
    borderRadius: normalize(12),
    paddingHorizontal: normalize(14),
    paddingVertical: 0,
    fontSize: normalize(15),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.text,
  },
  inviteButton: {
    height: normalize(44),
    paddingHorizontal: normalize(18),
    borderRadius: normalize(12),
    backgroundColor: tokens.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteButtonOff: {
    opacity: 0.6,
  },
  inviteText: {
    fontSize: normalize(15),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.white,
  },
  // 사람 한 줄마다 회색 상자를 두면 입력칸처럼 보이므로, 면 없이 줄 사이 선으로만 나눈다.
  editorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: normalize(56),
  },
  editorRowDivider: {},
  editorInfo: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(12),
  },
  avatar: {
    width: normalize(36),
    height: normalize(36),
    borderRadius: normalize(18),
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: normalize(15),
    fontFamily: tokens.fontFamily.bold,
    color: '#4B5563',
  },
  editorName: {
    flexShrink: 1,
    fontSize: normalize(16),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
  },
  removeButton: {
    minHeight: normalize(44),
    minWidth: normalize(44),
    paddingLeft: normalize(12),
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  // 줄마다 붉은 글자가 반복되면 시선을 끌므로 평소엔 차분한 색으로 두고, 위험은 확인 창에서 드러낸다.
  removeText: {
    fontSize: normalize(14),
    fontFamily: tokens.fontFamily.semibold,
    color: '#DC2626',
  },
});
