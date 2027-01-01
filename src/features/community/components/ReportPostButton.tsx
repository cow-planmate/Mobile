import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, ScrollView, Text, TextInput, View } from 'react-native';
import Touch from '../../../components/ui/Touch';
import CheckCircle2 from 'lucide-react-native/dist/esm/icons/circle-check';
import Flag from 'lucide-react-native/dist/esm/icons/flag';
import { normalize } from '../../../utils/normalize';
import { getBackendErrorMessage } from '../../../utils/errorHandler';
import { useRequireLogin } from '../../../hooks/useRequireLogin';
import { useSubmitLock } from '../../../hooks/useSubmitLock';
import { Spinner } from '../../../components/common/LoadingSpinner';
import PopupModal from '../../../components/modals/PopupModal';
import { EdgeScrollView } from '../../../components/ui';
import { useAlert } from '../../../contexts/AlertContext';
import { useReportPost } from '../hooks/queries';
import { ReportReason } from '../types';
import {
  REPORT_DETAILS_MAX_LENGTH,
  REPORT_REASONS,
  canSubmitReport,
} from '../constants/report';
import { styles } from './ReportPostButton.styles';
import { retryButtons } from '../../../utils/retryButtons';

/** 키보드 위로 남은 높이가 이보다 낮으면 버튼 줄까지 놓을 자리가 없다. */
const CRAMPED_HEIGHT = normalize(300);

interface ReportPostButtonProps {
  postId: number | string;
  /** 여행기(피드) 글이면 true. 신고 주소가 피드 쪽으로 갈린다. */
  feed?: boolean;
}

export default function ReportPostButton({
  postId,
  feed = false,
}: ReportPostButtonProps) {
  const requireLogin = useRequireLogin();
  const report = useReportPost(postId, feed);
  const submitLock = useSubmitLock();
  const { showAlert } = useAlert();
  const scrollRef = useRef<ScrollView>(null);

  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | ''>('');
  const [details, setDetails] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [detailsFocused, setDetailsFocused] = useState(false);
  const [cramped, setCramped] = useState(false);

  // 작은 화면에서 이모지 키보드를 열면 입력칸이 거의 안 보인다. 그동안만 버튼 줄을 접는다.
  useEffect(() => {
    if (!open) return;
    const show = Keyboard.addListener('keyboardDidShow', e =>
      setCramped(e.endCoordinates.screenY < CRAMPED_HEIGHT),
    );
    const hide = Keyboard.addListener('keyboardDidHide', () =>
      setCramped(false),
    );
    return () => {
      show.remove();
      hide.remove();
      setCramped(false);
    };
  }, [open]);

  const canSubmit =
    canSubmitReport(reason, details) && !submitLock.isSubmitting;

  const handleOpen = () =>
    requireLogin('report', () => {
      setReason('');
      setDetails('');
      setSubmitted(false);
      setOpen(true);
    });

  // 접수 중에 닫으면 결과를 못 보고 같은 신고를 다시 보내게 되므로 막는다.
  const handleClose = () => {
    if (!submitLock.isSubmitting) setOpen(false);
  };

  // 상세 내용은 맨 아래에 있어, 키보드로 창이 줄어들면 다시 보이게 끝까지 내린다.
  const keepDetailsVisible = () => {
    if (!detailsFocused) return;
    // 창 높이가 실제로 바뀐 다음에 내려야 끝까지 간다.
    setTimeout(
      () => scrollRef.current?.scrollToEnd({ animated: false }),
      100,
    );
  };

  const handleSubmit = () => {
    if (!reason || !canSubmitReport(reason, details)) return;
    return submitLock.runExclusive(async () => {
      try {
        await report.mutateAsync({ reason, details });
        setSubmitted(true);
      } catch (e) {
        showAlert({
          title: '신고를 접수하지 못했어요',
          message: getBackendErrorMessage(e),
          buttons: retryButtons(() => void handleSubmit()),
        });
      }
    });
  };

  const footer = submitted ? (
    <Touch
      style={[styles.footerButton, styles.footerSubmit]}
      onPress={() => setOpen(false)}
      accessibilityRole="button"
    >
      <Text style={styles.footerSubmitText}>확인</Text>
    </Touch>
  ) : (
    <View style={styles.footerRow}>
      <Touch
        style={[
          styles.footerButton,
          styles.footerCancel,
          submitLock.isSubmitting && styles.footerDisabled,
        ]}
        onPress={handleClose}
        disabled={submitLock.isSubmitting}
        accessibilityRole="button"
      >
        <Text style={styles.footerCancelText}>취소</Text>
      </Touch>
      <Touch
        style={[
          styles.footerButton,
          styles.footerSubmit,
          !canSubmit && styles.footerSubmitDisabled,
        ]}
        onPress={handleSubmit}
        disabled={!canSubmit}
        accessibilityRole="button"
        accessibilityState={{
          disabled: !canSubmit,
          busy: submitLock.isSubmitting,
        }}
      >
        {submitLock.isSubmitting && (
          <Spinner color={'#4B5563'} trackColor={'#D1D5DB'} />
        )}
        <Text
          style={[
            styles.footerSubmitText,
            !canSubmit && styles.footerSubmitTextDisabled,
          ]}
        >
          {submitLock.isSubmitting ? '접수 중…' : '신고 접수'}
        </Text>
      </Touch>
    </View>
  );

  return (
    <>
      <Touch
        style={styles.trigger}
        onPress={handleOpen}
        accessibilityRole="button"
        accessibilityLabel={feed ? '여행기 신고' : '게시글 신고'}
      >
        <Flag size={normalize(22)} color={'#1A1A1A'} strokeWidth={2} />
      </Touch>

      <PopupModal
        visible={open}
        // 접수한 뒤에는 "신고를 접수했어요"가 제목을 대신한다.
        title={submitted ? undefined : feed ? '여행기 신고' : '게시글 신고'}
        titleSize="small"
        accessibilityLabel="신고 완료"
        compactHeader
        onClose={handleClose}
        avoidKeyboard
        footerDivider
        footer={cramped && !submitted ? null : footer}
      >
        {submitted ? (
          <View style={styles.done}>
            <CheckCircle2
              size={normalize(40)}
              color={'#15803D'}
              strokeWidth={1.8}
            />
            <Text style={styles.doneTitle}>신고를 접수했어요</Text>
            <Text style={styles.doneText}>
              신고 내용은 검토를 위해 저장되었어요.
            </Text>
          </View>
        ) : (
          <EdgeScrollView
            ref={scrollRef}
            hideBottomEdge
            onLayout={keepDetailsVisible}
            onContentSizeChange={keepDetailsVisible}
            contentContainerStyle={styles.form}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.intro}>
              {'문제가 되는 내용을 알려 주세요.\n신고 사유를 선택해 주세요.'}
            </Text>

            <View accessibilityRole="radiogroup">
              {REPORT_REASONS.map(item => {
                const selected = reason === item.value;
                return (
                  <Touch
                    key={item.value}
                    style={styles.reasonItem}
                    onPress={() => setReason(item.value)}
                    disabled={submitLock.isSubmitting}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    accessibilityHint={item.description}
                  >
                    <View
                      style={[styles.radio, selected && styles.radioSelected]}
                    />
                    <Text
                      style={[
                        styles.reasonLabel,
                        selected && styles.reasonLabelSelected,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Touch>
                );
              })}
            </View>

            <Text style={styles.detailsLabel}>
              상세 내용{' '}
              <Text style={styles.detailsHint}>
                {reason === 'OTHER' ? '(기타는 필수)' : '(선택)'}
              </Text>
            </Text>
            <TextInput
              style={[
                styles.detailsInput,
                detailsFocused && styles.detailsInputFocused,
              ]}
              value={details}
              onChangeText={setDetails}
              onFocus={() => setDetailsFocused(true)}
              onBlur={() => setDetailsFocused(false)}
              maxLength={REPORT_DETAILS_MAX_LENGTH}
              editable={!submitLock.isSubmitting}
              multiline
              placeholder="신고 내용을 자세히 알려 주세요."
              placeholderTextColor={'#646B78'}
              accessibilityLabel="신고 상세 내용"
            />
          </EdgeScrollView>
        )}
      </PopupModal>
    </>
  );
}
