import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import Touch from '../../../components/ui/Touch';
import { Spinner } from '../../../components/common/LoadingSpinner';
import Check from 'lucide-react-native/dist/esm/icons/check';
import ImagePlus from 'lucide-react-native/dist/esm/icons/image-plus';
import Search from 'lucide-react-native/dist/esm/icons/search';
import Copy from 'lucide-react-native/dist/esm/icons/copy';
import X from 'lucide-react-native/dist/esm/icons/x';
import BackTopBar from '../../../components/common/BackTopBar';
import FallbackImage from '../../../components/common/FallbackImage';
import PopupModal from '../../../components/common/PopupModal';
import SearchLocationModal from '../../../components/common/SearchLocationModal';
import { EdgeScrollView, EmptyState } from '../../../components/ui';
import WritingDraftNotice from '../components/WritingDraftNotice';
import FeedEditor from '../components/FeedEditor';
import FeedEditorToolbar, {
  type FeedEditorToolbarProps,
} from '../components/FeedEditorToolbar';
import { POST_TITLE_MAX_LENGTH } from '../constants/board';
import { useKeyboardVisible } from '../../../hooks/useKeyboardVisible';
import { useTextScale } from '../../../utils/textScale';
import { normalize } from '../../../utils/normalize';
import { keepWords } from '../../../utils/keepWords';
import { styles } from './FeedCreateScreen.styles';
import { FeedPlanSnapshot } from '../utils/planToItinerary';
import { FeedImageUploadFile } from '../utils/feedImage';
import { ProfilePlan } from '../../../hooks/useUserProfile';

export interface FeedCreateScreenViewProps {
  isEditMode: boolean;
  onBack: () => void;
  title: string;
  onChangeTitle: (title: string) => void;
  isHydrating: boolean;
  thumbnailFile: FeedImageUploadFile | null;
  thumbnailUrl: string;
  onSelectThumbnail: () => void;
  isSubmitting: boolean;
  ownedPlans: ProfilePlan[];
  isPlanModalOpen: boolean;
  onOpenPlanModal: () => void;
  onClosePlanModal: () => void;
  isExistingPostLoading?: boolean;
  isExistingPostError?: boolean;
  isProfileLoading: boolean;
  isProfileError: boolean;
  onRefetchProfile: () => void;
  onRefetchPost: () => void;
  destinationLabel: string;
  snapshot: FeedPlanSnapshot | null;
  onOpenRegionModal: () => void;
  isRegionModalOpen: boolean;
  onCloseRegionModal: () => void;
  region: string;
  onSelectRegion: (location: string) => void;
  travelDays: number;
  travelNights: number;
  onDecreaseDay: () => void;
  onIncreaseDay: () => void;
  includeMemo: boolean;
  onToggleIncludeMemo: () => void;
  onRemoveSnapshot: () => void;
  durationLabel: string;
  previewDays: any[];
  initialHtml: string | null;
  onChangeContentHtml: (html: string) => void;
  /** 값이 바뀌면 편집기를 새 내용으로 다시 띄운다. */
  editorKey?: number;
  /** 불러온 여행기를 저장했던 때. 불러온 것이 없으면 null. */
  draftSavedAt?: number | null;
  onStartNew?: () => void;
  onBodyImageUploaded: (url: string) => void;
  planSearch: string;
  onChangePlanSearch: (search: string) => void;
  filteredPlans: ProfilePlan[];
  loadingPlanId: string | null;
  onSelectPlan: (planId: string) => void;
  isSubmitBlocked: boolean;
  /** 등록하려면 더 채워야 하는 것. 버튼 위에 적는다. */
  missingHint?: string | null;
  onSubmit: () => void;
  isPendingSubmit: boolean;
}

/** 칸 안에서 무엇을 못 불러왔는지 알리고 바로 다시 받게 한다. */
const LoadFailNotice = ({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) => (
  <View style={styles.failNotice} accessibilityRole="alert">
    <Text style={styles.failNoticeText}>{message}</Text>
    <Touch
      style={styles.failNoticeButton}
      onPress={onRetry}
      accessibilityRole="button"
      accessibilityLabel="다시 시도"
    >
      <Text style={styles.failNoticeButtonText}>다시 시도</Text>
    </Touch>
  </View>
);

export function FeedCreateScreenView({
  isEditMode,
  onBack,
  title,
  onChangeTitle,
  isHydrating,
  thumbnailFile,
  thumbnailUrl,
  onSelectThumbnail,
  isSubmitting,
  ownedPlans,
  onOpenPlanModal,
  onClosePlanModal,
  isPlanModalOpen,
  isExistingPostLoading,
  isExistingPostError,
  isProfileLoading,
  isProfileError,
  onRefetchProfile,
  onRefetchPost,
  destinationLabel,
  snapshot,
  onOpenRegionModal,
  isRegionModalOpen,
  onCloseRegionModal,
  region,
  onSelectRegion,
  travelDays,
  travelNights,
  onDecreaseDay,
  onIncreaseDay,
  includeMemo,
  onToggleIncludeMemo,
  onRemoveSnapshot,
  durationLabel,
  previewDays,
  initialHtml,
  onChangeContentHtml,
  editorKey,
  draftSavedAt = null,
  onStartNew,
  onBodyImageUploaded,
  planSearch,
  onChangePlanSearch,
  filteredPlans,
  loadingPlanId,
  onSelectPlan,
  isSubmitBlocked,
  missingHint,
  onSubmit,
  isPendingSubmit,
}: FeedCreateScreenViewProps) {
  const textScale = useTextScale();
  const isKeyboardVisible = useKeyboardVisible();
  const [editorToolbar, setEditorToolbar] =
    useState<FeedEditorToolbarProps | null>(null);
  const [planSearchFocused, setPlanSearchFocused] = useState(false);
  const photoUri = thumbnailFile?.uri || thumbnailUrl;
  const canImportPlan = !isEditMode && ownedPlans.length > 0;
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <BackTopBar
        title={isEditMode ? '여행기 수정' : '여행기 쓰기'}
        onBack={onBack}
        safeTop
      />

      <ScrollView
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
      >
        {draftSavedAt !== null && onStartNew && (
          <WritingDraftNotice
            kind="feed"
            savedAt={draftSavedAt}
            disabled={isSubmitting}
            onStartNew={onStartNew}
          />
        )}
        <View style={styles.group}>
          <Text style={styles.section}>기본 정보</Text>
          <View style={styles.fieldLabelRow}>
            <Text style={styles.fieldLabel}>제목</Text>
            <Text style={styles.requiredMark}>*</Text>
          </View>
          <TextInput
            value={title}
            // 길면 옆으로 밀리지 않고 줄이 바뀌어야 끝까지 읽힌다. 제목은 한 줄 글이라
            // 엔터는 줄바꿈 대신 입력을 마치는 키로 쓰고, 붙여넣은 줄바꿈도 공백으로 바꾼다.
            onChangeText={text =>
              onChangeTitle(text.replace(/\s*[\r\n]+\s*/g, ' '))
            }
            style={[styles.input, styles.titleInput]}
            placeholder={
              isHydrating
                ? '기존 내용을 불러오는 중…'
                : '예: 서울 3박 4일 완벽 여행 코스'
            }
            placeholderTextColor={'#6B7280'}
            editable={!isHydrating}
            maxLength={POST_TITLE_MAX_LENGTH}
            multiline
            submitBehavior="blurAndSubmit"
            returnKeyType="done"
            accessibilityLabel="여행기 제목"
          />

          <Text style={styles.label}>대표 사진</Text>
          <View style={styles.photoRow}>
            {!!photoUri && (
              <FallbackImage
                uri={photoUri}
                style={styles.photoPreview}
                fallback={<View style={styles.photoPreview} />}
                accessible
                accessibilityLabel="고른 대표 사진"
              />
            )}
            <Touch
              style={styles.imageSelectButton}
              onPress={onSelectThumbnail}
              disabled={isHydrating || isSubmitting}
              accessibilityRole="button"
              accessibilityLabel="대표 사진 선택"
            >
              <ImagePlus size={normalize(18)} color={'#4B5563'} />
              <Text style={styles.imageSelectText}>
                {photoUri ? '사진 다시 선택' : '기기에서 사진 선택'}
              </Text>
            </Touch>
          </View>
        </View>

        {/* 수정할 때는 바꿀 여행 정보가 없다. 불러오는 중이거나 실패했을 때만 알린다. */}
        {(!isEditMode || isExistingPostLoading || isExistingPostError) && (
          <View style={styles.group}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.section}>여행 정보</Text>
              {canImportPlan && (
                <Touch
                  style={styles.importPlanButton}
                  onPress={onOpenPlanModal}
                  accessibilityRole="button"
                  accessibilityLabel="내 일정 가져오기"
                >
                  <Copy size={normalize(14)} color={'#1344FF'} />
                  <Text style={styles.importPlanButtonText}>
                    내 일정 가져오기
                  </Text>
                </Touch>
              )}
            </View>

            {isEditMode && isExistingPostLoading ? (
              <Spinner color={'#1344FF'} />
            ) : isEditMode && isExistingPostError ? (
              <LoadFailNotice
                message="여행기를 불러오지 못했어요"
                onRetry={onRefetchPost}
              />
            ) : isEditMode ? null : isProfileLoading ? (
              <Spinner color={'#1344FF'} />
            ) : isProfileError ? (
              <LoadFailNotice
                message="내 일정을 불러오지 못했어요"
                onRetry={onRefetchProfile}
              />
            ) : ownedPlans.length === 0 ? (
              <Text style={styles.emptyText}>
                발행할 내 일정이 없어요. 일정 없이 글만 올려도 돼요.
              </Text>
            ) : null}

            {/* 일정을 붙이면 여행지와 기간은 거기서 따온다. 그때는 읽기만 한다. */}
            {!isEditMode && (
              <>
                <View style={styles.fieldLabelRow}>
                  <Text style={styles.fieldLabel}>여행지 선택</Text>
                  <Text style={styles.requiredMark}>*</Text>
                </View>
                <Touch
                  style={styles.underlineField}
                  onPress={onOpenRegionModal}
                  disabled={!!snapshot}
                  accessibilityRole="button"
                  accessibilityLabel="여행지 선택"
                  accessibilityState={{ disabled: !!snapshot }}
                >
                  <Text
                    style={[
                      styles.underlineValue,
                      !destinationLabel && styles.underlinePlaceholder,
                    ]}
                    numberOfLines={1}
                  >
                    {destinationLabel || '어디로 여행을 다녀오셨나요?'}
                  </Text>
                  {!snapshot && <Search size={normalize(20)} color={'#6B7280'} />}
                </Touch>

                <View style={styles.fieldLabelRow}>
                  <Text style={styles.fieldLabel}>여행 기간</Text>
                  <Text style={styles.requiredMark}>*</Text>
                </View>
                <View style={styles.durationRow}>
                  <View style={styles.dayCountRow}>
                    <Touch
                      style={styles.dayCountButton}
                      onPress={onDecreaseDay}
                      disabled={!!snapshot}
                      accessibilityRole="button"
                      accessibilityLabel="기간 줄이기"
                      accessibilityState={{ disabled: !!snapshot }}
                    >
                      <Text style={styles.dayCountButtonText}>−</Text>
                    </Touch>
                    <Text style={styles.dayCountValue}>{travelDays}일</Text>
                    <Touch
                      style={styles.dayCountButton}
                      onPress={onIncreaseDay}
                      disabled={!!snapshot}
                      accessibilityRole="button"
                      accessibilityLabel="기간 늘리기"
                      accessibilityState={{ disabled: !!snapshot }}
                    >
                      <Text style={styles.dayCountButtonText}>+</Text>
                    </Touch>
                  </View>
                  <Text style={styles.durationBadgeText}>
                    {travelNights === 0
                      ? '당일치기'
                      : `${travelNights}박 ${travelDays}일`}
                  </Text>
                </View>
                <Text style={styles.fieldHint}>
                  며칠인지만 정하면 몇 박인지 계산해 드려요.
                </Text>
              </>
            )}
          </View>
        )}

        <View style={styles.group}>
          <Text style={styles.section}>상세 일정</Text>
          {/* 공개할 일정이 있을 때만 묻는다. 수정할 때는 일정을 다시 보내지 않아 묻지 않는다. */}
          {!isEditMode && previewDays.length > 0 && (
            <Touch
              style={styles.memoRow}
              onPress={onToggleIncludeMemo}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: includeMemo }}
              accessibilityLabel="일정의 개인 메모도 함께 공개"
            >
              <View style={[styles.memoBox, includeMemo && styles.memoBoxOn]}>
                {includeMemo && <Check size={normalize(12)} color={'#FFFFFF'} />}
              </View>
              <View style={styles.memoTextWrap}>
                <Text style={styles.memoLabel}>일정의 개인 메모도 함께 공개</Text>
                <Text style={styles.memoHint}>
                  {keepWords('켜면 일정에 적은 메모가 여행기에 보여요')}
                </Text>
              </View>
            </Touch>
          )}

          {snapshot && (
            <View style={styles.selectedPlanCard}>
              <View style={styles.selectedPlanInfo}>
                <Text style={styles.selectedPlanName} numberOfLines={1}>
                  {snapshot.planName}
                </Text>
                <Text style={styles.selectedPlanMeta}>
                  {snapshot.destinationName} · {snapshot.itinerary.days.length}
                  일 일정
                </Text>
              </View>
              <Touch
                style={styles.changePlanButton}
                onPress={onOpenPlanModal}
                accessibilityRole="button"
                accessibilityLabel="일정 변경"
              >
                <Text style={styles.changePlanButtonText}>변경</Text>
              </Touch>
              {/* 붙이지 않아도 되는 것이므로 뺄 자리도 있어야 한다. */}
              <Touch
                style={styles.changePlanButton}
                onPress={onRemoveSnapshot}
                accessibilityRole="button"
                accessibilityLabel="일정 빼기"
              >
                <Text style={styles.changePlanButtonText}>빼기</Text>
              </Touch>
            </View>
          )}

          {previewDays.length > 0 ? (
            <View style={styles.itineraryPreview}>
              {/* 수정 중에는 여행 기간 칸이 없어 기간을 여기서 알린다. */}
              {isEditMode && (
                <Text style={styles.durationBadgeText}>{durationLabel}</Text>
              )}
              {previewDays.map(day => (
                <View key={day.day} style={styles.previewDay}>
                  <View style={styles.previewDayLabel}>
                    <Text style={styles.previewDayText}>{day.day}일차</Text>
                  </View>
                  <View style={styles.previewPlaces}>
                    {day.items.slice(0, 3).map((item: any, idx: number) => (
                      <View
                        key={`${day.day}-${item.time}-${item.place}-${idx}`}
                        style={styles.previewRow}
                      >
                        <Text style={[styles.previewTime, { width: normalize(40) * textScale }]}>{item.time}</Text>
                        <Text style={styles.previewPlace} numberOfLines={1}>
                          {item.place}
                        </Text>
                      </View>
                    ))}
                    {day.items.length > 3 && (
                      <Text style={styles.previewMore}>
                        외 {day.items.length - 3}곳
                      </Text>
                    )}
                    {day.items.length === 0 && (
                      <Text style={styles.previewMore}>
                        등록한 장소가 없어요.
                      </Text>
                    )}
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.scheduleEmpty}>
              <Text style={styles.scheduleEmptyTitle}>아직 일정이 없어요</Text>
              {canImportPlan && (
                <>
                  <Text style={styles.scheduleEmptySub}>
                    {keepWords('가져오면 여행지와 기간도 함께 채워져요')}
                  </Text>
                  <Touch
                    style={[styles.importPlanButton, styles.scheduleEmptyButton]}
                    onPress={onOpenPlanModal}
                    accessibilityRole="button"
                    accessibilityLabel="상세 일정에 내 일정 가져오기"
                  >
                    <Copy size={normalize(14)} color={'#1344FF'} />
                    <Text style={styles.importPlanButtonText}>
                      내 일정 가져오기
                    </Text>
                  </Touch>
                </>
              )}
            </View>
          )}
        </View>

        <View style={styles.group}>
          {initialHtml === null ? (
            <>
              <Text style={styles.section}>여행 후기</Text>
              <Spinner color={'#1344FF'} />
            </>
          ) : (
            <FeedEditor
              key={editorKey}
              heading={<Text style={styles.section}>여행 후기</Text>}
              onToolbarChange={setEditorToolbar}
              initialHtml={initialHtml}
              editable={!isHydrating}
              placeholder="여행에서 만난 풍경과 이야기를 적어보세요…"
              onChangeHtml={onChangeContentHtml}
              onImageUploaded={onBodyImageUploaded}
            />
          )}
        </View>
      </ScrollView>

      {/* 지역 선택 모달 */}
      <SearchLocationModal
        visible={isRegionModalOpen}
        onClose={onCloseRegionModal}
        currentValue={region}
        onSelect={onSelectRegion}
        onDone={onCloseRegionModal}
        doneAction="last"
      />

      {/* 내 일정 선택 모달 */}
      <PopupModal
        visible={isPlanModalOpen}
        title="내 일정 선택"
        titleSize="small"
        compactHeader
        accessibilityLabel="내 일정 선택"
        onClose={onClosePlanModal}
        avoidKeyboard
        footer={null}
      >
        <View
          style={[styles.searchBar, planSearchFocused && styles.searchBarActive]}
        >
          <Search size={normalize(17)} color={'#6B7280'} />
          <TextInput
            value={planSearch}
            onChangeText={onChangePlanSearch}
            onFocus={() => setPlanSearchFocused(true)}
            onBlur={() => setPlanSearchFocused(false)}
            placeholder="일정 이름 검색"
            placeholderTextColor={'#6B7280'}
            returnKeyType="search"
            style={styles.searchInput}
          />
          {planSearch.length > 0 && (
            <Touch
              accessibilityRole="button"
              accessibilityLabel="검색어 지우기"
              onPress={() => onChangePlanSearch('')}
              hitSlop={6}
            >
              <X size={normalize(14)} color={'#6B7280'} />
            </Touch>
          )}
        </View>

        <EdgeScrollView
          frameStyle={styles.modalList}
          contentContainerStyle={styles.modalListContent}
          keyboardShouldPersistTaps="handled"
        >
          {isProfileLoading ? (
            <Spinner
              color={'#1344FF'}
              style={{ marginVertical: normalize(24) }}
            />
          ) : filteredPlans.length === 0 ? (
            <EmptyState
              plain
              title={
                planSearch
                  ? '검색 결과가 없어요'
                  : '가져올 수 있는 일정이 없어요'
              }
              description={
                planSearch ? '다른 이름으로 다시 찾아보세요.' : undefined
              }
              style={styles.planListEmpty}
            />
          ) : (
            filteredPlans.map(plan => {
              const selected = snapshot?.planId === plan.planId;
              const isLoading = loadingPlanId === plan.planId;
              return (
                <Touch
                  accessibilityRole="radio"
                  accessibilityState={{
                    selected,
                    busy: isLoading,
                    disabled: loadingPlanId !== null,
                  }}
                  key={plan.planId}
                  style={[styles.planCard, selected && styles.planCardSelected]}
                  onPress={() => onSelectPlan(plan.planId)}
                  disabled={loadingPlanId !== null}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.planName}>{plan.planName}</Text>
                    <Text style={styles.planDate}>
                      {plan.startDate ?? '일정 날짜 없음'}
                    </Text>
                  </View>
                  {isLoading ? (
                    <Spinner color={'#1344FF'} />
                  ) : selected ? (
                    <Check size={20} color={'#1344FF'} />
                  ) : null}
                </Touch>
              );
            })
          )}
        </EdgeScrollView>
      </PopupModal>

      {editorToolbar && <FeedEditorToolbar {...editorToolbar} />}
      {!isKeyboardVisible && (
        <View style={styles.footer}>
          {missingHint ? (
            <Text style={styles.footerHint}>{missingHint}</Text>
          ) : null}
          <Touch
            big
            style={[
              styles.submitButton,
              isSubmitBlocked && styles.submitDisabled,
            ]}
            onPress={onSubmit}
            disabled={isSubmitBlocked}
            accessibilityRole="button"
            accessibilityLabel={isEditMode ? '수정 완료' : '여행기 등록하기'}
            accessibilityState={{
              disabled: isSubmitBlocked,
              busy: isPendingSubmit,
            }}
          >
            {isPendingSubmit && <Spinner color="#4B5563" />}
            <Text
              style={[styles.submitText, isSubmitBlocked && styles.submitTextOff]}
            >
              {isPendingSubmit
                ? isEditMode
                  ? '수정 중…'
                  : '등록 중…'
                : isEditMode
                ? '수정 완료'
                : '여행기 등록하기'}
            </Text>
          </Touch>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
