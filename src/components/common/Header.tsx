import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
  Dimensions,
  Animated,
  AccessibilityInfo,
  Easing,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { INITIAL_TAB } from '../../navigation/types';
import UserIcon from 'lucide-react-native/dist/esm/icons/user';
import Bell from 'lucide-react-native/dist/esm/icons/bell';
import Mail from 'lucide-react-native/dist/esm/icons/mail';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import { useAuthStore } from '../../store/useAuthStore';
import { useUnreadMessageCount } from '../../features/social';
import { useProfileLoginSheetStore } from '../../store/useProfileLoginSheetStore';
import { useWebSocket } from '../../contexts/WebSocketContext';
import { normalize } from '../../utils/normalize';
import gravatarUrl from '../../utils/gravatarUrl';
import FallbackImage from './FallbackImage';
import Logo from './Logo';
import { TOP_BAR_METRICS } from './BackTopBar';
import { tokens } from '../../theme/tokens';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// 작게 시작해 아바타 쪽 모서리에서 펼쳐진다. 너무 작으면 튀어 보여 0.9에서 시작한다.
const MENU_START_SCALE = 0.9;

export interface HeaderProps {
  nickname?: string;
  email?: string;
  pendingRequestsCount?: number;
  onNotificationPress: () => void;
  onNavigateProfile: () => void;
  /** 아래 선. 바로 밑 탭과 한 덩어리로 보여야 하는 화면에서만 끈다. */
  showDivider?: boolean;
}

const Header: React.FC<HeaderProps> = ({
  nickname,
  email,
  pendingRequestsCount = 0,
  onNotificationPress,
  onNavigateProfile,
  showDivider = true,
}) => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const logout = useAuthStore(state => state.logout);
  const user = useAuthStore(state => state.user);
  const { data: unreadMessages = 0 } = useUnreadMessageCount(!!user);
  const openLoginSheet = useProfileLoginSheetStore(state => state.open);
  const { disconnect } = useWebSocket();
  const [menuVisible, setMenuVisible] = useState(false);
  const [menuPosition, setMenuPosition] = useState({
    top: 0,
    right: 16,
  });
  const profileRef = useRef<View>(null);
  const overlayRef = useRef<View>(null);

  const [reduceMotion, setReduceMotion] = useState(false);
  const scaleAnim = useRef(new Animated.Value(MENU_START_SCALE)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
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

  useEffect(() => {
    if (menuVisible) {
      if (reduceMotion) {
        scaleAnim.setValue(1);
        opacityAnim.setValue(1);
        return;
      }
      scaleAnim.setValue(MENU_START_SCALE);
      opacityAnim.setValue(0);
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 180,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 140,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      scaleAnim.setValue(MENU_START_SCALE);
      opacityAnim.setValue(0);
    }
  }, [menuVisible, reduceMotion, scaleAnim, opacityAnim]);

  const positionMenu = (
    originX = 0,
    originY = 0,
    screenWidth = Dimensions.get('window').width,
  ) => {
    profileRef.current?.measureInWindow((pageX, pageY, width, height) => {
      const right = Math.max(
        normalize(16),
        screenWidth - (pageX - originX + width),
      );
      // 측정값은 상태 표시줄 아래부터 센다. 전체 화면을 덮는 모달 좌표로 맞춘다.
      setMenuPosition({
        top: pageY - originY + insets.top + height + normalize(4),
        right,
      });
      setMenuVisible(true);
    });
  };

  const handleProfilePress = () => positionMenu();

  const handleMenuItemPress = (action: 'profile' | 'logout') => {
    setMenuVisible(false);
    setTimeout(() => {
      if (action === 'profile') {
        if (onNavigateProfile) {
          onNavigateProfile();
        } else {
          navigation.navigate('Profile');
        }
      } else if (action === 'logout') {
        // 스토리북처럼 WebSocketProvider 밖에서 렌더될 수 있어 존재할 때만 끊는다
        disconnect?.();
        logout();
      }
    }, 150);
  };

  // 로고는 앱의 첫 화면으로 돌아가는 자리다. 입력하던 값을 지우지는 않는다 —
  // 잘못 눌렀을 때 고르던 여행지와 날짜가 사라지면 손해가 크다.
  const handleLogoPress = () => {
    navigation.navigate('MainTabs', { screen: INITIAL_TAB });
  };

  return (
    <View
      style={[
        styles.topBar,
        !showDivider && styles.topBarNoDivider,
        {
          height: TOP_BAR_METRICS.height + insets.top,
          paddingTop: insets.top,
        },
      ]}
    >
      <TouchableOpacity
        style={styles.logoButton}
        onPress={handleLogoPress}
        activeOpacity={0.7}
        hitSlop={{ top: 10, bottom: 10, left: 8, right: 16 }}
        accessibilityRole="button"
        accessibilityLabel="일정 생성으로 이동"
      >
        <Logo width={normalize(95)} height={normalize(21)} />
      </TouchableOpacity>
      <View style={styles.topIcons}>
        {!user ? (
          <TouchableOpacity
            style={styles.loginButton}
            onPress={openLoginSheet}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="로그인"
          >
            <Text style={styles.loginButtonText}>로그인</Text>
          </TouchableOpacity>
        ) : (
          <>
            <TouchableOpacity
              onPress={onNotificationPress}
              style={styles.bellButton}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessibilityRole="button"
              accessibilityLabel={
                pendingRequestsCount > 0 ? `알림 ${pendingRequestsCount}건` : '알림'
              }
            >
              <Bell
                size={24}
                color={tokens.colors.text}
                strokeWidth={1.6}
              />
              {pendingRequestsCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{pendingRequestsCount}</Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation.navigate('Social')}
              style={styles.bellButton}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessibilityRole="button"
              accessibilityLabel={
                unreadMessages > 0
                  ? `친구·쪽지, 안 읽은 쪽지 ${unreadMessages}개`
                  : '친구·쪽지'
              }
            >
              <Mail size={24} color={tokens.colors.text} strokeWidth={1.6} />
              {unreadMessages > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {unreadMessages > 99 ? '99+' : unreadMessages}
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.profileButton}
              onPress={handleProfilePress}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel={`${nickname || '사용자'}님 메뉴 열기`}
              accessibilityState={{ expanded: menuVisible }}
            >
              <View
                ref={profileRef}
                collapsable={false}
                style={[styles.userAvatar, menuVisible && styles.userAvatarActive]}
              >
                <FallbackImage
                  uri={email ? gravatarUrl(email, 100) : null}
                  style={styles.avatarImage}
                  accessible={false}
                  fallback={
                    <UserIcon
                      size={normalize(14)}
                      color={tokens.colors.textTertiary}
                    />
                  }
                />
              </View>
            </TouchableOpacity>
          </>
        )}
      </View>

      <Modal
        visible={menuVisible}
        transparent={true}
        animationType="fade"
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        onShow={() =>
          overlayRef.current?.measureInWindow((x, y, width) =>
            positionMenu(x, y, width),
          )
        }
        onRequestClose={() => setMenuVisible(false)}
      >
        <View
          ref={overlayRef}
          testID="profile-menu-overlay"
          collapsable={false}
          style={styles.modalOverlay}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setMenuVisible(false)}
            accessibilityRole="button"
            accessibilityLabel="프로필 메뉴 닫기"
          />
          <Animated.View
            testID="profile-menu"
            style={[
              styles.dropdownMenu,
              { top: menuPosition.top, right: menuPosition.right },
              reduceMotion
                ? null
                : {
                    opacity: opacityAnim,
                    transform: [{ scale: scaleAnim }],
                  },
            ]}
          >
            <View style={styles.accountInfo}>
              <View style={styles.accountAvatar}>
                <FallbackImage
                  uri={email ? gravatarUrl(email, 80) : null}
                  style={styles.avatarImage}
                  accessible={false}
                  fallback={
                    <UserIcon
                      size={normalize(18)}
                      color={tokens.colors.textTertiary}
                    />
                  }
                />
              </View>
              <View style={styles.accountTextGroup}>
                <Text style={styles.accountName} numberOfLines={1}>
                  {nickname || '사용자'}
                </Text>
                {!!email && (
                  <Text
                    style={styles.accountEmail}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.6}
                  >
                    {email}
                  </Text>
                )}
              </View>
            </View>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => handleMenuItemPress('profile')}
              accessibilityRole="button"
              accessibilityLabel="마이페이지"
              activeOpacity={0.65}
            >
              <Text style={styles.menuText}>마이페이지</Text>
              <ChevronRight
                size={normalize(16)}
                color={tokens.colors.textTertiary}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => handleMenuItemPress('logout')}
              accessibilityRole="button"
              accessibilityLabel="로그아웃"
              activeOpacity={0.65}
            >
              <Text style={styles.logoutText}>로그아웃</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: TOP_BAR_METRICS.horizontalPadding,
    backgroundColor: tokens.colors.white,
    borderBottomWidth: 1,
    borderBottomColor: tokens.colors.border,
    zIndex: 10,
  },
  topBarNoDivider: {
    borderBottomWidth: 0,
  },
  logoButton: {
    minHeight: TOP_BAR_METRICS.actionSize,
    justifyContent: 'center',
  },
  topIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  loginButton: {
    minHeight: TOP_BAR_METRICS.actionSize,
    paddingHorizontal: normalize(12),
    justifyContent: 'center',
  },
  loginButtonText: {
    fontSize: normalize(15),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.primary,
  },
  profileButton: {
    width: TOP_BAR_METRICS.actionSize,
    height: TOP_BAR_METRICS.actionSize,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userAvatar: {
    width: normalize(28),
    height: normalize(28),
    borderRadius: normalize(14),
    backgroundColor: tokens.colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  userAvatarActive: {
    borderColor: tokens.colors.primary,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  bellButton: {
    width: TOP_BAR_METRICS.actionSize,
    height: TOP_BAR_METRICS.actionSize,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badge: {
    position: 'absolute',
    top: normalize(6),
    right: normalize(4),
    backgroundColor: tokens.tones.danger.fg,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: tokens.colors.white,
  },
  badgeText: {
    color: 'white',
    fontSize: 10,
    fontFamily: 'Pretendard-Bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(12, 15, 20, 0.28)',
  },
  dropdownMenu: {
    position: 'absolute',
    // 창이 아바타에서 열린 것으로 보이도록 크기 변화의 기준점을 오른쪽 위로 둔다.
    transformOrigin: 'top right',
    backgroundColor: tokens.colors.white,
    borderRadius: normalize(18),
    paddingHorizontal: normalize(10),
    paddingTop: normalize(10),
    // 마지막 줄 안쪽 여백이 이미 있어 아래는 위보다 적게 둔다.
    paddingBottom: normalize(4),
    width: normalize(208),
    maxWidth: '90%',
    shadowColor: tokens.colors.text,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 8,
  },
  accountInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(10),
    paddingHorizontal: normalize(4),
    paddingTop: normalize(2),
    paddingBottom: normalize(10),
    marginBottom: normalize(2),
    borderBottomWidth: 1,
    borderBottomColor: tokens.colors.border,
  },
  accountAvatar: {
    width: normalize(36),
    height: normalize(36),
    borderRadius: normalize(18),
    backgroundColor: tokens.colors.borderLight,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  accountTextGroup: {
    flex: 1,
    justifyContent: 'center',
  },
  accountName: {
    fontSize: normalize(15),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.text,
    letterSpacing: -0.2,
  },
  accountEmail: {
    marginTop: normalize(2),
    fontSize: normalize(12),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textMuted,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: normalize(44),
    paddingVertical: normalize(6),
    paddingHorizontal: normalize(4),
    borderRadius: normalize(12),
    gap: normalize(10),
  },
  menuText: {
    flex: 1,
    fontSize: normalize(15),
    color: tokens.colors.text,
    fontFamily: tokens.fontFamily.medium,
  },
  logoutText: {
    fontSize: normalize(15),
    color: tokens.tones.danger.fg,
    fontFamily: tokens.fontFamily.medium,
  },
});

export default React.memo(Header);
