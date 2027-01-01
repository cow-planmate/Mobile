import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StatusBar,
  TextInput,
  BackHandler,
  Linking,
} from 'react-native';
import Touch from '../../../components/ui/Touch';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { showToastAfterClose } from '../../../utils/toast';
import PopupModal from '../../../components/common/PopupModal';
import EdgeScrollView from '../../../components/ui/EdgeScrollView';
import { useNavigation } from '@react-navigation/native';
import { INITIAL_TAB } from '../../../navigation/types';
import { useAlert } from '../../../contexts/AlertContext';
import { ShareModal } from '../../../components/common';
import MenuModal from '../components/MenuModal';
import ProfileOfflineNotice from '../components/ProfileOfflineNotice';
import ProfileSkeleton from '../components/ProfileSkeleton';
import {
  ProfileStoriesSkeleton,
  ProfileTravelSkeleton,
} from '../components/ProfileTabSkeletons';
import UpdatePasswordModal from '../components/UpdatePasswordModal';
import UpdateThemeModal from '../components/UpdateThemeModal';
import UpdateValueModal from '../components/UpdateValueModal';
import BackTopBar from '../../../components/common/BackTopBar';
import BottomInsetFiller from '../../../components/common/BottomInsetFiller';
import axios from 'axios';
import { useQueryClient } from '@tanstack/react-query';
import { resolveApiUrl } from '../../../utils/apiUrl';
import {
  PLAN_NAME_MAX_LENGTH,
  deletePlans,
  leaveAsEditor,
} from '../../../api/trips';
import { invalidatePlanCaches } from '../../../hooks/planCache';

import User from 'lucide-react-native/dist/esm/icons/user';
import Camera from 'lucide-react-native/dist/esm/icons/camera';
import ImageIcon from 'lucide-react-native/dist/esm/icons/image';
import Lock from 'lucide-react-native/dist/esm/icons/lock';
import Check from 'lucide-react-native/dist/esm/icons/check';
import ChevronLeft from 'lucide-react-native/dist/esm/icons/chevron-left';
import Settings from 'lucide-react-native/dist/esm/icons/settings';
import BookOpen from 'lucide-react-native/dist/esm/icons/book-open';
import ThumbsUp from 'lucide-react-native/dist/esm/icons/thumbs-up';
import MessageSquare from 'lucide-react-native/dist/esm/icons/message-square';
import Landmark from 'lucide-react-native/dist/esm/icons/landmark';
import BedDouble from 'lucide-react-native/dist/esm/icons/bed-double';
import Utensils from 'lucide-react-native/dist/esm/icons/utensils';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import MoreVertical from 'lucide-react-native/dist/esm/icons/ellipsis-vertical';
import PenLine from 'lucide-react-native/dist/esm/icons/pen-line';
import Share2 from 'lucide-react-native/dist/esm/icons/share-2';
import Trash2Icon from 'lucide-react-native/dist/esm/icons/trash-2';
import Type from 'lucide-react-native/dist/esm/icons/type';
import UserMinus from 'lucide-react-native/dist/esm/icons/user-minus';
import ChecklistSheet from '../../itinerary/components/checklist/ChecklistSheet';
import { useChecklist } from '../../itinerary/hooks/useChecklistQueries';
import gravatarUrl from '../../../utils/gravatarUrl';
import { resolveAvatarUrl } from '../../community/utils/avatar';
import FallbackImage from '../../../components/common/FallbackImage';
import { EmptyState, UnderlineTabs } from '../../../components/ui';
import { Spinner } from '../../../components/common/LoadingSpinner';
import { normalize } from '../../../utils/normalize';
import {
  ProfileMenuCard,
  ProfileMenuRow,
  ProfileSwitchRow,
} from '../components/ProfileMenu';
import ProfileScheduleCard from '../components/ProfileScheduleCard';
import PrivacyPolicyModal from '../components/PrivacyPolicyModal';
import FeedbackModal from '../components/FeedbackModal';
import TextSizeModal from '../components/TextSizeModal';
import { TEXT_SIZE_LABELS, getTextSize } from '../../../utils/textSize';
import { allSettledWithConcurrency } from '../../../utils/concurrency';
import { toPlanDate } from '../utils/planDate';
import {
  getPastRail,
  getPlanPeriodShort,
  getTravelDay,
  getTripDuration,
  getUpcomingRail,
} from '../utils/planRow';
import { groupPreferredThemes } from '../utils/profileTaste';
import {
  USER_PROFILE_QUERY_KEY,
  UserProfile,
  ProfilePlan,
} from '../../../hooks/useUserProfile';
import DatePicker from 'react-native-date-picker';
import {
  formatBirthdate,
  toBirthdateString,
  parseBirthdate,
} from '../../../utils/birthdate';
import {
  ACTIVITY_TABS,
  ActivityTab,
  ProfileActivityList,
} from '../components/ProfileActivitySections';
import { verifyNicknameAvailable } from '../../../api/auth';
import { getDisplayErrorMessage } from '../../../utils/errorHandler';
import { useSubmitLock } from '../../../hooks/useSubmitLock';
import { useNotificationPermission } from '../../../hooks/useNotificationPermission';
import {
  NICKNAME_MAX_LENGTH,
  getNicknameLengthError,
} from '../../../utils/nickname';
import { styles } from './ProfileScreen.styles';
import { FIXED_SLOT_TEXT_SCALE } from '../../../utils/textScale';
import appPackage from '../../../../package.json';

const LEAVE_EDITOR_CONCURRENCY = 4;
const APP_VERSION = appPackage.version;

/** 내 취향 줄 앞에 붙는 아이콘. 취향 갈래 이름으로 찾는다. */
const TASTE_ICONS: Record<string, typeof Landmark> = {
  관광지: Landmark,
  숙소: BedDouble,
  식당: Utensils,
};

/**
 * 마이페이지는 한 화면(home)에 프로필·일정·활동·취향을 쌓고, 일정 전체·활동 목록·
 * 설정(계정·도움·회원탈퇴)은 같은 화면 안의 하위 페이지로 연다. 하위 페이지에서 뒤로 가면
 * 먼저 home으로 돌아온다.
 */
type ProfilePage = 'home' | 'trips' | 'activity' | 'settings';
type TripTab = 'upcoming' | 'past';

interface PlanItem {
  planId: string;
  planName: string;
  startDate?: string;
  endDate?: string;
  isShared?: boolean;
}

export const PLAN_MENU_OPTIONS = [
  { label: '제목 바꾸기', action: 'rename', icon: Type },
  { label: '수정하기', action: 'edit', icon: PenLine },
  { label: '공유 및 초대', action: 'share', icon: Share2 },
  {
    label: '삭제하기',
    action: 'delete',
    icon: Trash2Icon,
    isDestructive: true,
  },
];

const PHOTO_MENU_OPTIONS = [
  { label: '갤러리에서 사진 고르기', action: 'pick', icon: ImageIcon },
  {
    label: '현재 사진 삭제',
    action: 'delete',
    icon: Trash2Icon,
    isDestructive: true,
  },
];

export const SHARED_PLAN_MENU_OPTIONS = [
  { label: '수정하기', action: 'edit', icon: PenLine },
  { label: '공유 및 초대', action: 'share', icon: Share2 },
  {
    label: '편집 권한 포기하기',
    action: 'leave',
    icon: UserMinus,
    isDestructive: true,
  },
];

/** 고른 것은 검정 동그라미에 흰 체크로 표시한다. */
const CheckCircle = ({ checked }: { checked: boolean }) => (
  <View style={[styles.checkCircle, checked && styles.checkCircleOn]}>
    {checked && (
      <Check size={normalize(14)} color={'#FFFFFF'} strokeWidth={3} />
    )}
  </View>
);

/** 일정 선택 칸. */
function PlanCheckbox({
  planName,
  isSelected,
  onToggle,
}: {
  planName: string;
  isSelected: boolean;
  onToggle: () => void;
}) {
  return (
    <Touch
      onPress={onToggle}
      hitSlop={10}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: isSelected }}
      accessibilityLabel={`${planName} 선택`}
    >
      <CheckCircle checked={isSelected} />
    </Touch>
  );
}

/**
 * 예정된 일정 카드.
 *
 * 왼쪽 60px 상자에 D-day를 세우고 오른쪽에 내용을 둔다. 준비물은
 * 막대 하나로만 말한다 — 항목을 펼치면 이 화면의 주인공인 일정보다 커진다.
 */
const ItineraryCardItem = React.memo(function ItineraryCardItem({
  plan,
  onOpenMenu,
  navigation,
  isEditMode,
  isSelected,
  onSelectToggle,
  onOpenChecklist,
}: {
  plan: PlanItem;
  onOpenMenu: (plan: PlanItem) => void;
  navigation: any;
  isEditMode: boolean;
  isSelected: boolean;
  onSelectToggle: (planId: string) => void;
  onOpenChecklist: (plan: PlanItem) => void;
}) {
  const rail = getUpcomingRail(plan.startDate, plan.endDate);
  const isTraveling = getTravelDay(plan.startDate, plan.endDate) !== undefined;
  const period = getPlanPeriodShort(plan.startDate, plan.endDate);

  const { data: sharedChecklist } = useChecklist(plan.planId, 'shared', false);
  const { data: personalChecklist } = useChecklist(
    plan.planId,
    'personal',
    false,
  );
  const checklistItems = [
    ...(sharedChecklist ?? []),
    ...(personalChecklist ?? []),
  ];
  const completedCount = checklistItems.filter(item => item.isChecked).length;
  const progressPercent =
    checklistItems.length > 0
      ? Math.round((completedCount / checklistItems.length) * 100)
      : 0;

  const handleSelectToggle = () => onSelectToggle(plan.planId);

  const handleCardPress = () => {
    if (isEditMode) {
      handleSelectToggle();
    } else {
      navigation.navigate('ItineraryView', {
        planId: plan.planId,
        tripName: plan.planName,
      });
    }
  };

  return (
    <Touch
      onPress={handleCardPress}
      style={styles.planRow}
      accessibilityRole="button"
      accessibilityLabel={`${plan.planName}, ${rail.value}, ${period}`}
    >
      {isEditMode && (
        <PlanCheckbox
          planName={plan.planName}
          isSelected={isSelected}
          onToggle={handleSelectToggle}
        />
      )}

      <View style={styles.planRail}>
        <Text
          maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
          style={[
            styles.planRailValue,
            !plan.startDate && styles.planRailValueUndated,
            isTraveling && styles.planRailValueTraveling,
          ]}
        >
          {rail.value}
        </Text>
        {!!rail.caption && (
          <Text
            style={styles.planRailCaption}
            maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
          >
            {rail.caption}
          </Text>
        )}
      </View>

      <View style={styles.planBody}>
        <Text
          style={[
            styles.planOwnership,
            plan.isShared && styles.planOwnershipInvited,
          ]}
        >
          {plan.isShared ? '초대받은 일정' : '나의 일정'}
        </Text>
        <Text style={styles.planTitle} numberOfLines={1}>
          {plan.planName}
        </Text>
        <Text style={styles.planMeta} numberOfLines={1}>
          {period}
        </Text>

        <Touch
          style={styles.planChecklist}
          onPress={() => onOpenChecklist(plan)}
          disabled={isEditMode}
          hitSlop={{ top: 6, bottom: 10, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityState={{ disabled: isEditMode }}
          accessibilityLabel={
            checklistItems.length > 0
              ? `체크리스트 ${checklistItems.length}개 중 ${completedCount}개 완료, 눌러서 열기`
              : '체크리스트 열기'
          }
        >
          <Text style={styles.planChecklistLabel}>체크리스트</Text>
          {/* 이 화면은 체크리스트를 새로 부르지 않는다. 받아 둔 항목이 없으면 개수를 말하지 않는다. */}
          {checklistItems.length > 0 && (
            <>
              <View style={styles.planChecklistTrack}>
                <View
                  style={[
                    styles.planChecklistFill,
                    { width: `${progressPercent}%` },
                  ]}
                />
              </View>
              <Text style={styles.planChecklistCount}>
                {`${completedCount}/${checklistItems.length}`}
              </Text>
            </>
          )}
          <ChevronRight
            size={normalize(13)}
            color={'#646B78'}
            strokeWidth={2.4}
          />
        </Touch>
      </View>

      {!isEditMode && (
        <Touch
          onPress={() => onOpenMenu(plan)}
          style={styles.planRowMenu}
          accessibilityRole="button"
          accessibilityLabel={`${plan.planName} 메뉴 열기`}
        >
          <MoreVertical size={normalize(18)} color={'#646B78'} />
        </Touch>
      )}
    </Touch>
  );
});

/**
 * 지난 일정 카드.
 *
 * 같은 레일 자리에 D-day 대신 출발 날짜를 세운다. 끝난 여행에서 "며칠 지났나"는
 * 쓸모가 없고 "언제 갔나"가 궁금하다. 준비물도 다 차 있어 보여줄 이유가 없다.
 */
const PastPlanRow = React.memo(function PastPlanRow({
  plan,
  onOpenMenu,
  navigation,
  isEditMode,
  isSelected,
  onSelectToggle,
}: {
  plan: PlanItem;
  onOpenMenu: (plan: PlanItem) => void;
  navigation: any;
  isEditMode: boolean;
  isSelected: boolean;
  onSelectToggle: (planId: string) => void;
}) {
  const rail = getPastRail(plan.startDate);
  const duration = getTripDuration(plan.startDate, plan.endDate);

  const handleSelectToggle = () => onSelectToggle(plan.planId);

  const handlePress = () => {
    if (isEditMode) {
      handleSelectToggle();
    } else {
      navigation.navigate('ItineraryView', {
        planId: plan.planId,
        tripName: plan.planName,
      });
    }
  };

  return (
    <Touch
      onPress={handlePress}
      style={styles.planRow}
      accessibilityRole="button"
      accessibilityLabel={`${plan.planName}, ${rail.caption} ${rail.value}, ${duration}`}
    >
      {isEditMode && (
        <PlanCheckbox
          planName={plan.planName}
          isSelected={isSelected}
          onToggle={handleSelectToggle}
        />
      )}

      <View style={styles.planRail}>
        <Text
          style={[styles.planRailValue, styles.planRailValuePast]}
          maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
        >
          {rail.value}
        </Text>
        <Text
          style={styles.planRailCaption}
          maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
        >
          {rail.caption}
        </Text>
      </View>

      <View style={styles.planBody}>
        <Text
          style={[
            styles.planOwnership,
            plan.isShared && styles.planOwnershipInvited,
          ]}
        >
          {plan.isShared ? '초대받은 일정' : '나의 일정'}
        </Text>
        <Text style={styles.planTitle} numberOfLines={1}>
          {plan.planName}
        </Text>
        <Text style={styles.planMeta} numberOfLines={1}>
          {duration}
        </Text>
      </View>

      {!isEditMode && (
        <Touch
          onPress={() => onOpenMenu(plan)}
          style={styles.planRowMenu}
          accessibilityRole="button"
          accessibilityLabel={`${plan.planName} 메뉴 열기`}
        >
          <MoreVertical size={normalize(18)} color={'#646B78'} />
        </Touch>
      )}
    </Touch>
  );
});

interface ProfileScreenViewProps {
  loading: boolean;

  loadError?: boolean;
  onRetryLoad?: () => void;
  /** 처음 받는 프로필이 인터넷이 없어 멈춰 있을 때. */
  offline?: boolean;
  onRetryOffline?: () => void;
  user: any;
  isThemeModalVisible: boolean;
  setThemeModalVisible: (visible: boolean) => void;
  isPasswordModalVisible: boolean;
  setPasswordModalVisible: (visible: boolean) => void;
  handleUpdateNickname: (val: string) => Promise<void>;
  handleUpdateBirthdate: (val: string) => Promise<void>;
  handleUpdateGender: (val: string) => Promise<void>;
  onToggleProfilePublic?: () => void;
  isProfilePublicUpdating?: boolean;
  handleUpdateTheme: () => void;
  handleUpdatePassword: (cur: string, n: string) => void;
  handleResign: () => void;
  handleLogout?: () => void;

  onRenamePlan: (planId: string, newName: string) => Promise<void>;

  onChangeProfileImage: () => Promise<void>;

  onDeleteProfileImage: () => Promise<void>;
  isProfileImageUpdating: boolean;
  scrollToItinerary?: boolean;
}

export default function ProfileScreenView({
  loading,
  loadError,
  onRetryLoad,
  offline,
  onRetryOffline,
  user,
  isThemeModalVisible,
  setThemeModalVisible,
  isPasswordModalVisible,
  setPasswordModalVisible,
  handleUpdateNickname,
  handleUpdateBirthdate,
  handleUpdateGender,
  onToggleProfilePublic,
  isProfilePublicUpdating = false,
  handleUpdateTheme,
  handleUpdatePassword,
  handleResign,
  handleLogout,
  onRenamePlan,
  onChangeProfileImage,
  onDeleteProfileImage,
  isProfileImageUpdating,
  scrollToItinerary,
}: ProfileScreenViewProps) {
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const { showAlert } = useAlert();
  const isNotificationOn = useNotificationPermission();
  const textSize = getTextSize();
  const [isTextSizeVisible, setTextSizeVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [isPrivacyPolicyVisible, setPrivacyPolicyVisible] = useState(false);
  const [isFeedbackVisible, setFeedbackVisible] = useState(false);
  const [themeModalCategory, setThemeModalCategory] = useState<
    '관광지' | '숙소' | '식당' | undefined
  >(undefined);
  const [tempNickname, setTempNickname] = useState('');
  const savedProfile = React.useRef({
    nickname: '',
    birthdate: '',
    gender: '',
  });
  const [tempBirthdate, setTempBirthdate] = useState('');
  const [isBirthdatePickerOpen, setBirthdatePickerOpen] = useState(false);
  const [tempGender, setTempGender] = useState('');
  const [isNicknameChecking, setIsNicknameChecking] = useState(false);
  const [nicknameFeedback, setNicknameFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const nicknameCheckRequest = React.useRef(0);
  const isNicknameUnchanged = tempNickname.trim() === user.name;
  const [plans, setPlans] = useState<any[]>([]);

  // 로컬 plans 상태와 USER_PROFILE_QUERY_KEY 캐시를 한 번에 갱신해 두 값이
  // 어긋나지 않게 한다. invalidatePlanCaches의 백그라운드 리페치가 끝나기 전에도
  // 캐시가 이미 최신 상태라 화면 재진입 시 삭제/이름변경한 일정이 되살아나지 않는다.
  const patchPlansCache = useCallback(
    (mutate: (list: ProfilePlan[]) => ProfilePlan[]) => {
      queryClient.setQueryData<UserProfile>(USER_PROFILE_QUERY_KEY, prev =>
        prev ? { ...prev, myPlans: mutate(prev.myPlans) } : prev,
      );
    },
    [queryClient],
  );
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedPlanIds, setSelectedPlanIds] = useState<string[]>([]);

  const [checklistPlan, setChecklistPlan] = useState<PlanItem | null>(null);
  const insets = useSafeAreaInsets();

  // 일정 화면에서 "일정 자리로 가 달라"며 넘어온 길은 일정 하위 페이지로 바로 연다.
  const [page, setPage] = useState<ProfilePage>(
    scrollToItinerary ? 'trips' : 'home',
  );
  const [activityTab, setActivityTab] = useState<ActivityTab>('logs');
  // 여행 일정은 예정/지난을 탭으로 나눈다 (웹 TripSection과 동일)
  const [tripTab, setTripTab] = useState<TripTab>('upcoming');

  React.useEffect(() => {
    if (scrollToItinerary) setPage('trips');
  }, [scrollToItinerary]);

  const handleCancelEditMode = useCallback(() => {
    setSelectedPlanIds([]);
    setIsEditMode(false);
  }, []);

  const goHome = useCallback(() => {
    handleCancelEditMode();
    setPage('home');
  }, [handleCancelEditMode]);

  // 하위 페이지에서는 하드웨어 뒤로 가기도 먼저 home으로 돌아온다.
  React.useEffect(() => {
    if (page === 'home') return undefined;
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        // 위에 일정 화면이 열려 있으면 그 화면이 뒤로 가게 넘긴다.
        if (!navigation.isFocused()) return false;
        goHome();
        return true;
      },
    );
    return () => subscription.remove();
  }, [page, goHome, navigation]);

  React.useEffect(() => {
    if (user && user.myPlans) {
      setPlans(user.myPlans);
    }
  }, [user]);

  const profileSaveLock = useSubmitLock();

  const [menuPlan, setMenuPlan] = useState<PlanItem | null>(null);
  const [isPhotoMenuVisible, setPhotoMenuVisible] = useState(false);
  const [isPlanMenuVisible, setPlanMenuVisible] = useState(false);
  const [isRenameVisible, setRenameVisible] = useState(false);
  const [isPlanShareVisible, setPlanShareVisible] = useState(false);

  const handleOpenPlanMenu = useCallback((plan: PlanItem) => {
    setMenuPlan(plan);
    setPlanMenuVisible(true);
  }, []);

  const handleOpenChecklist = useCallback((plan: PlanItem) => {
    setChecklistPlan(plan);
  }, []);

  const handleSelectToggle = useCallback((planId: string) => {
    setSelectedPlanIds(prev =>
      prev.includes(planId)
        ? prev.filter(id => id !== planId)
        : [...prev, planId],
    );
  }, []);

  const handlePlanMenuSelect = (action: string) => {
    setPlanMenuVisible(false);
    if (!menuPlan) return;

    switch (action) {
      case 'rename':
        setRenameVisible(true);
        break;
      case 'edit':
        navigation.navigate('ItineraryEditor', { planId: menuPlan.planId });
        break;
      case 'share':
        setPlanShareVisible(true);
        break;
      case 'delete':
      case 'leave':
        handleDeletePlan(menuPlan.planId, !!menuPlan.isShared);
        break;
    }
  };

  const handleConfirmRename = async (newName: string) => {
    if (!menuPlan) return;
    try {
      await onRenamePlan(menuPlan.planId, newName);
    } catch (e) {
      setRenameVisible(false);
      return;
    }
    setPlans(prev =>
      prev.map(p =>
        p.planId === menuPlan.planId ? { ...p, planName: newName.trim() } : p,
      ),
    );
    setRenameVisible(false);
  };

  const handleDeletePlan = (planId: string, isShared: boolean) => {
    if (isShared) {
      showAlert({
        title: '편집 권한을 포기할까요?',
        message: '이 일정을 더 이상 편집할 수 없어요.',
        buttons: [
          { text: '취소', style: 'cancel' },
          {
            text: '권한 포기',
            style: 'destructive',
            onPress: async () => {
              try {
                await leaveAsEditor(planId);
                setPlans(prev => prev.filter(p => p.planId !== planId));
                patchPlansCache(list => list.filter(p => p.planId !== planId));

                void invalidatePlanCaches(queryClient);
                Toast.show({
                  type: 'success',
                  text1: '편집 권한을 포기했어요',
                  position: 'top',
                });
              } catch (e) {
                console.error('편집 권한 포기 실패:', e);
                Toast.show({
                  type: 'error',
                  text1: '편집 권한을 포기하지 못했어요',
                  text2: '잠시 후 다시 시도해 주세요',
                  position: 'top',
                });
              }
            },
          },
        ],
      });
    } else {
      const planName = plans.find(p => p.planId === planId)?.planName;
      showAlert({
        title: '일정을 삭제할까요?',
        message: `${
          planName ? `'${planName}' 일정이 사라져요.\n` : ''
        }되돌릴 수 없어요.`,
        buttons: [
          { text: '취소', style: 'cancel' },
          {
            text: '삭제',
            style: 'destructive',
            onPress: async () => {
              try {
                await axios.delete(resolveApiUrl(`/api/plan/${planId}`));
                setPlans(prev => prev.filter(p => p.planId !== planId));
                patchPlansCache(list => list.filter(p => p.planId !== planId));

                void invalidatePlanCaches(queryClient);
                Toast.show({
                  type: 'success',
                  text1: '일정을 삭제했어요',
                  position: 'top',
                });
              } catch (e) {
                console.error('일정 삭제 실패:', e);
                Toast.show({
                  type: 'error',
                  text1: '일정을 삭제하지 못했어요',
                  text2: '잠시 후 다시 시도해 주세요',
                  position: 'top',
                });
              }
            },
          },
        ],
      });
    }
  };

  const isPastPlan = (endDateStr?: string, startDateStr?: string) => {
    const targetDate = toPlanDate(endDateStr || startDateStr);
    if (!targetDate) return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return targetDate.getTime() < today.getTime();
  };

  const { upcomingPlans, pastPlans } = useMemo(
    () => ({
      upcomingPlans: plans.filter(p => !isPastPlan(p.endDate, p.startDate)),
      pastPlans: plans.filter(p => isPastPlan(p.endDate, p.startDate)),
    }),
    [plans],
  );

  // 전체 선택은 보고 있는 탭의 일정만 고른다. 안 보이는 일정까지 지우지 않는다.
  const visiblePlanIds: string[] = (
    tripTab === 'upcoming' ? upcomingPlans : pastPlans
  ).map(p => p.planId);
  const isAllSelected =
    visiblePlanIds.length > 0 &&
    visiblePlanIds.every(id => selectedPlanIds.includes(id));

  const handleTripTabSelect = (key: string) => {
    if (key === tripTab) return;
    setSelectedPlanIds([]);
    setTripTab(key as TripTab);
  };

  const handleSelectAll = () => {
    if (isAllSelected) {
      setSelectedPlanIds([]);
    } else {
      setSelectedPlanIds(visiblePlanIds);
    }
  };

  const handleDeleteSelected = () => {
    if (selectedPlanIds.length === 0) return;
    const hasShared = plans.some(
      p => p.isShared && selectedPlanIds.includes(p.planId),
    );
    showAlert({
      title: `고른 일정 ${selectedPlanIds.length}개를 삭제할까요?`,
      message: `${
        hasShared ? '초대받은 일정은 편집 권한만 포기해요.\n' : ''
      }되돌릴 수 없어요.`,
      buttons: [
        { text: '취소', style: 'cancel' },
        {
          text: '삭제',
          style: 'destructive',
          onPress: async () => {
            const selected = plans.filter(p =>
              selectedPlanIds.includes(p.planId),
            );
            const ownedIds = selected
              .filter(p => !p.isShared)
              .map(p => p.planId);
            const sharedIds = selected
              .filter(p => p.isShared)
              .map(p => p.planId);

            const processedIds: string[] = [];
            let failed = 0;

            if (ownedIds.length > 0) {
              try {
                const deleted = await deletePlans(ownedIds);
                processedIds.push(...deleted);
                failed += ownedIds.length - deleted.length;
              } catch (e) {
                console.error('일괄 삭제 실패:', e);
                failed += ownedIds.length;
              }
            }

            if (sharedIds.length > 0) {
              const results = await allSettledWithConcurrency(
                sharedIds.map(id => () => leaveAsEditor(id)),
                LEAVE_EDITOR_CONCURRENCY,
              );
              results.forEach((r, i) => {
                if (r.status === 'fulfilled') {
                  processedIds.push(sharedIds[i]);
                } else {
                  failed += 1;
                }
              });
            }

            if (processedIds.length > 0) {
              setPlans(prev =>
                prev.filter(p => !processedIds.includes(p.planId)),
              );
              patchPlansCache(list =>
                list.filter(p => !processedIds.includes(p.planId)),
              );

              void invalidatePlanCaches(queryClient);
            }
            setSelectedPlanIds([]);
            setIsEditMode(false);

            if (failed > 0) {
              Toast.show({
                type: 'error',
                text1: `일정 ${failed}개를 삭제하지 못했어요`,
                text2:
                  processedIds.length > 0
                    ? `나머지 ${processedIds.length}개는 삭제했어요`
                    : '잠시 후 다시 시도해 주세요',
                position: 'top',
              });
              return;
            }

            Toast.show({
              type: 'success',
              text1: `일정 ${processedIds.length}개를 삭제했어요`,
              position: 'top',
            });
          },
        },
      ],
    });
  };

  const handleBackPress = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.popTo('MainTabs', { screen: INITIAL_TAB });
    }
  };

  const openActivity = (tab: ActivityTab) => {
    setActivityTab(tab);
    setPage('activity');
  };

  // 첫 화면의 뒤로 가기는 맨 위 왼쪽에 떠 있고, 내용은 이 단추 아래부터 시작한다.
  const homeTopInset = insets.top + 4 + normalize(44);
  // 첫 화면과 설정은 제목 줄도 회색 바탕 위에 그대로 놓인다.
  const isFloatingPage = page === 'home' || page === 'settings';

  // 로딩 중에도 위쪽 줄은 그대로 둔다.
  const statusBar = (
    <StatusBar
      barStyle="dark-content"
      backgroundColor={isFloatingPage ? '#F1F3F5' : '#FFFFFF'}
    />
  );
  // 뒤로 가기, 화면 이름, 설정 단추. 스크롤 내용 맨 위에 놓여 함께 올라가 사라진다.
  const homeBarButtons = (
    <>
      <Touch
        style={styles.backButton}
        onPress={page === 'home' ? handleBackPress : goHome}
        accessibilityRole="button"
        accessibilityLabel="뒤로 가기"
      >
        <ChevronLeft size={normalize(24)} color={'#1A1A1A'} />
      </Touch>
      <View style={styles.homeTitleWrap} pointerEvents="none">
        <Text style={styles.homeTitle} accessibilityRole="header">
          {page === 'home' ? '마이페이지' : '설정'}
        </Text>
      </View>
      {page === 'home' && (
        <Touch
          style={styles.backButton}
          onPress={() => setPage('settings')}
          accessibilityRole="button"
          accessibilityLabel="설정"
        >
          <Settings size={normalize(22)} color={'#1A1A1A'} strokeWidth={1.8} />
        </Touch>
      )}
    </>
  );
  const screenHeader = (
    <>
      {statusBar}
      {isFloatingPage ? (
        <View
          style={[styles.homeBack, { paddingTop: insets.top + 4 }]}
          pointerEvents="box-none"
        >
          {homeBarButtons}
        </View>
      ) : (
        <BackTopBar
          title={page === 'trips' ? '일정' : '내 활동'}
          onBack={goHome}
          safeTop
          showDivider={false}
          right={
            page === 'trips' && !loading && !offline && !loadError ? (
              <Touch
                style={styles.manageButton}
                onPress={
                  isEditMode ? handleCancelEditMode : () => setIsEditMode(true)
                }
                accessibilityRole="button"
                accessibilityLabel={isEditMode ? '일정 관리 취소' : '일정 관리'}
              >
                <Text
                  style={[
                    styles.manageButtonText,
                    isEditMode && styles.manageButtonTextCancel,
                  ]}
                >
                  {isEditMode ? '취소' : '일정 관리'}
                </Text>
              </Touch>
            ) : undefined
          }
        />
      )}
    </>
  );

  if (offline) {
    return (
      <View style={styles.container}>
        {screenHeader}
        {isFloatingPage && <View style={{ height: homeTopInset }} />}
        <ProfileOfflineNotice onRetry={() => onRetryOffline?.()} />
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.container}>
        {screenHeader}
        {isFloatingPage && <View style={{ height: homeTopInset }} />}
        {isFloatingPage && <ProfileSkeleton />}
        {page === 'trips' && <ProfileTravelSkeleton />}
        {page === 'activity' && <ProfileStoriesSkeleton />}
      </View>
    );
  }

  if (loadError) {
    return (
      <View style={styles.container}>
        {screenHeader}
        {isFloatingPage && <View style={{ height: homeTopInset }} />}
        <View style={styles.loadErrorContainer}>
          <EmptyState
            plain
            title="프로필을 불러오지 못했어요"
            description="인터넷 연결을 확인하고 다시 시도해 주세요."
            actionLabel="다시 시도"
            onAction={onRetryLoad}
            actionTone="surface"
          />
        </View>
      </View>
    );
  }

  // 커뮤니티 화면과 같은 규칙을 태운다. 백엔드가 사설망 URL을 내려주면
  // 여기만 그대로 렌더해 공백이 되던 불일치가 있었다.
  const avatarUri =
    resolveAvatarUrl(user.profileImageUrl, null, 200) ??
    (user.email ? gravatarUrl(user.email, 200) : null);

  const handleProfileImagePress = () => {
    if (isProfileImageUpdating) return;

    setPhotoMenuVisible(true);
  };

  const handlePhotoMenuSelect = (action: string) => {
    setPhotoMenuVisible(false);
    if (action === 'delete') onDeleteProfileImage();
    else onChangeProfileImage();
  };

  const preferredThemes = user.preferredThemes || [];
  const tasteGroups = groupPreferredThemes(preferredThemes);
  const handleOpenEditModal = () => {
    savedProfile.current = {
      nickname: user.name,
      birthdate: user.birthdate || '',
      gender: user.gender,
    };
    setTempNickname(user.name);
    nicknameCheckRequest.current += 1;
    setNicknameFeedback(null);
    setIsNicknameChecking(false);
    setTempBirthdate(user.birthdate || '');
    setTempGender(user.gender);
    setEditModalVisible(true);
  };

  const isProfileChanged =
    tempNickname.trim() !== savedProfile.current.nickname ||
    tempBirthdate !== savedProfile.current.birthdate ||
    tempGender !== savedProfile.current.gender;
  const canSaveProfile = isProfileChanged && !profileSaveLock.isSubmitting;

  const handleCloseEditModal = () => {
    if (profileSaveLock.isSubmitting) return;
    if (!isProfileChanged) {
      setEditModalVisible(false);
      return;
    }
    showAlert({
      title: '저장하지 않고 닫을까요?',
      message: '수정한 내용은 사라져요.',
      buttons: [
        { text: '계속 수정', style: 'cancel' },
        {
          text: '닫기',
          style: 'destructive',
          onPress: () => setEditModalVisible(false),
        },
      ],
    });
  };

  const handleCheckNickname = async () => {
    const nickname = tempNickname.trim();
    const lengthError = getNicknameLengthError(nickname);
    if (lengthError) {
      setNicknameFeedback({ type: 'error', message: lengthError });
      return;
    }

    const requestId = ++nicknameCheckRequest.current;
    setIsNicknameChecking(true);
    setNicknameFeedback(null);
    try {
      const available = await verifyNicknameAvailable(nickname);
      if (
        requestId !== nicknameCheckRequest.current ||
        nickname !== tempNickname.trim()
      )
        return;
      setNicknameFeedback({
        type: available ? 'success' : 'error',
        message: available
          ? '사용할 수 있는 닉네임이에요.'
          : '이미 사용 중인 닉네임이에요.',
      });
    } catch (e) {
      if (requestId !== nicknameCheckRequest.current) return;
      setNicknameFeedback({
        type: 'error',
        message: getDisplayErrorMessage(e, '닉네임을 확인하지 못했어요.'),
      });
    } finally {
      if (requestId === nicknameCheckRequest.current) {
        setIsNicknameChecking(false);
      }
    }
  };

  const handleSaveProfile = () =>
    profileSaveLock.runExclusive(async () => {
      const savedFields: string[] = [];
      let savingField: 'nickname' | 'birthdate' | 'gender' | null = null;
      try {
        const nickname = tempNickname.trim();
        const nicknameError = getNicknameLengthError(nickname);
        if (nicknameError) {
          setNicknameFeedback({ type: 'error', message: nicknameError });
          return;
        }

        if (tempBirthdate && tempBirthdate >= toBirthdateString(new Date())) {
          Toast.show({
            type: 'error',
            text1: '생년월일을 다시 확인해 주세요',
            position: 'top',
          });
          return;
        }

        if (nickname !== savedProfile.current.nickname) {
          savingField = 'nickname';
          await handleUpdateNickname(nickname);
          savedProfile.current.nickname = nickname;
          savedFields.push('닉네임');
        }
        if (tempBirthdate && tempBirthdate !== savedProfile.current.birthdate) {
          savingField = 'birthdate';
          await handleUpdateBirthdate(tempBirthdate);
          savedProfile.current.birthdate = tempBirthdate;
          savedFields.push('생년월일');
        }
        if (tempGender !== savedProfile.current.gender) {
          savingField = 'gender';
          await handleUpdateGender(tempGender);
          savedProfile.current.gender = tempGender;
          savedFields.push('성별');
        }

        if (savedFields.length > 0) {
          showToastAfterClose({
            type: 'success',
            text1: '프로필을 저장했어요',
            position: 'top',
          });
        }
        setEditModalVisible(false);
      } catch (err) {
        if (savedFields.length > 0) {
          showAlert({
            title: '일부만 저장됐어요',
            message: `${savedFields.join(
              ', ',
            )} 항목은 저장됐어요.\n나머지는 그대로 남아 있으니 다시 저장해 주세요.`,
          });
        } else if (savingField === 'nickname') {
          setNicknameFeedback({
            type: 'error',
            message: getDisplayErrorMessage(
              err,
              '닉네임을 저장하지 못했어요. 다시 시도해 주세요.',
            ),
          });
        } else {
          Toast.show({
            type: 'error',
            text1: '프로필을 저장하지 못했어요',
            text2: getDisplayErrorMessage(err, '잠시 후 다시 시도해 주세요'),
            position: 'top',
          });
        }
      }
    });

  return (
    <View style={styles.container}>
      {isFloatingPage ? statusBar : screenHeader}
      {/* 첫 화면과 설정은 제목 줄이 함께 올라가므로, 스크롤한 내용이 상태 표시줄과 겹치지 않게 바탕색으로 비워 둔다. */}
      {isFloatingPage && <View style={{ height: insets.top }} />}

      {page === 'activity' && (
        <UnderlineTabs
          items={ACTIVITY_TABS}
          variant="mono"
          scrollable={false}
          compact
          selectedKey={activityTab}
          onSelect={key => setActivityTab(key as ActivityTab)}
        />
      )}

      {page === 'trips' && (
        <UnderlineTabs
          items={[
            {
              key: 'upcoming',
              label: '예정된 일정',
              count: upcomingPlans.length,
            },
            { key: 'past', label: '지난 일정', count: pastPlans.length },
          ]}
          variant="mono"
          scrollable={false}
          selectedKey={tripTab}
          onSelect={handleTripTabSelect}
        />
      )}

      {page === 'trips' && isEditMode && (
        <View style={styles.editSubToolbar}>
          <Touch
            accessibilityRole="checkbox"
            accessibilityState={{
              checked: isAllSelected,
              disabled: visiblePlanIds.length === 0,
            }}
            style={styles.editActionSelectAll}
            onPress={handleSelectAll}
            disabled={visiblePlanIds.length === 0}
          >
            <CheckCircle checked={isAllSelected} />
            <Text style={styles.editActionSelectAllText}>전체 선택</Text>
          </Touch>
        </View>
      )}

      {/* 페이지나 탭을 바꾸면 맨 위부터 보이도록 새로 그린다. */}
      <ScrollView
        key={
          page === 'trips'
            ? `trips-${tripTab}`
            : page === 'activity'
            ? `activity-${activityTab}`
            : page
        }
        style={isFloatingPage ? styles.scrollGround : styles.flatGround}
        contentContainerStyle={[
          styles.scrollContainer,
          !isFloatingPage && styles.flatContent,
          page === 'home' && styles.homeScrollContainer,
          page === 'settings' && styles.settingsScrollContainer,
        ]}
        showsVerticalScrollIndicator={false}
      >
        {page === 'home' && (
          <>
            <View style={styles.homeBarRow}>{homeBarButtons}</View>
            <Touch
              style={styles.editButton}
              onPress={handleOpenEditModal}
              accessibilityRole="button"
              accessibilityLabel="프로필 수정"
            >
              <FallbackImage
                uri={avatarUri}
                style={styles.profileAvatar}
                fallback={
                  <View style={styles.profileAvatarFallback}>
                    <User size={normalize(24)} color={'#646B78'} />
                  </View>
                }
              />
              <View style={styles.profileNameBlock}>
                <Text style={styles.profileName} numberOfLines={1}>
                  {user.name || '사용자'}
                </Text>
                <Text style={styles.profileEmail} numberOfLines={1}>
                  {user.email || '이메일 없음'}
                </Text>
              </View>
              <Text style={styles.profileEditText}>수정</Text>
              <ChevronRight
                size={normalize(18)}
                color={'#646B78'}
                strokeWidth={2}
              />
            </Touch>

            <ProfileScheduleCard
              plans={upcomingPlans}
              onOpenAll={() => setPage('trips')}
              onOpenPlan={plan =>
                navigation.navigate('ItineraryView', {
                  planId: plan.planId,
                  tripName: plan.planName,
                })
              }
              onCreate={() =>
                navigation.popTo('MainTabs', {
                  screen: INITIAL_TAB,
                  params: { screen: 'Home', pop: true },
                })
              }
            />

            <ProfileMenuCard title="내 활동">
              <ProfileMenuRow
                icon={BookOpen}
                label="여행기"
                onPress={() => openActivity('logs')}
              />
              <ProfileMenuRow
                icon={PenLine}
                label="게시글"
                onPress={() => openActivity('posts')}
              />
              <ProfileMenuRow
                icon={ThumbsUp}
                label="추천한 글"
                onPress={() => openActivity('likes')}
              />
              <ProfileMenuRow
                icon={MessageSquare}
                label="댓글"
                onPress={() => openActivity('comments')}
              />
            </ProfileMenuCard>

            <ProfileMenuCard title="내 취향">
              {tasteGroups.map(group => (
                <ProfileMenuRow
                  key={group.label}
                  icon={TASTE_ICONS[group.label]}
                  label={group.label}
                  value={group.names.join(', ')}
                  emptyValue="추가"
                  accessibilityLabel={`${group.label} 취향 편집`}
                  onPress={() => {
                    setThemeModalCategory(
                      group.label as '관광지' | '숙소' | '식당',
                    );
                    setThemeModalVisible(true);
                  }}
                />
              ))}
            </ProfileMenuCard>
          </>
        )}

        {page === 'settings' && (
          <>
            <View style={[styles.homeBarRow, styles.settingsBarRow]}>
              {homeBarButtons}
            </View>
            <ProfileMenuCard title="계정">
              <ProfileSwitchRow
                label="프로필 공개"
                description="내 여행 수와 취향을 모두에게 보여줘요"
                value={!!user.profilePublic}
                onToggle={() => onToggleProfilePublic?.()}
                disabled={isProfilePublicUpdating}
              />
              {!user.socialLogin && (
                <ProfileMenuRow
                  label="비밀번호 변경"
                  onPress={() => setPasswordModalVisible(true)}
                />
              )}
              <ProfileMenuRow
                label="로그아웃"
                onPress={handleLogout}
                chevron={false}
              />
            </ProfileMenuCard>

            <ProfileMenuCard title="앱">
              <ProfileMenuRow
                label="알림"
                value={
                  isNotificationOn === null
                    ? undefined
                    : isNotificationOn
                    ? '켜짐'
                    : '꺼짐'
                }
                valueTone="muted"
                accessibilityLabel={
                  isNotificationOn === null
                    ? '알림, 휴대폰 설정 열기'
                    : `알림 ${
                        isNotificationOn ? '켜짐' : '꺼짐'
                      }, 휴대폰 설정 열기`
                }
                onPress={() => void Linking.openSettings()}
              />
              {textSize && (
                <ProfileMenuRow
                  label="글자 크기"
                  value={TEXT_SIZE_LABELS[textSize]}
                  valueTone="muted"
                  onPress={() => setTextSizeVisible(true)}
                />
              )}
              <ProfileMenuRow
                label="앱 버전"
                value={APP_VERSION}
                valueTone="muted"
              />
            </ProfileMenuCard>

            <ProfileMenuCard title="도움">
              <ProfileMenuRow
                label="의견 보내기"
                onPress={() => setFeedbackVisible(true)}
              />
              <ProfileMenuRow
                label="개인정보 처리방침"
                onPress={() => setPrivacyPolicyVisible(true)}
              />
            </ProfileMenuCard>

            <Touch
              style={styles.resignAction}
              onPress={handleResign}
              accessibilityRole="button"
              accessibilityLabel="회원탈퇴"
            >
              <Text style={styles.resignActionText}>회원탈퇴</Text>
            </Touch>
          </>
        )}

        {page === 'activity' && <ProfileActivityList tab={activityTab} />}

        {page === 'trips' && (
          <>
            {tripTab === 'upcoming' ? (
              upcomingPlans.length > 0 ? (
                <View>
                  {upcomingPlans.map((plan: any, index: number) => (
                    <React.Fragment key={plan.planId}>
                      {index > 0 && <View style={styles.planDivider} />}
                      <ItineraryCardItem
                        plan={plan}
                        onOpenMenu={handleOpenPlanMenu}
                        navigation={navigation}
                        isEditMode={isEditMode}
                        isSelected={selectedPlanIds.includes(plan.planId)}
                        onSelectToggle={handleSelectToggle}
                        onOpenChecklist={handleOpenChecklist}
                      />
                    </React.Fragment>
                  ))}
                </View>
              ) : (
                <View style={styles.planEmpty}>
                  <EmptyState
                    plain
                    title="예정된 여행 일정이 없어요"
                    description="새로운 여행을 계획하고 일정을 만들어 보세요."
                    actionLabel="새 일정 만들기"
                    onAction={() =>
                      navigation.popTo('MainTabs', {
                        screen: INITIAL_TAB,
                        params: { screen: 'Home', pop: true },
                      })
                    }
                  />
                </View>
              )
            ) : pastPlans.length > 0 ? (
              <View>
                {pastPlans.map((plan: any, index: number) => (
                  <React.Fragment key={plan.planId}>
                    {index > 0 && <View style={styles.planDivider} />}
                    <PastPlanRow
                      plan={plan}
                      onOpenMenu={handleOpenPlanMenu}
                      navigation={navigation}
                      isEditMode={isEditMode}
                      isSelected={selectedPlanIds.includes(plan.planId)}
                      onSelectToggle={handleSelectToggle}
                    />
                  </React.Fragment>
                ))}
              </View>
            ) : (
              <View style={styles.planEmpty}>
                <EmptyState
                  plain
                  title="지난 여행 기록이 없어요"
                  description="다녀온 여행이 여기에 모여요."
                />
              </View>
            )}
          </>
        )}
      </ScrollView>

      {page === 'trips' && isEditMode && (
        <View style={styles.deleteBar}>
          {selectedPlanIds.length === 0 && (
            <Text style={styles.deleteBarHint}>삭제할 일정을 골라 주세요</Text>
          )}
          <Touch
            big
            style={[
              styles.deleteButton,
              selectedPlanIds.length === 0 && styles.bottomButtonOff,
            ]}
            onPress={handleDeleteSelected}
            disabled={selectedPlanIds.length === 0}
            accessibilityRole="button"
            accessibilityState={{ disabled: selectedPlanIds.length === 0 }}
          >
            <Text
              style={[
                styles.saveButtonText,
                selectedPlanIds.length === 0 && styles.bottomButtonTextOff,
              ]}
            >
              {selectedPlanIds.length === 0
                ? '삭제'
                : `${selectedPlanIds.length}개 삭제`}
            </Text>
          </Touch>
        </View>
      )}

      <BottomInsetFiller />

      <DatePicker
        modal
        mode="date"
        title="생년월일 선택"
        confirmText="확인"
        cancelText="취소"
        locale="ko"
        maximumDate={new Date()}
        open={isBirthdatePickerOpen}
        date={parseBirthdate(tempBirthdate)}
        onConfirm={date => {
          setBirthdatePickerOpen(false);
          setTempBirthdate(toBirthdateString(date));
        }}
        onCancel={() => setBirthdatePickerOpen(false)}
      />

      <PopupModal
        visible={editModalVisible}
        title="프로필 수정"
        titleSize="small"
        compactHeader
        avoidKeyboard
        footerDivider
        onClose={handleCloseEditModal}
        footer={
          <View style={styles.editFooterWrap}>
            <Touch
              big
              style={[
                styles.saveButton,
                !canSaveProfile && styles.bottomButtonOff,
              ]}
              onPress={handleSaveProfile}
              disabled={!canSaveProfile}
              accessibilityRole="button"
              accessibilityLabel="변경사항 저장"
              accessibilityState={{
                disabled: !canSaveProfile,
                busy: profileSaveLock.isSubmitting,
              }}
            >
              {profileSaveLock.isSubmitting && (
                <Spinner color={'#4B5563'} trackColor={'#D1D5DB'} />
              )}
              <Text
                style={[
                  styles.saveButtonText,
                  !canSaveProfile && styles.bottomButtonTextOff,
                ]}
              >
                {profileSaveLock.isSubmitting ? '저장 중…' : '저장'}
              </Text>
            </Touch>
          </View>
        }
      >
        <EdgeScrollView
          hideBottomEdge
          contentContainerStyle={styles.editBody}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.avatarBlock}>
            <Touch
              style={styles.avatarBadgeBox}
              onPress={handleProfileImagePress}
              disabled={isProfileImageUpdating}
              accessibilityRole="button"
              accessibilityLabel="프로필 사진 변경"
              accessibilityState={{ disabled: isProfileImageUpdating }}
            >
              <FallbackImage
                uri={avatarUri}
                style={styles.avatarEditImage}
                fallback={
                  <View style={styles.avatarEditPlaceholder}>
                    <User size={normalize(34)} color={'#646B78'} />
                  </View>
                }
              />
              <View style={styles.cameraBadge}>
                <Camera size={normalize(16)} color={'#4B5563'} strokeWidth={2} />
              </View>
            </Touch>
            {isProfileImageUpdating && (
              <Text style={styles.avatarUploadingText}>올리는 중…</Text>
            )}
          </View>

          <View>
            <View style={[styles.inputLabelRow, styles.inputLabelRowFirst]}>
              <Text style={styles.inputLabel}>이메일</Text>
              <Text style={styles.inputLabelHint}>수정 불가</Text>
            </View>
            <View style={styles.readOnlyEmailWrap}>
              <Text style={styles.readOnlyEmailText} numberOfLines={1}>
                {user.email}
              </Text>
              <Lock size={normalize(16)} color={'#646B78'} />
            </View>
          </View>

          <View>
            <View style={styles.inputLabelRow}>
              <Text style={styles.inputLabel}>닉네임</Text>
            </View>
            <View
              style={[
                styles.rowInputWrap,
                nicknameFeedback?.type === 'error' && styles.inputError,
              ]}
            >
              <TextInput
                style={styles.textInput}
                value={tempNickname}
                editable={!profileSaveLock.isSubmitting}
                onChangeText={value => {
                  nicknameCheckRequest.current += 1;
                  setIsNicknameChecking(false);
                  setNicknameFeedback(null);
                  setTempNickname(value);
                }}
                placeholder="닉네임을 입력하세요"
                placeholderTextColor={'#646B78'}
                maxLength={NICKNAME_MAX_LENGTH}
                accessibilityLabel="닉네임"
              />
              <Touch
                style={styles.checkButton}
                onPress={handleCheckNickname}
                disabled={isNicknameUnchanged || isNicknameChecking}
                accessibilityRole="button"
                accessibilityLabel="닉네임 중복 확인"
                accessibilityState={{
                  disabled: isNicknameUnchanged || isNicknameChecking,
                }}
              >
                <Text
                  style={[
                    styles.checkButtonText,
                    (isNicknameUnchanged || isNicknameChecking) &&
                      styles.checkButtonTextOff,
                  ]}
                >
                  {isNicknameChecking ? '확인 중…' : '중복 확인'}
                </Text>
              </Touch>
            </View>
            {nicknameFeedback && (
              <Text
                style={[
                  styles.inputFeedback,
                  nicknameFeedback.type === 'error'
                    ? styles.inputFeedbackError
                    : styles.inputFeedbackSuccess,
                ]}
                accessibilityLiveRegion="polite"
              >
                {nicknameFeedback.message}
              </Text>
            )}
          </View>

          <View style={styles.twoColumnRow}>
            <View style={styles.flex1}>
              <View style={styles.inputLabelRow}>
                <Text style={styles.inputLabel}>생년월일</Text>
              </View>
              <Touch
                style={styles.pickerField}
                onPress={() => setBirthdatePickerOpen(true)}
                disabled={profileSaveLock.isSubmitting}
                accessibilityRole="button"
                accessibilityLabel={`생년월일 ${
                  tempBirthdate ? formatBirthdate(tempBirthdate) : '선택'
                }`}
              >
                <Text
                  style={[
                    styles.pickerFieldText,
                    !tempBirthdate && styles.pickerFieldPlaceholder,
                  ]}
                  numberOfLines={1}
                >
                  {tempBirthdate ? formatBirthdate(tempBirthdate) : '선택'}
                </Text>
              </Touch>
            </View>

            <View style={styles.flex1}>
              <View style={styles.inputLabelRow}>
                <Text style={styles.inputLabel}>성별</Text>
              </View>
              <View style={styles.genderSelectTrack}>
                {['남성', '여성'].map(option => (
                  <Touch
                    key={option}
                    style={[
                      styles.genderOptionButton,
                      tempGender === option && styles.genderOptionActive,
                    ]}
                    onPress={() => setTempGender(option)}
                    disabled={profileSaveLock.isSubmitting}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: tempGender === option }}
                  >
                    {tempGender === option && (
                      <Check
                        size={normalize(14)}
                        color="#FFFFFF"
                        strokeWidth={3}
                      />
                    )}
                    <Text
                      style={[
                        styles.genderOptionText,
                        tempGender === option && styles.genderOptionActiveText,
                      ]}
                    >
                      {option}
                    </Text>
                  </Touch>
                ))}
              </View>
            </View>
          </View>

        </EdgeScrollView>
      </PopupModal>

      <UpdateThemeModal
        visible={isThemeModalVisible}
        initialCategory={themeModalCategory}
        onClose={() => {
          setThemeModalVisible(false);
          setThemeModalCategory(undefined);
        }}
        onConfirm={handleUpdateTheme}
      />
      <UpdatePasswordModal
        visible={isPasswordModalVisible}
        onClose={() => setPasswordModalVisible(false)}
        onConfirm={handleUpdatePassword}
      />
      <TextSizeModal
        visible={isTextSizeVisible}
        onClose={() => setTextSizeVisible(false)}
      />

      <PrivacyPolicyModal
        visible={isPrivacyPolicyVisible}
        onClose={() => setPrivacyPolicyVisible(false)}
        variant="policy"
      />
      <FeedbackModal
        visible={isFeedbackVisible}
        onClose={() => setFeedbackVisible(false)}
      />

      <MenuModal
        visible={isPlanMenuVisible}
        title={menuPlan?.planName ?? '일정 설정'}
        options={
          menuPlan?.isShared ? SHARED_PLAN_MENU_OPTIONS : PLAN_MENU_OPTIONS
        }
        onClose={() => setPlanMenuVisible(false)}
        onSelect={handlePlanMenuSelect}
      />

      <MenuModal
        visible={isPhotoMenuVisible}
        title="프로필 사진 고르기"
        bottomGap={insets.bottom + normalize(24)}
        options={
          user.profileImageUrl
            ? PHOTO_MENU_OPTIONS
            : PHOTO_MENU_OPTIONS.slice(0, 1)
        }
        onClose={() => setPhotoMenuVisible(false)}
        onSelect={handlePhotoMenuSelect}
      />

      <UpdateValueModal
        visible={isRenameVisible}
        title="일정 제목 바꾸기"
        label="일정 제목"
        initialValue={menuPlan?.planName ?? ''}
        maxLength={PLAN_NAME_MAX_LENGTH}
        onClose={() => setRenameVisible(false)}
        confirmLabel="제목 저장"
        onConfirm={handleConfirmRename}
      />

      {menuPlan && (
        <ShareModal
          visible={isPlanShareVisible}
          onClose={() => setPlanShareVisible(false)}
          planId={menuPlan.planId}
          isOwner={!menuPlan.isShared}
        />
      )}

      {checklistPlan && (
        <ChecklistSheet
          visible
          onClose={() => setChecklistPlan(null)}
          planId={checklistPlan.planId}
        />
      )}
    </View>
  );
}
