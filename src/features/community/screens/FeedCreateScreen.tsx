import React, { useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { Image } from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAlert } from '../../../contexts/AlertContext';
import { useUserProfile } from '../../../hooks/useUserProfile';
import { resolveApiUrl } from '../../../utils/apiUrl';
import {
  getBackendErrorMessage,
  getDisplayErrorMessage,
  NETWORK_ERROR_MESSAGE,
} from '../../../utils/errorHandler';
import { FeedStackParamList } from '../../../navigation/types';
import { useWritingDraft } from '../hooks/useWritingDraft';
import { useCreatePost, usePost, useUpdatePost } from '../hooks/queries';
import { asBlocks, blocksToText, textToBlocks } from '../utils/blocks';
import { blocksToHtml, htmlToBlocks } from '../utils/richText';
import { useSubmitLock } from '../../../hooks/useSubmitLock';
import { useUnsavedChangesPrompt } from '../../../hooks/useUnsavedChangesPrompt';
import { buildFeedUpdatePayload } from '../utils/feedPostPayload';
import { collectImageUrls, createBodyImageTracker } from '../utils/bodyImages';
import {
  buildFeedPlanSnapshot,
  CompletePlanResponse,
  FeedPlanSnapshot,
} from '../utils/planToItinerary';
import {
  deleteCommunityImage,
  uploadCommunityImage,
} from '../services/communityApi';
import {
  buildFeedImageUploadFile,
  FeedImageUploadFile,
} from '../utils/feedImage';
import { FeedCreateScreenView } from './FeedCreateScreen.view';
import { retryButtons } from '../../../utils/retryButtons';

type FeedCreateRoute = RouteProp<FeedStackParamList, 'FeedCreate'>;

/** 편집기는 열리면서 빈 문단을 넣는 등 HTML을 다듬는다. 내용이 같은지 견줄 모양으로 바꾼다. */
const comparableHtml = (html: string) => blocksToHtml(htmlToBlocks(html));

/** 표기가 2027.01.02와 2027-01-02로 섞여 와서 숫자만 견준다. 날짜가 없으면 0이다. */
const dateOrder = (date?: string) =>
  Number((date ?? '').replace(/\D/g, '').slice(0, 8));

export default function FeedCreateScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<FeedStackParamList>>();
  const route = useRoute<FeedCreateRoute>();
  const { showAlert } = useAlert();
  const {
    data: profile,
    isLoading: isProfileLoading,
    isError: isProfileFailed,
    isPending: isProfilePending,
    isPaused: isProfilePaused,
    refetch: refetchProfile,
  } = useUserProfile();
  // 인터넷이 없으면 요청이 실패로 끝나지 않고 멈춰 있다.
  const isProfileError =
    isProfileFailed || (isProfilePending && isProfilePaused);
  const createPost = useCreatePost();
  const postId = route.params?.postId;
  const isEditMode = !!postId;
  const existingPost = usePost(postId, true);
  const updatePost = useUpdatePost(Number(postId ?? 0), true);

  const [snapshot, setSnapshot] = useState<FeedPlanSnapshot | null>(null);
  const [loadingPlanId, setLoadingPlanId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  /**
   * 일정을 붙이지 않았을 때 직접 적는 지역.
   *
   * 서버는 여행기에 지역을 요구한다. 일정을 붙이면 거기서 따오지만, 안 붙이면
   * 따올 데가 없어 사람에게 물어야 한다.
   */
  const [region, setRegion] = useState('');
  // 편집기는 HTML로 주고받는다. 서버에 보낼 때 richText.ts로 블록으로 옮긴다.
  const [contentHtml, setContentHtml] = useState('');
  // 수정 모드는 기존 글을 다 읽은 뒤에야 편집기를 띄운다. 그래야 initialContent가 맞다.
  const [initialHtml, setInitialHtml] = useState<string | null>(
    isEditMode ? null : '',
  );
  // 편집기는 처음 받은 내용만 그린다. 내용을 통째로 갈 때는 새로 띄운다.
  const [editorKey, setEditorKey] = useState(0);
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const initialForm = useRef({ title: '', content: '', thumbnailUrl: '' });
  const [includeMemo, setIncludeMemo] = useState(false);
  const [thumbnailFile, setThumbnailFile] =
    useState<FeedImageUploadFile | null>(null);

  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [isRegionModalOpen, setIsRegionModalOpen] = useState(false);
  /**
   * 일정을 붙이지 않았을 때의 여행 일수.
   *
   * 서버는 여행기에 1일 이상을 요구한다. 일정을 붙이면 날짜 수에서 나오지만,
   * 안 붙이면 셀 것이 없어 사람에게 묻는다. 대부분 하루짜리라 1로 시작한다.
   */
  const [dayCount, setDayCount] = useState(1);
  const [planSearch, setPlanSearch] = useState('');

  const hydratedPostId = useRef<string | undefined>(undefined);
  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // 본문 사진은 넣는 순간 서버에 올라간다. 등록하지 않고 나가면 여기서 지운다.
  const bodyImages = useMemo(
    () => createBodyImageTracker(deleteCommunityImage),
    [],
  );
  const handleBodyImageUploaded = (url: string) => {
    if (isMountedRef.current) {
      bodyImages.track(url);
    } else {
      // 올리는 사이 화면을 떠났다면 장부를 비운 뒤라 바로 지운다.
      void deleteCommunityImage(url).catch(() => undefined);
    }
  };

  useEffect(() => {
    const post = existingPost.data;
    if (!post || post.category !== 'feed') return;
    if (hydratedPostId.current === postId) return;

    hydratedPostId.current = postId;
    const html = blocksToHtml(
      asBlocks(post.content) ?? textToBlocks(post.contentText),
    );
    initialForm.current = {
      title: post.title,
      content: html,
      thumbnailUrl: post.image ?? '',
    };
    setTitle(post.title);
    setContentHtml(html);
    setInitialHtml(html);
    setThumbnailUrl(post.image ?? '');
  }, [existingPost.data, postId]);

  const isHydrating = isEditMode && hydratedPostId.current !== postId;

  const ownedPlans = useMemo(
    () =>
      // 최근 일정부터. 날짜를 모르는 일정은 맨 아래에 둔다.
      (profile?.myPlans ?? [])
        .filter(plan => !plan.isShared)
        .sort((a, b) => dateOrder(b.startDate) - dateOrder(a.startDate)),
    [profile?.myPlans],
  );

  const filteredPlans = useMemo(() => {
    if (!planSearch.trim()) return ownedPlans;
    const q = planSearch.toLowerCase();
    return ownedPlans.filter(
      plan =>
        (plan.planName ?? '').toLowerCase().includes(q) ||
        ((plan as any).destination ?? '').toLowerCase().includes(q),
    );
  }, [ownedPlans, planSearch]);

  const previewDays =
    snapshot?.itinerary.days ?? existingPost.data?.itinerary?.days ?? [];
  // 고른 일정의 일수에서 그대로 나오는 값이라 사용자가 고칠 수 없다.
  // 미리보기 카드 헤더에 알약으로 붙여 "가져온 값"임을 자리로 드러낸다.
  const durationLabel =
    previewDays.length > 1
      ? `${previewDays.length - 1}박 ${previewDays.length}일`
      : '당일치기';

  // 웹처럼 여행지와 기간을 늘 보여 준다. 일정을 붙였으면 거기서 따온 값을
  // 그대로 비추고, 안 붙였으면 사람이 고른 값을 쓴다.
  const destinationLabel = snapshot?.destinationName ?? region;
  const travelDays = previewDays.length > 0 ? previewDays.length : dayCount;
  const travelNights = Math.max(0, travelDays - 1);

  const handleSelectPlan = async (planId: string) => {
    setLoadingPlanId(planId);
    try {
      const { data } = await axios.get<CompletePlanResponse>(
        resolveApiUrl(`/api/plan/${planId}/complete`),
      );
      const nextSnapshot = buildFeedPlanSnapshot(data);
      setSnapshot(nextSnapshot);
      setTitle(current => current || nextSnapshot.planName);
      setThumbnailUrl(current => current || nextSnapshot.thumbnailUrl || '');
    } catch (error) {
      showAlert({
        title: '일정을 불러오지 못했어요',
        message: getDisplayErrorMessage(error, NETWORK_ERROR_MESSAGE),
        buttons: [
          { text: '닫기', style: 'cancel' },
          { text: '다시 시도', onPress: () => void handleSelectPlan(planId) },
        ],
      });
    } finally {
      setLoadingPlanId(null);
    }
  };

  const { isSubmitting, runExclusive } = useSubmitLock();

  const handleSelectThumbnail = async () => {
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
      });
      if (!isMountedRef.current || result.didCancel) return;
      if (result.errorCode) {
        throw new Error(result.errorMessage || '이미지를 선택하지 못했어요.');
      }

      const selected = buildFeedImageUploadFile(result.assets?.[0]);
      if ('error' in selected) {
        showAlert({
          title: '이 사진은 쓸 수 없어요',
          message: selected.error,
        });
        return;
      }
      setThumbnailFile(selected.file);
    } catch (error) {
      if (!isMountedRef.current) return;
      showAlert({
        title: '사진을 불러오지 못했어요',
        message: getBackendErrorMessage(error),
      });
    }
  };

  const isContentChanged = useMemo(
    () =>
      contentHtml !== initialForm.current.content &&
      comparableHtml(contentHtml) !==
        comparableHtml(initialForm.current.content),
    [contentHtml],
  );
  const hasUnsavedChanges =
    title !== initialForm.current.title ||
    isContentChanged ||
    thumbnailUrl !== initialForm.current.thumbnailUrl ||
    thumbnailFile !== null ||
    snapshot !== null ||
    region !== '' ||
    dayCount !== 1 ||
    includeMemo;

  const { restoredAt, endDraft, forgetRestored } = useWritingDraft({
    kind: 'feed',
    enabled: !isEditMode,
    draft: hasUnsavedChanges
      ? {
          title,
          region,
          dayCount,
          contentHtml,
          thumbnailUrl,
          thumbnailFile,
          snapshot,
          includeMemo,
        }
      : null,
    onRestore: saved => {
      setTitle(saved.title);
      setRegion(saved.region);
      setDayCount(saved.dayCount);
      setContentHtml(saved.contentHtml);
      setInitialHtml(saved.contentHtml);
      setEditorKey(current => current + 1);
      setThumbnailUrl(saved.thumbnailUrl);
      setThumbnailFile(saved.thumbnailFile);
      setSnapshot(saved.snapshot);
      setIncludeMemo(saved.includeMemo);
      // 앞서 올려 둔 본문 사진도 등록하지 않으면 지울 수 있게 장부에 다시 적는다.
      collectImageUrls(htmlToBlocks(saved.contentHtml)).forEach(url =>
        bodyImages.track(url),
      );
      // 고른 사진은 임시 파일이라 그사이 지워졌을 수 있다. 없으면 고르지 않은 것으로 둔다.
      const savedFile = saved.thumbnailFile;
      if (savedFile) {
        Image.getSize(savedFile.uri).catch(() => {
          setThumbnailFile(current => (current === savedFile ? null : current));
        });
      }
    },
  });

  const handleStartNew = () => {
    forgetRestored();
    bodyImages.discardAll();
    setTitle('');
    setRegion('');
    setDayCount(1);
    setContentHtml('');
    setInitialHtml('');
    setEditorKey(current => current + 1);
    setThumbnailUrl('');
    setThumbnailFile(null);
    setSnapshot(null);
    setIncludeMemo(false);
  };

  const { allowLeave } = useUnsavedChangesPrompt({
    hasUnsavedChanges,
    title: '여행기 쓰기를 그만둘까요?',
    onLeave: () => {
      endDraft();
      bodyImages.discardAll();
    },
  });

  // 서버는 여행기에 지역을 요구한다. 일정을 붙였으면 거기서 따오고, 아니면
  // 직접 적은 것을 쓴다.
  const regionToSend = snapshot?.destinationName ?? region.trim();

  const handleSubmit = () =>
    runExclusive(async () => {
      // 일정은 붙여도 되고 안 붙여도 된다. 다녀온 이야기만 적고 싶은 사람에게
      // 일정부터 고르라고 하면 쓸 자리가 없다.
      const canEdit = isEditMode && existingPost.data?.category === 'feed';
      if (!title.trim() || (!isEditMode && !regionToSend)) return;
      if (isEditMode && !canEdit) {
        showAlert({
          title: '수정할 수 없는 여행기예요',
        });
        return;
      }

      const contentBlocks = htmlToBlocks(contentHtml);
      const contentText = blocksToText(contentBlocks).trim() || title.trim();
      // 메모를 안 내보내기로 했으면 스냅샷에서 털어낸다. 서버가 받은 대로 저장하므로
      // 여기서 빼지 않으면 가져가는 사람에게 그대로 복사된다.
      const itineraryToSend = snapshot
        ? includeMemo
          ? snapshot.itinerary
          : {
              ...snapshot.itinerary,
              days: snapshot.itinerary.days.map(day => ({
                ...day,
                items: day.items.map(({ memo: _memo, ...item }) => item),
              })),
            }
        : null;

      let uploadedThumbnailUrl: string | null = null;
      try {
        const resolvedThumbnailUrl = thumbnailFile
          ? await uploadCommunityImage(thumbnailFile)
          : thumbnailUrl.trim() || null;
        if (thumbnailFile) {
          uploadedThumbnailUrl = resolvedThumbnailUrl;
          if (!isMountedRef.current) {
            if (uploadedThumbnailUrl) {
              void deleteCommunityImage(uploadedThumbnailUrl).catch(
                () => undefined,
              );
            }
            return;
          }
        }

        const created = isEditMode
          ? await updatePost.mutateAsync(
              buildFeedUpdatePayload({
                title,
                contentBlocks,
                contentText,
                thumbnailUrl: resolvedThumbnailUrl ?? '',
              }),
            )
          : await createPost.mutateAsync({
              category: 'feed',
              title: title.trim(),
              content: contentBlocks,
              contentText,
              thumbnailUrl: resolvedThumbnailUrl,
              region: regionToSend,
              location: regionToSend,
              durationDays: snapshot?.itinerary.days.length ?? dayCount,
              // 일정을 붙이지 않았으면 일정에서만 나오는 것들은 비운다.
              ...(snapshot
                ? { itinerary: itineraryToSend, sourcePlanId: snapshot.planId }
                : {}),
            });
        allowLeave();
        bodyImages.commit(collectImageUrls(contentBlocks));
        setThumbnailFile(null);
        // 수정은 상세 화면에서 진입하므로 되돌아가면 된다. replace 하면
        // 같은 여행기 상세가 스택에 두 번 쌓여 뒤로가기가 한 번 헛돈다.
        if (isEditMode || created?.id == null) {
          navigation.goBack();
        } else {
          navigation.replace('FeedDetail', { postId: String(created.id) });
        }
      } catch (error) {
        if (uploadedThumbnailUrl) {
          void deleteCommunityImage(uploadedThumbnailUrl).catch(
            () => undefined,
          );
        }
        if (!isMountedRef.current) return;
        showAlert({
          title: isEditMode
            ? '여행기를 수정하지 못했어요'
            : '여행기를 등록하지 못했어요',
          message: getBackendErrorMessage(error),
          buttons: retryButtons(() => void handleSubmit()),
        });
      }
    });

  // 발행 단추가 잠기는 조건. 세 자리(모양·비활성·스크린리더)가 같은 값을 봐야 한다.
  // 일정은 붙이지 않아도 되므로 제목과 지역만 있으면 열어 둔다.
  const isSubmitBlocked =
    !title.trim() ||
    (!isEditMode && !regionToSend) ||
    (isEditMode && existingPost.data?.category !== 'feed') ||
    createPost.isPending ||
    updatePost.isPending ||
    isSubmitting;

  // 버튼이 왜 눌리지 않는지 바로 위에 적는다.
  const needsTitle = !title.trim();
  const needsRegion = !isEditMode && !regionToSend;
  const missingHint =
    isEditMode && !existingPost.data
      ? null
      : needsTitle && needsRegion
      ? '제목을 적고 여행지를 골라 주세요'
      : needsTitle
      ? '제목을 적어 주세요'
      : needsRegion
      ? '여행지를 골라 주세요'
      : null;

  return (
    <FeedCreateScreenView
      isEditMode={isEditMode}
      onBack={() => navigation.goBack()}
      title={title}
      onChangeTitle={setTitle}
      isHydrating={isHydrating}
      thumbnailFile={thumbnailFile}
      thumbnailUrl={thumbnailUrl}
      onSelectThumbnail={handleSelectThumbnail}
      isSubmitting={isSubmitting}
      ownedPlans={ownedPlans}
      isPlanModalOpen={isPlanModalOpen}
      onOpenPlanModal={() => setIsPlanModalOpen(true)}
      onClosePlanModal={() => setIsPlanModalOpen(false)}
      isExistingPostLoading={existingPost.isLoading}
      isExistingPostError={
        (existingPost.isError && !existingPost.data) ||
        (existingPost.data && existingPost.data.category !== 'feed')
      }
      isProfileLoading={isProfileLoading}
      isProfileError={isProfileError}
      onRefetchProfile={() => refetchProfile()}
      onRefetchPost={() => existingPost.refetch()}
      destinationLabel={destinationLabel}
      snapshot={snapshot}
      onOpenRegionModal={() => setIsRegionModalOpen(true)}
      isRegionModalOpen={isRegionModalOpen}
      onCloseRegionModal={() => setIsRegionModalOpen(false)}
      region={region}
      onSelectRegion={location => setRegion(location)}
      travelDays={travelDays}
      travelNights={travelNights}
      onDecreaseDay={() => setDayCount(current => Math.max(1, current - 1))}
      onIncreaseDay={() => setDayCount(current => Math.min(30, current + 1))}
      includeMemo={includeMemo}
      onToggleIncludeMemo={() => setIncludeMemo(current => !current)}
      onRemoveSnapshot={() => {
        setSnapshot(null);
        setIncludeMemo(false);
      }}
      durationLabel={durationLabel}
      previewDays={previewDays}
      initialHtml={initialHtml}
      onChangeContentHtml={setContentHtml}
      editorKey={editorKey}
      draftSavedAt={restoredAt}
      onStartNew={handleStartNew}
      onBodyImageUploaded={handleBodyImageUploaded}
      planSearch={planSearch}
      onChangePlanSearch={setPlanSearch}
      filteredPlans={filteredPlans}
      loadingPlanId={loadingPlanId}
      onSelectPlan={async planId => {
        await handleSelectPlan(planId);
        setIsPlanModalOpen(false);
      }}
      isSubmitBlocked={isSubmitBlocked}
      missingHint={missingHint}
      onSubmit={handleSubmit}
      isPendingSubmit={createPost.isPending || updatePost.isPending}
    />
  );
}
