import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BottomInsetFiller from '../components/common/BottomInsetFiller';
import HomeScreen from '../features/home/screens/HomeScreen';
import ItineraryEditorScreen from '../features/itinerary/screens/ItineraryEditorScreen';
import ItineraryViewScreen from '../features/itinerary/screens/ItineraryViewScreen';
import TravelFeedScreen from '../features/community/screens/TravelFeedScreen';
import ProfileScreen from '../features/auth/screens/ProfileScreen';
import LoginScreen from '../features/auth/screens/LoginScreen';
import SignupScreen from '../features/auth/screens/SignupScreen';
import ForgotPasswordScreen from '../features/auth/screens/ForgotPasswordScreen';
import OAuthAdditionalInfoScreen from '../features/auth/screens/OAuthAdditionalInfoScreen';
import SocialScreen from '../features/social/screens/SocialScreen';
import NotificationScreen from '../features/notification/screens/NotificationScreen';
import ChatScreen from '../features/social/screens/ChatScreen';
import {
  CommunityScreen,
  FeedCreateScreen,
  FeedDetailScreen,
  PostCreateScreen,
  PostDetailScreen,
} from '../features/community';

import {
  TabParamList,
  FeedStackParamList,
  ScheduleStackParamList,
  CommunityStackParamList,
  AppStackParamList,
  INITIAL_TAB,
} from './types';
import {
  Platform,
  StyleSheet,
  Text,
  Animated,
  AccessibilityInfo,
  View,
} from 'react-native';
import MessageSquare from 'lucide-react-native/dist/esm/icons/message-square';
import Compass from 'lucide-react-native/dist/esm/icons/compass';
import PlusCircle from 'lucide-react-native/dist/esm/icons/circle-plus';

const FeedStackNavigator = createNativeStackNavigator<FeedStackParamList>();
const ScheduleStackNavigator =
  createNativeStackNavigator<ScheduleStackParamList>();
const CommunityStackNavigator =
  createNativeStackNavigator<CommunityStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();
const Stack = createNativeStackNavigator<AppStackParamList>();

// 3버튼 내비게이션 바는 48dp를 차지한다. 인셋만큼만 비우면 탭 내용이 들어갈
// 자리의 밑선이 시스템 바 윗선과 정확히 겹쳐, 라벨이 회색 띠에 닿아 두 바가
// 붙어 보인다. 라벨이 숨 쉴 자리를 그만큼 더 둔다.
const TAB_BAR_BOTTOM_GAP = 8;

const baseTabBarStyle = {
  backgroundColor: '#FFFFFF',
  borderTopWidth: 1,
  borderTopColor: '#F3F4F6',
  paddingTop: 6,
  elevation: 4,
  shadowColor: '#000000',
  shadowOffset: { width: 0, height: -2 },
  shadowOpacity: 0.04,
  shadowRadius: 8,
};

function FeedStack() {
  return (
    <FeedStackNavigator.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        animationDuration: 250,
      }}
    >
      <FeedStackNavigator.Screen name="FeedMain" component={TravelFeedScreen} />
      <FeedStackNavigator.Screen
        name="FeedCreate"
        component={FeedCreateScreen}
      />
      <FeedStackNavigator.Screen
        name="FeedDetail"
        component={FeedDetailScreen}
      />
    </FeedStackNavigator.Navigator>
  );
}

function ScheduleStack() {
  return (
    <ScheduleStackNavigator.Navigator
      screenOptions={{
        headerShown: false,
        animation: Platform.OS === 'ios' ? 'default' : 'slide_from_right',
        animationDuration: 250,
      }}
    >
      <ScheduleStackNavigator.Screen name="Home" component={HomeScreen} />
      <ScheduleStackNavigator.Screen
        name="MySchedule"
        component={ProfileScreen}
      />
    </ScheduleStackNavigator.Navigator>
  );
}

function CommunityStack() {
  return (
    <CommunityStackNavigator.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        animationDuration: 250,
      }}
    >
      <CommunityStackNavigator.Screen
        name="CommunityMain"
        component={CommunityScreen}
      />
      <CommunityStackNavigator.Screen
        name="CommunityDetail"
        component={PostDetailScreen}
      />
      <CommunityStackNavigator.Screen
        name="CommunityCreate"
        component={PostCreateScreen}
      />
    </CommunityStackNavigator.Navigator>
  );
}

const TabIconWrapper = ({
  focused,
  children,
}: {
  focused: boolean;
  children: React.ReactNode;
}) => {
  const scale = React.useRef(new Animated.Value(1)).current;
  const [reduceMotion, setReduceMotion] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then(enabled => {
      if (!cancelled) setReduceMotion(enabled);
    });
    const sub = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotion,
    );
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, []);

  React.useEffect(() => {
    if (focused) {
      if (reduceMotion) {
        scale.setValue(1);
        return;
      }
      scale.setValue(0.9);
      Animated.spring(scale, {
        toValue: 1,
        friction: 4,
        tension: 160,
        useNativeDriver: true,
      }).start();
    } else {
      scale.setValue(1);
    }
  }, [focused, reduceMotion, scale]);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>
  );
};

const FeedTabIcon = ({
  focused,
  color,
  size,
}: {
  focused: boolean;
  color: string;
  size: number;
}) => (
  <TabIconWrapper focused={focused}>
    <Compass size={size} color={color} strokeWidth={focused ? 2.3 : 1.8} />
  </TabIconWrapper>
);

const ScheduleTabIcon = ({
  focused,
  color,
  size,
}: {
  focused: boolean;
  color: string;
  size: number;
}) => (
  <TabIconWrapper focused={focused}>
    <PlusCircle size={size} color={color} strokeWidth={focused ? 2.3 : 1.8} />
  </TabIconWrapper>
);

const CommunityTabIcon = ({
  focused,
  color,
  size,
}: {
  focused: boolean;
  color: string;
  size: number;
}) => (
  <TabIconWrapper focused={focused}>
    <MessageSquare
      size={size}
      color={color}
      strokeWidth={focused ? 2.3 : 1.8}
    />
  </TabIconWrapper>
);

const tabLabelStyles = StyleSheet.create({
  base: { fontSize: 12, marginTop: 4 },
  inactive: { fontFamily: 'Pretendard-SemiBold' },
  active: { fontFamily: 'Pretendard-Bold' },
});

const TabLabel = ({
  focused,
  color,
  children,
}: {
  focused: boolean;
  color: string;
  children: string;
}) => (
  <Text
    style={[
      tabLabelStyles.base,
      focused ? tabLabelStyles.active : tabLabelStyles.inactive,
      { color },
    ]}
  >
    {children}
  </Text>
);

function MainTabs() {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 8) + TAB_BAR_BOTTOM_GAP;
  return (
    <Tab.Navigator
      initialRouteName={INITIAL_TAB}
      // 기본값 'firstRoute'는 선언 순서상 첫 탭(여행기)으로 되돌린다.
      // 앱이 시작하는 탭으로 수렴해야 하므로 initialRoute를 쓴다.
      backBehavior="initialRoute"
      screenOptions={() => ({
        headerShown: false,
        tabBarActiveTintColor: '#1344FF',
        tabBarInactiveTintColor: '#6B7280',
        tabBarLabel: TabLabel,
        // 자판이 뜨면 화면이 줄어, 두면 탭 바가 자판 위로 올라온다.
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          ...baseTabBarStyle,
          paddingBottom: bottomInset,
          height: 54 + bottomInset,
        },
        tabBarIconStyle: {
          marginBottom: 0,
        },
      })}
    >
      <Tab.Screen
        name="FeedTab"
        component={FeedStack}
        options={{
          title: '여행기',
          tabBarIcon: FeedTabIcon,
        }}
      />
      <Tab.Screen
        name="ScheduleTab"
        component={ScheduleStack}
        options={{
          title: '일정 생성',
          tabBarIcon: ScheduleTabIcon,
        }}
      />
      <Tab.Screen
        name="CommunityTab"
        component={CommunityStack}
        options={{
          title: '커뮤니티',
          tabBarIcon: CommunityTabIcon,
        }}
      />
    </Tab.Navigator>
  );
}

// 탭 밖에서는 탭 바가 막아 주던 화면 맨 아래 자리를 직접 비운다.
const withBottomInset = (Screen: React.ComponentType) => () =>
  (
    <View style={rootScreenStyles.fill}>
      <Screen />
      <BottomInsetFiller />
    </View>
  );

const rootScreenStyles = StyleSheet.create({ fill: { flex: 1 } });

const RootFeedDetail = withBottomInset(FeedDetailScreen);
const RootFeedCreate = withBottomInset(FeedCreateScreen);
const RootCommunityDetail = withBottomInset(PostDetailScreen);
const RootCommunityCreate = withBottomInset(PostCreateScreen);

export default function AppStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: Platform.OS === 'ios' ? 'default' : 'slide_from_right',
        animationDuration: 250,
      }}
    >
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="Social" component={SocialScreen} />
      <Stack.Screen name="Notification" component={NotificationScreen} />
      <Stack.Screen name="Chat" component={ChatScreen} />
      <Stack.Screen name="FeedDetail" component={RootFeedDetail} />
      <Stack.Screen name="FeedCreate" component={RootFeedCreate} />
      <Stack.Screen name="CommunityDetail" component={RootCommunityDetail} />
      <Stack.Screen name="CommunityCreate" component={RootCommunityCreate} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen
        name="Signup"
        component={SignupScreen}
        options={{ headerTitle: '' }}
      />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen
        name="OAuthAdditionalInfo"
        component={OAuthAdditionalInfoScreen}
      />
      <Stack.Screen
        name="ItineraryEditor"
        component={ItineraryEditorScreen}
        options={{
          animation: 'none',
          presentation: 'card',
        }}
      />
      <Stack.Screen
        name="ItineraryView"
        component={ItineraryViewScreen}
        options={{
          animation: 'none',
          presentation: 'card',
        }}
      />
    </Stack.Navigator>
  );
}
