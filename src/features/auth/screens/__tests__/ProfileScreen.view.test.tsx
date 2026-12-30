import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { BackHandler, Text, TextInput, TouchableOpacity } from 'react-native';
import ProfileScreenView from '../ProfileScreen.view';
import { styles } from '../ProfileScreen.styles';
import PopupModal from '../../../../components/common/PopupModal';
import { verifyNicknameAvailable } from '../../../../api/auth';

const mockSetQueryData = jest.fn();
const mockShowAlert = jest.fn();
const mockChecklists: Record<string, { isChecked: boolean }[]> = {};
let mockNotificationOn: boolean | null = null;
const mockVerifyNicknameAvailable =
  verifyNicknameAvailable as jest.MockedFunction<
    typeof verifyNicknameAvailable
  >;

let mockIsFocused = true;
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    isFocused: () => mockIsFocused,
    canGoBack: () => true,
    goBack: jest.fn(),
    navigate: jest.fn(),
    popTo: jest.fn(),
  }),
}));

jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({
    setQueryData: mockSetQueryData,
    invalidateQueries: jest.fn(),
  }),
}));

jest.mock('../../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert }),
}));

jest.mock('../../../../components/common', () => ({
  LoadingSpinner: () => null,
  MenuModal: () => null,
  ShareModal: () => null,
  UpdatePasswordModal: () => null,
  UpdateThemeModal: () => null,
  UpdateValueModal: () => null,
}));

jest.mock('../../../../components/ui', () => ({
  UnderlineTabs: jest.requireActual('../../../../components/ui/UnderlineTabs')
    .default,
  EmptyState: jest.requireActual('../../../../components/ui/EmptyState')
    .default,
}));
jest.mock(
  '../../../itinerary/components/checklist/ChecklistSheet',
  () => () => null,
);
jest.mock('../../../itinerary/hooks/useChecklistQueries', () => ({
  useChecklist: (planId: string) => ({ data: mockChecklists[planId] }),
}));
jest.mock('../../../../api/trips', () => ({
  PLAN_NAME_MAX_LENGTH: 30,
  deletePlans: jest.fn(),
  leaveAsEditor: jest.fn(),
}));
jest.mock('../../../../api/auth', () => ({
  verifyNicknameAvailable: jest.fn(),
}));
jest.mock('../../../../components/common/FallbackImage', () => () => null);
jest.mock('../../../../hooks/useNotificationPermission', () => ({
  useNotificationPermission: () => mockNotificationOn,
}));
jest.mock('../../components/ProfileActivitySections', () => {
  const react = require('react');
  return {
    ACTIVITY_TABS: [
      { key: 'logs', label: '여행기' },
      { key: 'posts', label: '게시글' },
      { key: 'likes', label: '추천한 글' },
      { key: 'comments', label: '댓글' },
    ],
    ProfileActivityList: (props: any) =>
      react.createElement('ProfileActivityList', props),
  };
});
jest.mock('../../components/PrivacyPolicyModal', () => {
  const react = require('react');
  return function MockPrivacyPolicyModal(props: any) {
    return react.createElement('PrivacyPolicyModal', props);
  };
});

jest.mock('react-native-linear-gradient', () => () => null);
jest.mock('react-native-date-picker', () => () => null);

const BASE_PROPS = {
  loading: false,
  loadError: false,
  onRetryLoad: jest.fn(),
  user: {
    name: 'Mate',
    email: 'mate@example.com',
    profileImageUrl: '',
    profilePublic: false,
    birthdate: '',
    gender: '',
    preferredThemes: [],
    socialLogin: false,
    myPlans: [],
  },
  isThemeModalVisible: false,
  setThemeModalVisible: jest.fn(),
  isPasswordModalVisible: false,
  setPasswordModalVisible: jest.fn(),
  handleUpdateNickname: jest.fn(),
  handleUpdateBirthdate: jest.fn(),
  handleUpdateGender: jest.fn(),
  handleUpdateTheme: jest.fn(),
  handleUpdatePassword: jest.fn(),
  handleResign: jest.fn(),
  onRenamePlan: jest.fn(),
  onChangeProfileImage: jest.fn(),
  onDeleteProfileImage: jest.fn(),
  isProfileImageUpdating: false,
};

function textOf(tree: renderer.ReactTestRenderer): string {
  return JSON.stringify(tree.toJSON());
}

describe('ProfileScreenView 탭', () => {
  it('받아 둔 체크리스트가 없으면 0/0이라고 하지 않고 여는 길만 둔다', () => {
    mockChecklists.invited = [{ isChecked: true }, { isChecked: false }];
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ProfileScreenView
          {...(BASE_PROPS as any)}
          scrollToItinerary
          user={{
            ...BASE_PROPS.user,
            myPlans: [
              {
                planId: 'mine',
                planName: '내 제주 여행',
                isShared: false,
                startDate: '2099.09.01',
                endDate: '2099.09.03',
              },
              {
                planId: 'invited',
                planName: '함께 부산 여행',
                isShared: true,
                startDate: '2099.10.01',
                endDate: '2099.10.03',
              },
            ],
          }}
        />,
      );
    });
    const body = textOf(tree!);
    delete mockChecklists.invited;
    expect(body).not.toContain('0/0');
    expect(body).toContain('2/4');
    expect(body).toContain('체크리스트 열기');
    expect(body).toContain('나의 일정');
    expect(body).toContain('초대받은 일정');
    act(() => tree!.unmount());
  });

  it('그냥 열면 웹 차림표와 같이 프로필 탭이 켜진다', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ProfileScreenView {...(BASE_PROPS as any)} />);
    });

    const body = textOf(tree!);
    expect(body).toContain('내 취향');
    expect(body).not.toContain('일정 관리');
    act(() => tree!.unmount());
  });

  // 일정 화면에서 "일정 자리로 굴려 달라"며 넘어온 길은 여행 탭이 켜져 있어야
  // 굴릴 자리가 생긴다. 프로필 탭에서 열리면 아무 일도 일어나지 않는다.
  it('일정 자리로 굴리라고 넘어오면 여행 탭이 켜진다', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ProfileScreenView {...(BASE_PROPS as any)} scrollToItinerary />,
      );
    });

    const body = textOf(tree!);
    expect(body).toContain('일정 관리');
    expect(body).not.toContain('내 취향');
    act(() => tree!.unmount());
  });
});

describe('ProfileScreenView 한 화면', () => {
  const withPlans = {
    ...BASE_PROPS.user,
    myPlans: [
      {
        planId: 'soon',
        planName: '강릉 바다 여행',
        isShared: false,
        startDate: '2099.09.01',
        endDate: '2099.09.03',
      },
      {
        planId: 'past',
        planName: '지난 여행',
        isShared: false,
        startDate: '2000.01.01',
        endDate: '2000.01.02',
      },
    ],
  };

  it('탭 없이 일정 카드와 내 활동 줄을 첫 화면에 보여 주고 지난 일정은 숨긴다', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ProfileScreenView {...(BASE_PROPS as any)} user={withPlans} />,
      );
    });

    const body = textOf(tree!);
    expect(body).toContain('강릉 바다 여행');
    expect(body).not.toContain('지난 여행');
    expect(body).toContain('내 활동');
    expect(body).toContain('추천한 글');
    expect(body).not.toContain('커뮤니티 활동');
    act(() => tree!.unmount());
  });

  it('일정 전체 보기를 누르면 일정 페이지로 열리고 뒤로 가면 첫 화면으로 돌아온다', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ProfileScreenView {...(BASE_PROPS as any)} user={withPlans} />,
      );
    });

    const openAll = tree!.root.findByProps({
      accessibilityLabel: '일정 전체 보기',
    });
    act(() => openAll.props.onPress());
    expect(textOf(tree!)).toContain('일정 관리');
    expect(textOf(tree!)).not.toContain('내 취향');

    const back = tree!.root.findByProps({ accessibilityLabel: '뒤로 가기' });
    act(() => back.props.onPress());
    expect(textOf(tree!)).toContain('내 취향');
    act(() => tree!.unmount());
  });

  it('일정 페이지 위에 다른 화면이 열려 있으면 휴대폰 뒤로 가기를 가로채지 않는다', () => {
    const listen = jest.spyOn(BackHandler, 'addEventListener');
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ProfileScreenView {...(BASE_PROPS as any)} user={withPlans} />,
      );
    });
    act(() =>
      tree!.root
        .findByProps({ accessibilityLabel: '일정 전체 보기' })
        .props.onPress(),
    );
    const pressBack = listen.mock.calls.at(-1)![1];

    mockIsFocused = false;
    expect(pressBack()).toBe(false);
    expect(textOf(tree!)).toContain('일정 관리');

    mockIsFocused = true;
    act(() => {
      expect(pressBack()).toBe(true);
    });
    expect(textOf(tree!)).toContain('내 취향');
    listen.mockRestore();
    act(() => tree!.unmount());
  });

  it('첫 화면에는 계정·도움을 두지 않고 설정 단추로 설정 페이지를 연다', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ProfileScreenView {...(BASE_PROPS as any)} />);
    });

    expect(textOf(tree!)).not.toContain('로그아웃');
    expect(textOf(tree!)).not.toContain('회원탈퇴');

    act(() => {
      tree!.root.findByProps({ accessibilityLabel: '설정' }).props.onPress();
    });
    const body = textOf(tree!);
    expect(body).toContain('로그아웃');
    expect(body).toContain('회원탈퇴');
    expect(body).not.toContain('내 취향');

    act(() => {
      tree!.root
        .findByProps({ accessibilityLabel: '뒤로 가기' })
        .props.onPress();
    });
    expect(textOf(tree!)).toContain('내 취향');
    act(() => tree!.unmount());
  });

  it('추천한 글 줄을 누르면 활동 페이지의 그 탭이 바로 열린다', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ProfileScreenView {...(BASE_PROPS as any)} />);
    });

    const row = tree!.root.findByProps({ accessibilityLabel: '추천한 글' });
    act(() => row.props.onPress());
    expect(
      tree!.root.findByType('ProfileActivityList' as any).props.tab,
    ).toBe('likes');
    expect(textOf(tree!)).not.toContain('내 취향');
    expect(textOf(tree!)).toContain('내 활동');
    act(() => tree!.unmount());
  });
});

describe('ProfileScreenView 일정 관리', () => {
  const plan = (planId: string, past = false) => ({
    planId,
    planName: planId,
    isShared: false,
    startDate: past ? '2000.01.01' : '2099.09.01',
    endDate: past ? '2000.01.02' : '2099.09.03',
  });
  const pressable = (tree: renderer.ReactTestRenderer, text: string) =>
    tree.root
      .findAllByType(TouchableOpacity)
      .find(
        node =>
          node.props.accessibilityLabel === text ||
          node
            .findAllByType(Text)
            .some(item => [item.props.children].flat().join('') === text),
      )!;
  const press = (tree: renderer.ReactTestRenderer, text: string) =>
    act(() => pressable(tree, text).props.onPress());

  it('전체 선택은 보고 있는 탭의 일정만 고르고, 탭을 바꾸면 고른 것을 푼다', () => {
    mockShowAlert.mockClear();
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ProfileScreenView
          {...(BASE_PROPS as any)}
          scrollToItinerary
          user={{
            ...BASE_PROPS.user,
            myPlans: [plan('a'), plan('b'), plan('old', true)],
          }}
        />,
      );
    });
    press(tree, '일정 관리');
    expect(pressable(tree, '삭제').props.disabled).toBe(true);

    press(tree, '전체 선택');
    press(tree, '2개 삭제');
    expect(mockShowAlert).toHaveBeenCalledWith(
      expect.objectContaining({ title: '고른 일정 2개를 삭제할까요?' }),
    );

    press(tree, '지난 일정');
    expect(pressable(tree, '삭제').props.disabled).toBe(true);
    act(() => tree.unmount());
  });
});

describe('ProfileScreenView 설정', () => {
  it('프로필 공개를 켜고 끄며 알림이 켜져 있는지 보여 준다', () => {
    mockNotificationOn = false;
    const onToggleProfilePublic = jest.fn();
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ProfileScreenView
          {...(BASE_PROPS as any)}
          onToggleProfilePublic={onToggleProfilePublic}
        />,
      );
    });
    act(() =>
      tree.root.findByProps({ accessibilityLabel: '설정' }).props.onPress(),
    );
    const toggle = tree.root
      .findAllByType(TouchableOpacity)
      .find(node => node.props.accessibilityRole === 'switch')!;
    expect(toggle.props.accessibilityState.checked).toBe(false);
    act(() => toggle.props.onPress());
    expect(onToggleProfilePublic).toHaveBeenCalledTimes(1);
    expect(textOf(tree)).toContain('꺼짐');
    mockNotificationOn = null;
    act(() => tree.unmount());
  });
});

describe('ProfileScreenView 오프라인', () => {
  it('인터넷이 없어 멈춘 상태면 빈 프로필 대신 연결 안내를 보여 준다', () => {
    const onRetryOffline = jest.fn();
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ProfileScreenView
          {...(BASE_PROPS as any)}
          offline
          onRetryOffline={onRetryOffline}
        />,
      );
    });

    const body = textOf(tree);
    expect(body).toContain('인터넷에 연결되어 있지 않아요');
    expect(body).not.toContain('내 취향');
    expect(body).not.toContain('이메일 없음');

    const retry = tree.root.findByProps({ accessibilityLabel: '다시 시도' });
    act(() => retry.props.onPress());
    expect(onRetryOffline).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });
});

describe('ProfileScreenView profile save', () => {
  beforeEach(() => {
    mockVerifyNicknameAvailable.mockReset();
  });

  it('닉네임 확인 결과를 입력칸 바로 아래에 보여 준다', async () => {
    mockVerifyNicknameAvailable.mockResolvedValue(true);
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ProfileScreenView {...(BASE_PROPS as any)} />);
    });
    act(() =>
      tree.root
        .findAllByType(TouchableOpacity)
        .find(node => node.props.style === styles.editButton)!
        .props.onPress(),
    );
    const nickname = tree.root.findByProps({ accessibilityLabel: '닉네임' });
    act(() => nickname.props.onChangeText('Trip'));
    await act(async () => {
      await tree.root
        .findByProps({
          accessibilityLabel: '닉네임 중복 확인',
        })
        .props.onPress();
    });

    expect(textOf(tree)).toContain('사용할 수 있는 닉네임이에요.');
    act(() => tree.unmount());
  });

  it('확인 중 닉네임이 바뀌면 이전 확인 결과를 표시하지 않는다', async () => {
    let resolveCheck!: (available: boolean) => void;
    mockVerifyNicknameAvailable.mockImplementation(
      () =>
        new Promise(resolve => {
          resolveCheck = resolve;
        }),
    );
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ProfileScreenView {...(BASE_PROPS as any)} />);
    });
    act(() =>
      tree.root
        .findAllByType(TouchableOpacity)
        .find(node => node.props.style === styles.editButton)!
        .props.onPress(),
    );
    const nickname = tree.root.findByProps({ accessibilityLabel: '닉네임' });
    act(() => nickname.props.onChangeText('Trip'));
    act(() => {
      tree.root
        .findByProps({
          accessibilityLabel: '닉네임 중복 확인',
        })
        .props.onPress();
    });
    act(() => nickname.props.onChangeText('NewTrip'));
    await act(async () => resolveCheck(true));

    expect(textOf(tree)).not.toContain('사용할 수 있는 닉네임이에요.');
    act(() => tree.unmount());
  });

  it('asks before discarding edits but allows closing restored values', () => {
    mockShowAlert.mockClear();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ProfileScreenView {...(BASE_PROPS as any)} />);
    });
    act(() =>
      tree!.root
        .findAllByType(TouchableOpacity)
        .find(node => node.props.style === styles.editButton)!
        .props.onPress(),
    );
    const saveDisabled = () =>
      tree!.root
        .findAllByType(TouchableOpacity)
        .find(node => node.props.accessibilityLabel === '변경사항 저장')!.props
        .disabled;
    expect(saveDisabled()).toBe(true);
    const nickname = () =>
      tree!.root
        .findAllByType(TextInput)
        .find(node => node.props.maxLength !== undefined)!;
    const modal = () =>
      tree!.root.findAllByType(PopupModal).find(node => node.props.visible)!;
    act(() => nickname().props.onChangeText('Trip'));
    expect(saveDisabled()).toBe(false);
    act(() => modal().props.onClose());
    expect(mockShowAlert).toHaveBeenCalledWith(
      expect.objectContaining({ title: '저장하지 않고 닫을까요?' }),
    );
    expect(modal()).toBeDefined();
    mockShowAlert.mockClear();
    act(() => nickname().props.onChangeText('Mate'));
    act(() => modal().props.onClose());
    expect(mockShowAlert).not.toHaveBeenCalled();
    expect(modal()).toBeUndefined();
    act(() => tree!.unmount());
  });

  it('keeps unsaved fields after a partial save and retries only those fields', async () => {
    mockShowAlert.mockClear();
    const handleUpdateNickname = jest.fn().mockResolvedValue(undefined);
    const handleUpdateGender = jest
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(undefined);
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ProfileScreenView
          {...(BASE_PROPS as any)}
          handleUpdateNickname={handleUpdateNickname}
          handleUpdateGender={handleUpdateGender}
        />,
      );
    });
    act(() =>
      tree!.root
        .findAllByType(TouchableOpacity)
        .find(node => node.props.style === styles.editButton)!
        .props.onPress(),
    );
    act(() =>
      tree!.root
        .findAllByType(TextInput)
        .find(node => node.props.maxLength !== undefined)!
        .props.onChangeText('Trip'),
    );
    act(() =>
      tree!.root
        .findAllByType(TouchableOpacity)
        .filter(node => node.props.accessibilityRole === 'radio')[1]
        .props.onPress(),
    );
    const save = () =>
      tree!.root
        .findAllByType(TouchableOpacity)
        .find(node => node.props.accessibilityLabel === '변경사항 저장')!
        .props.onPress();
    await act(async () => {
      await save();
    });
    expect(mockShowAlert).toHaveBeenCalledWith(
      expect.objectContaining({
        title: '일부만 저장됐어요',
        message: expect.stringContaining('닉네임'),
      }),
    );
    await act(async () => {
      await save();
    });
    expect(handleUpdateNickname).toHaveBeenCalledTimes(1);
    expect(handleUpdateGender).toHaveBeenCalledTimes(2);
    act(() => tree!.unmount());
  });

  it('submits profile changes only once for same-render presses', async () => {
    let resolveUpdate: (() => void) | undefined;
    const pendingUpdate = new Promise<void>(resolve => {
      resolveUpdate = resolve;
    });
    const handleUpdateNickname = jest.fn(() => pendingUpdate);

    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ProfileScreenView
          loading={false}
          loadError={false}
          onRetryLoad={jest.fn()}
          user={{
            name: 'Mate',
            email: 'mate@example.com',
            profileImageUrl: '',
            profilePublic: false,
            birthdate: '',
            gender: '',
            preferredThemes: [],
            socialLogin: false,
            myPlans: [],
          }}
          isThemeModalVisible={false}
          setThemeModalVisible={jest.fn()}
          isPasswordModalVisible={false}
          setPasswordModalVisible={jest.fn()}
          handleUpdateNickname={handleUpdateNickname}
          handleUpdateBirthdate={jest.fn()}
          handleUpdateGender={jest.fn()}
          handleUpdateTheme={jest.fn()}
          handleUpdatePassword={jest.fn()}
          handleResign={jest.fn()}
          onRenamePlan={jest.fn()}
          onChangeProfileImage={jest.fn()}
          onDeleteProfileImage={jest.fn()}
          isProfileImageUpdating={false}
        />,
      );
    });

    const editButton = tree!.root
      .findAllByType(TouchableOpacity)
      .find(node => node.props.style === styles.editButton)!;
    act(() => editButton.props.onPress());
    const nicknameInput = tree!.root
      .findAllByType(TextInput)
      .find(node => node.props.maxLength !== undefined)!;
    act(() => nicknameInput.props.onChangeText('Trip'));
    const saveButton = tree!.root
      .findAllByType(TouchableOpacity)
      .find(node => node.props.accessibilityLabel === '변경사항 저장')!;

    let first: Promise<unknown>;
    let second: Promise<unknown>;
    act(() => {
      first = saveButton.props.onPress();
      second = saveButton.props.onPress();
    });

    await act(async () => {
      resolveUpdate?.();
      await Promise.all([first!, second!]);
    });
    act(() => tree!.unmount());
    expect(handleUpdateNickname).toHaveBeenCalledTimes(1);
  });

  it('개인정보 처리방침 버튼을 누르면 개인정보 처리방침 모달이 열린다', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ProfileScreenView
          {...BASE_PROPS}
          user={{
            id: '1',
            email: 'test@example.com',
            name: '김여행',
            socialLogin: false,
          }}
          isThemeModalVisible={false}
          setThemeModalVisible={jest.fn()}
          isPasswordModalVisible={false}
          setPasswordModalVisible={jest.fn()}
          handleUpdateNickname={jest.fn()}
          handleUpdateBirthdate={jest.fn()}
          handleUpdateGender={jest.fn()}
          handleUpdateTheme={jest.fn()}
          handleUpdatePassword={jest.fn()}
          handleResign={jest.fn()}
          handleLogout={jest.fn()}
          onRenamePlan={jest.fn()}
          onChangeProfileImage={jest.fn()}
          onDeleteProfileImage={jest.fn()}
          isProfileImageUpdating={false}
        />,
      );
    });

    // 개인정보 처리방침은 설정 페이지에 있다.
    act(() => {
      tree!.root.findByProps({ accessibilityLabel: '설정' }).props.onPress();
    });

    const privacyButton = tree!.root
      .findAllByType(TouchableOpacity)
      .find(node => node.props.accessibilityLabel === '개인정보 처리방침')!;
    expect(privacyButton).toBeDefined();

    act(() => {
      privacyButton.props.onPress();
    });

    const modal = tree!.root.findByType('PrivacyPolicyModal' as any);
    expect(modal.props.visible).toBe(true);
    expect(modal.props.variant).toBe('policy');

    act(() => tree!.unmount());
  });
});
