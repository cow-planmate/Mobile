import { Day } from '../features/itinerary/contexts/ItineraryContext';

export type TabParamList = {
  FeedTab: undefined;
  ScheduleTab: undefined;
  CommunityTab: undefined;
};

/**
 * 앱이 시작하는 탭이자 뒤로가기가 수렴하는 탭.
 * 탭 선언 순서와 어긋나기 쉬워 한 곳에서만 정한다.
 */
export const INITIAL_TAB: keyof TabParamList = 'ScheduleTab';

export type FeedStackParamList = {
  FeedMain: undefined;
  FeedCreate:
    | {
        postId?: string;
      }
    | undefined;
  FeedDetail: {
    postId: string;
  };
};

export type ScheduleStackParamList = {
  MainTabs: undefined;
  MySchedule: undefined;
  Home:
    | {
        selectedLocation?: string;
        fieldToUpdate?: 'departure' | 'destination';
      }
    | undefined;
  ItineraryEditor: {
    planId?: string;
    tripName?: string;
    departure?: string;
    destination?: string;
    travelId?: number;
    startDate?: string;
    endDate?: string;
    adults?: number;
    children?: number;
    pendingPlace?: any;
    createdFromHome?: boolean;
    /** 처음 보여 줄 날. 없으면 첫날을 연다. */
    initialDayIndex?: number;
    /** 로그인하지 않은 사람이 기기에서 짜는 임시 일정. 서버 일정 번호가 없다. */
    isDraft?: boolean;
  };
  ItineraryView: {
    days?: Day[];
    tripName?: string;
    planId?: string;
    departure?: string;
    destination?: string;
    travelId?: number;
    adults?: number;
    children?: number;
    startDate?: string;
    endDate?: string;
  };
  Profile: { scrollToItinerary?: boolean } | undefined;
  Social: { tab?: 'friends' | 'chats' } | undefined;
  Notification: undefined;
  Chat: {
    userId: string;
    nickname: string;
    profileImageUrl?: string | null;
    avatarHash?: string | null;
  };
  // 비회원도 메인을 쓸 수 있으므로 로그인·가입 화면은 메인 스택 위에 올라온다.
  Login: { email?: string } | undefined;
  Signup: undefined;
  ForgotPassword: undefined;
  OAuthAdditionalInfo: {
    signupId: string;
    needEmail: boolean;

    provider: 'google' | null;
  };
};


export type CommunityStackParamList = {
  /** 글 상세에서 '전체 보기'로 나올 때는 보던 게시판을 그대로 편다. */
  CommunityMain: { category?: 'free' | 'qna' } | undefined;
  CommunityDetail: {
    postId: string;
  };
  CommunityCreate:
    | {
        category?: 'free' | 'qna';
        postId?: string;
      }
    | undefined;
};

/** 글 화면은 탭 안에도 있지만, 마이페이지에서 열 때는 그 위에 바로 올린다. */
export type AppStackParamList = ScheduleStackParamList &
  Pick<FeedStackParamList, 'FeedDetail' | 'FeedCreate'> &
  Pick<CommunityStackParamList, 'CommunityDetail' | 'CommunityCreate'>;

export type ProfileStackParamList = {
  ProfileMain: undefined;
};

export type AuthStackParamList = Pick<
  AppStackParamList,
  'Login' | 'Signup' | 'ForgotPassword' | 'OAuthAdditionalInfo'
>;
