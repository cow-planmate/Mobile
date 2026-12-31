import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, StatusBar, Share } from 'react-native';
import Touch from '../../../components/ui/Touch';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import CalendarIcon from 'lucide-react-native/dist/esm/icons/calendar';
import ChevronDown from 'lucide-react-native/dist/esm/icons/chevron-down';
import ChevronUp from 'lucide-react-native/dist/esm/icons/chevron-up';
import Copy from 'lucide-react-native/dist/esm/icons/copy';
import MapPin from 'lucide-react-native/dist/esm/icons/map-pin';
import Share2 from 'lucide-react-native/dist/esm/icons/share-2';
import ThumbsDown from 'lucide-react-native/dist/esm/icons/thumbs-down';
import ThumbsUp from 'lucide-react-native/dist/esm/icons/thumbs-up';
import { buildWebUrl } from '../../../utils/webUrl';
import { normalize } from '../../../utils/normalize';
import {
  getBackendErrorMessage,
  getResourceLoadError,
} from '../../../utils/errorHandler';
import { useAuthStore } from '../../../store/useAuthStore';
import { useRequireLogin } from '../../../hooks/useRequireLogin';
import { useAlert } from '../../../contexts/AlertContext';
import { CalendarModal } from '../../../components/common';
import BackTopBar from '../../../components/common/BackTopBar';
import { FeedStackParamList } from '../../../navigation/types';
import {
  usePost,
  useReactToPost,
  useForkItinerary,
  useSimilarFeedPosts,
  useDeletePost,
} from '../hooks/queries';
import { formatDuration } from '../services/communityApi';
import { canForkItinerary } from '../utils/itineraryToPlan';
import { useKeyboardVisible } from '../../../hooks/useKeyboardVisible';
import { useTextScale } from '../../../utils/textScale';
import { Spinner } from '../../../components/common/LoadingSpinner';
import { useSubmitLock } from '../../../hooks/useSubmitLock';
import { resolveAvatarUrl } from '../utils/avatar';
import PostContentView from '../components/PostContentView';
import CommentSection from '../components/CommentSection';
import UserAvatar from '../components/UserAvatar';
import FallbackImage from '../../../components/common/FallbackImage';
import PublicProfileModal from '../components/PublicProfileModal';
import ReportPostButton from '../components/ReportPostButton';
import SendMessageButton from '../../social/components/SendMessageButton';
import DetailLoadFailure from '../components/DetailLoadFailure';
import { Collapsible } from '../../../components/ui';
import {
  DetailBodySkeleton,
  DetailSkeleton,
} from '../components/CommunitySkeletons';
import { ReactionType } from '../types';
import { ScheduleTimeline } from '../../itinerary/components/PlanScheduleList';
import PlaceDetailSheet, {
  type PlaceDetailTarget,
} from '../../itinerary/components/PlaceDetailSheet';
import {
  ALL_DAYS,
  countPlaces,
  itineraryEntries,
} from '../utils/itineraryEntries';
import { styles, COLORS } from './FeedDetailScreen.styles';
import { retryButtons } from '../../../utils/retryButtons';

type FeedDetailRoute = RouteProp<FeedStackParamList, 'FeedDetail'>;

export default function FeedDetailScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const route = useRoute<FeedDetailRoute>();
  const { showAlert } = useAlert();

  const postId = route.params?.postId;
  const user = useAuthStore(state => state.user);
  const requireLogin = useRequireLogin();
  const isKeyboardVisible = useKeyboardVisible();
  const isLargeText = useTextScale() > 1;

  const [isAuthorProfileVisible, setAuthorProfileVisible] = useState(false);
  const [selectedDay, setSelectedDay] = useState(0);
  const [isScheduleOpen, setScheduleOpen] = useState(true);
  const [isDateModalVisible, setDateModalVisible] = useState(false);
  const [placeDetail, setPlaceDetail] = useState<PlaceDetailTarget | null>(
    null,
  );

  const {
    data: post,
    isLoading,
    isPlaceholderData,
    isError,
    error,
    refetch,
    isFetching,
  } = usePost(postId, true, true);
  const react = useReactToPost(postId ?? '', true);
  const deletePost = useDeletePost(true);
  const fork = useForkItinerary(postId ?? '');
  const isAuthor = !!post && user?.userId === post.userId;

  const days = useMemo(() => post?.itinerary?.days ?? [], [post]);
  const totalPlaces = useMemo(() => countPlaces(days), [days]);
  const entries = useMemo(
    () => itineraryEntries(days, selectedDay),
    [days, selectedDay],
  );
  const isForkable = canForkItinerary(post?.itinerary);

  const similarRegion = post?.location ?? post?.region ?? undefined;
  const { data: similarPosts = [] } = useSimilarFeedPosts(
    similarRegion,
    postId,
  );
  const reactionLock = useSubmitLock();

  const handleReact = (type: ReactionType) =>
    requireLogin('react', () =>
      reactionLock.runExclusive(async () => {
        try {
          await react.mutateAsync(type);
        } catch (error) {
          showAlert({
            title: '반응을 남기지 못했어요',
            message: getBackendErrorMessage(error),
            buttons: retryButtons(() => void handleReact(type)),
          });
        }
      }),
    );

  const forkLock = useSubmitLock();
  const isForking = fork.isPending || forkLock.isSubmitting;

  const handleForkPress = () =>
    requireLogin('fork', () => setDateModalVisible(true));

  const handleForkConfirm = ({ startDate }: { startDate: Date }) =>
    forkLock.runExclusive(async () => {
      setDateModalVisible(false);
      if (!post?.itinerary) return;

      try {
        const { planId, adjustedBlocks } = await fork.mutateAsync({
          itinerary: post.itinerary,
          startDate,
          title: post.title,
        });

        showAlert({
          title: '내 일정으로 가져왔어요',
          message:
            adjustedBlocks > 0
              ? `시간이 겹치는 장소 ${adjustedBlocks}곳은 뒤로 밀어 정리했어요.`
              : undefined,
          buttons: [
            { text: '닫기', style: 'cancel' },
            {
              text: '일정 보기',
              onPress: () =>
                navigation.navigate('ItineraryEditor', {
                  planId: String(planId),
                }),
            },
          ],
        });
      } catch (error) {
        showAlert({
          title: '일정을 가져오지 못했어요',
          message: getBackendErrorMessage(error),
          buttons: retryButtons(() =>
            void handleForkConfirm({ startDate }),
          ),
        });
      }
    });

  const deleteNow = async () => {
    if (!post) return;
    try {
      await deletePost.mutateAsync(post.id);
      navigation.goBack();
    } catch (deleteError) {
      showAlert({
        title: '여행기를 삭제하지 못했어요',
        message: getBackendErrorMessage(deleteError),
        buttons: retryButtons(() => void deleteNow()),
      });
    }
  };

  const handleDeletePost = () => {
    if (!post) return;
    showAlert({
      title: '여행기를 삭제할까요?',
      message: '되돌릴 수 없어요.',
      buttons: [
        { text: '취소', style: 'cancel' },
        {
          text: '삭제',
          style: 'destructive',
          onPress: () => void deleteNow(),
        },
      ],
    });
  };

  // 웹은 주소창을 복사하지만 앱에는 주소창이 없다. 웹 상세 주소를 만들어
  // 기기 공유 시트에 넘긴다 — 받는 쪽이 앱을 안 깔았어도 열린다.
  const handleShare = async () => {
    if (!post) return;
    try {
      await Share.share({
        message: `[PlanMate] ${post.title}
${buildWebUrl(`travel/${post.id}`)}`,
      });
    } catch (shareError) {
      console.error('Share failed:', shareError);
    }
  };

  const renderTopBar = (right?: React.ReactNode) => (
    <BackTopBar
      title="여행기"
      onBack={() => navigation.goBack()}
      right={right}
      safeTop
    />
  );

  if (isLoading) {
    return (
      <View style={styles.container}>
        {renderTopBar()}
        <DetailSkeleton label="여행기를 불러오는 중" />
      </View>
    );
  }

  // 응답은 왔지만 글이 비어 있으면 지워진 글로 본다.
  const failure = getResourceLoadError(
    isError ? error : { response: { status: 404 } },
    '여행기',
  );
  // 이미 받아 둔 글은 새로 확인하다 연결이 끊겨도 가리지 않는다.
  if (!post || (isError && !failure.canRetry)) {
    return (
      <View style={styles.container}>
        {renderTopBar()}
        <DetailLoadFailure
          failure={failure}
          isFetching={isFetching}
          onRetry={() => refetch()}
          onBack={() => navigation.goBack()}
        />
      </View>
    );
  }

  // 작성 화면이 빈 본문을 제목으로 채운다(content.trim() || title.trim()).
  // 그대로 그리면 제목 바로 아래에 같은 문장이 한 번 더 적힌다.
  const bodyText = (post.contentText ?? '').trim();
  const hasBody = bodyText.length > 0 && bodyText !== post.title.trim();

  const renderReactions = () => (
    <View style={styles.reactionRow}>
      <Touch
        accessibilityRole="button"
        style={[
          styles.reactionButton,
          post.myReaction === 'like' && styles.reactionButtonActive,
        ]}
        onPress={() => handleReact('like')}
        disabled={react.isPending || reactionLock.isSubmitting}
        accessibilityState={{
          selected: post.myReaction === 'like',
          disabled: react.isPending || reactionLock.isSubmitting,
        }}
      >
        <ThumbsUp
          size={normalize(14)}
          color={post.myReaction === 'like' ? '#1344FF' : COLORS.textSecondary}
        />
        <Text
          style={[
            styles.reactionText,
            post.myReaction === 'like' && styles.reactionTextActive,
          ]}
        >
          추천 {post.likes.toLocaleString()}
        </Text>
      </Touch>

      <Touch
        accessibilityRole="button"
        style={[
          styles.reactionButton,
          post.myReaction === 'dislike' && styles.reactionButtonActiveDislike,
        ]}
        onPress={() => handleReact('dislike')}
        disabled={react.isPending || reactionLock.isSubmitting}
        accessibilityState={{
          selected: post.myReaction === 'dislike',
          disabled: react.isPending || reactionLock.isSubmitting,
        }}
      >
        <ThumbsDown
          size={normalize(14)}
          color={
            post.myReaction === 'dislike' ? COLORS.text : COLORS.textSecondary
          }
        />
        <Text
          style={[
            styles.reactionText,
            post.myReaction === 'dislike' && styles.reactionTextActiveDislike,
          ]}
        >
          비추천 {post.dislikes}
        </Text>
      </Touch>

      {/* 글자를 키우면 셋이 한 줄에 들어가지 않아 공유는 아이콘만 남긴다. */}
      <Touch
        style={[styles.shareButton, isLargeText && styles.shareButtonCompact]}
        onPress={handleShare}
        accessibilityRole="button"
        accessibilityLabel="여행기 공유"
      >
        <Share2
          size={normalize(isLargeText ? 18 : 14)}
          color={COLORS.textSecondary}
        />
        {!isLargeText && <Text style={styles.reactionText}>공유</Text>}
      </Touch>
    </View>
  );

  const durationLabel = formatDuration(post.durationDays);
  const regionLabel = post.location ?? post.region;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={'#FFFFFF'} />
      {renderTopBar(
        !isAuthor && (
          <View style={styles.topBarActions}>
            <SendMessageButton target={post} />
            <ReportPostButton postId={post.id} feed />
          </View>
        ),
      )}

      <ScrollView
        showsVerticalScrollIndicator={false}
        // 키보드가 열려 있어도 댓글 보내기가 한 번에 눌리게 한다.
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollBody}
      >
        <View style={[styles.band, styles.bandUnderTopBar]} />

        <View style={styles.block}>
          {/* 큰 사진을 머리에 얹으면 제목과 여행 정보가 첫 화면 밖으로 밀린다.
            사진은 목록과 아래 장소 줄에서 이미 보이므로 여기서는 글로만 열다. */}
          <View style={styles.header}>
            <Text style={styles.title}>{post.title}</Text>

            <View style={styles.metaRow}>
              <Touch
                accessibilityRole="button"
                accessibilityLabel={`${post.author} 프로필 보기`}
                style={styles.authorTouchable}
                onPress={() =>
                  requireLogin('profile', () => setAuthorProfileVisible(true))
                }
                hitSlop={6}
              >
                <UserAvatar
                  name={post.author}
                  imageUrl={resolveAvatarUrl(
                    post.authorImage,
                    post.authorAvatarHash,
                  )}
                  size={normalize(28)}
                />
                <Text style={styles.metaAuthor}>{post.author}</Text>
              </Touch>
              {!!regionLabel && (
                <View style={[styles.chip, styles.chipRegion]}>
                  <MapPin
                    size={normalize(13)}
                    color={COLORS.primary}
                    strokeWidth={2}
                  />
                  <Text style={styles.chipRegionText}>{regionLabel}</Text>
                </View>
              )}
              {!!durationLabel && (
                <View style={[styles.chip, styles.chipDuration]}>
                  <CalendarIcon
                    size={normalize(13)}
                    color="#4B5563"
                    strokeWidth={2}
                  />
                  <Text style={styles.chipDurationText}>{durationLabel}</Text>
                </View>
              )}
            </View>

            <Text style={styles.metaText}>
              {post.createdAt} · 조회 {post.views.toLocaleString()} · 가져감{' '}
              {post.forks ?? 0}
            </Text>

            {(post.tags ?? []).length > 0 && (
              <Text style={styles.tagLine}>
                {(post.tags ?? []).map(tag => `#${tag}`).join('  ')}
              </Text>
            )}

            {isAuthor && (
              <View style={styles.authorActions}>
                <Touch
                  style={styles.authorActionButton}
                  onPress={() =>
                    navigation.navigate('FeedCreate', {
                      postId: String(post.id),
                    })
                  }
                  accessibilityRole="button"
                  accessibilityLabel="여행기 수정"
                >
                  <Text style={styles.authorActionText}>수정</Text>
                </Touch>
                <Touch
                  style={[
                    styles.authorActionButton,
                    styles.authorActionDanger,
                    deletePost.isPending && styles.authorActionBusy,
                  ]}
                  onPress={handleDeletePost}
                  disabled={deletePost.isPending}
                  accessibilityRole="button"
                  accessibilityLabel="여행기 삭제"
                  accessibilityState={{ disabled: deletePost.isPending }}
                >
                  <Text
                    style={[
                      styles.authorActionText,
                      styles.authorActionDangerText,
                    ]}
                  >
                    삭제
                  </Text>
                </Touch>
              </View>
            )}
          </View>
        </View>

        {isPlaceholderData ? (
          <>
            <View style={styles.band} />
            <View style={styles.block}>
              <DetailBodySkeleton label="여행기를 불러오는 중" />
            </View>
          </>
        ) : (
          <Animated.View
            entering={FadeIn.duration(150)}
            style={styles.loadedBody}
          >
            {hasBody && (
              <>
                <View style={styles.band} />
                <View style={styles.block}>
                  <View style={styles.body}>
                    <PostContentView
                      content={post.content}
                      contentText={post.contentText}
                    />
                  </View>
                </View>
              </>
            )}

            {days.length > 0 && (
              <>
                <View style={styles.band} />
                <View style={[styles.block, styles.section]}>
                  <Touch
                    style={styles.sectionHeader}
                    onPress={() => setScheduleOpen(!isScheduleOpen)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: isScheduleOpen }}
                  >
                    <View style={styles.sectionTitleGroup}>
                      <Text style={styles.sectionTitle}>상세 일정</Text>
                      <Text style={styles.sectionSubtitle}>
                        총 {totalPlaces}개의 장소
                      </Text>
                    </View>
                    {isScheduleOpen ? (
                      <ChevronUp
                        size={normalize(18)}
                        color={COLORS.textSecondary}
                      />
                    ) : (
                      <ChevronDown
                        size={normalize(18)}
                        color={COLORS.textSecondary}
                      />
                    )}
                  </Touch>

                  <Collapsible open={isScheduleOpen}>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.dayTabs}
                    >
                      {/* 며칠짜리인지, 흐름이 어떤지는 하루씩 봐서는 안 잡힌다. */}
                      {days.length > 1 && (
                        <Touch
                          accessibilityRole="tab"
                          accessibilityState={{
                            selected: selectedDay === ALL_DAYS,
                          }}
                          style={[
                            styles.dayTab,
                            selectedDay === ALL_DAYS && styles.dayTabActive,
                          ]}
                          onPress={() => setSelectedDay(ALL_DAYS)}
                        >
                          <Text
                            style={[
                              styles.dayTabText,
                              selectedDay === ALL_DAYS &&
                                styles.dayTabTextActive,
                            ]}
                          >
                            전체
                          </Text>
                        </Touch>
                      )}
                      {days.map((day, index) => {
                        const isActive = selectedDay === index;
                        return (
                          <Touch
                            accessibilityRole="tab"
                            accessibilityState={{ selected: isActive }}
                            key={day.day ?? index}
                            style={[
                              styles.dayTab,
                              isActive && styles.dayTabActive,
                            ]}
                            onPress={() => setSelectedDay(index)}
                          >
                            <Text
                              style={[
                                styles.dayTabText,
                                isActive && styles.dayTabTextActive,
                              ]}
                            >
                              {day.day ?? index + 1}일차
                            </Text>
                          </Touch>
                        );
                      })}
                    </ScrollView>

                    <ScheduleTimeline
                      entries={entries}
                      emptyText="이 날에는 등록된 장소가 없어요"
                      onShowDetail={entry => {
                        if (!entry.contentId) return;
                        setPlaceDetail({
                          contentId: entry.contentId,
                          name: entry.name,
                          address: entry.subtitle,
                        });
                      }}
                      // 전체를 고르면 마지막 줄이 마지막 날의 끝이라 '하루'로 닫을 수 없다.
                      endLabel={
                        selectedDay === ALL_DAYS ? undefined : '하루 끝'
                      }
                    />
                  </Collapsible>
                </View>
              </>
            )}

            <View style={styles.band} />
            <View style={[styles.block, styles.actionCard]}>
              {/* 가져가기는 가장 중요한 동작이라 여기 두지 않고 화면 아래에 고정한다. */}
              {renderReactions()}
            </View>

            <View style={styles.band} />

            <View
              style={[
                styles.block,
                similarPosts.length === 0 && styles.blockFill,
              ]}
            >
              <CommentSection
                postId={post.id}
                commentCount={post.comments}
                feed
              />
            </View>

            {similarPosts.length > 0 && (
              <>
                <View style={styles.band} />

                <View style={[styles.block, styles.blockFill]}>
                  <Text style={styles.similarHeading}>
                    {regionLabel}의 다른 여행기
                  </Text>
                  <Text style={styles.similarSubtitle}>
                    추천이 많은 순으로 보여드려요
                  </Text>
                  {similarPosts.map(item => (
                    <Touch
                      key={item.id}
                      style={styles.similarRow}
                      onPress={() =>
                        // push면 여행기를 타고 넘어갈 때마다 스택이 쌓인다.
                        navigation.replace('FeedDetail', {
                          postId: String(item.id),
                        })
                      }
                      accessibilityRole="button"
                      accessibilityLabel={item.title}
                    >
                      <FallbackImage
                        uri={item.image}
                        style={styles.similarThumb}
                        fallback={
                          <View
                            style={[
                              styles.similarThumb,
                              styles.similarThumbEmpty,
                            ]}
                          >
                            <MapPin
                              size={normalize(16)}
                              color={COLORS.borderStrong}
                              strokeWidth={1.8}
                            />
                          </View>
                        }
                      />
                      <View style={styles.similarBody}>
                        <Text style={styles.similarTitle} numberOfLines={2}>
                          {item.title}
                        </Text>
                        <Text style={styles.similarMeta} numberOfLines={1}>
                          {[formatDuration(item.durationDays), item.author]
                            .filter(Boolean)
                            .join(' · ')}
                        </Text>
                        <Text style={styles.similarCounts}>
                          추천 {item.likes} · 가져감 {item.forks ?? 0}
                        </Text>
                      </View>
                    </Touch>
                  ))}
                </View>
              </>
            )}
          </Animated.View>
        )}
      </ScrollView>
      {/* 가져갈 일정이 없으면 버튼을 두지 않고, 댓글을 쓰는 동안에는 접는다. */}
      {isForkable && !isKeyboardVisible && (
        <View style={styles.footer}>
          <Touch
            big
            style={[styles.forkButton, isForking && styles.forkButtonDisabled]}
            onPress={handleForkPress}
            disabled={isForking}
            accessibilityRole="button"
            accessibilityState={{ disabled: isForking, busy: isForking }}
          >
            {isForking ? (
              <Spinner color="#4B5563" trackColor="#D1D5DB" />
            ) : (
              <Copy size={normalize(18)} color={COLORS.white} />
            )}
            <Text
              style={[
                styles.forkButtonText,
                isForking && styles.forkButtonTextOff,
              ]}
            >
              {isForking ? '가져오는 중…' : '내 일정으로 가져가기'}
            </Text>
          </Touch>
        </View>
      )}

      <PublicProfileModal
        visible={isAuthorProfileVisible}
        onClose={() => setAuthorProfileVisible(false)}
        userId={post.userId ?? null}
        fallbackName={post.author}
        fallbackImageUrl={post.authorImage}
        avatarHash={post.authorAvatarHash}
      />

      <PlaceDetailSheet
        visible={!!placeDetail}
        contentId={placeDetail?.contentId ?? null}
        fallbackName={placeDetail?.name}
        fallbackAddress={placeDetail?.address}
        onClose={() => setPlaceDetail(null)}
      />

      <CalendarModal
        visible={isDateModalVisible}
        onClose={() => setDateModalVisible(false)}
        onConfirm={handleForkConfirm}
        fixedDays={days.length || undefined}
        doneLabel="이 날짜로 가져가기"
      />
    </View>
  );
}
