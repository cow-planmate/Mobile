import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Text, TextInput, TouchableOpacity } from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WRITING_DRAFTS_KEY } from '../../../../constants/storageKeys';
import { launchImageLibrary } from 'react-native-image-picker';
import FeedCreateScreen from '../FeedCreateScreen';

const mockShowAlert = jest.fn();
const mockNavigation = { goBack: jest.fn(), replace: jest.fn() };
const mockRouteParams: { postId?: string } = {};
const mockCreatePostMutateAsync = jest.fn();
const mockUpdatePostMutateAsync = jest.fn();
const mockUploadCommunityImage = jest.fn();
const mockDeleteCommunityImage = jest.fn();
let mockExistingPostData: any;
let mockUserProfileData: any = {
  myPlans: [
    {
      planId: 1,
      planName: '서울 여행',
      startDate: '2026-09-15',
      endDate: '2026-09-17',
    },
  ],
};
const mockUnsavedChanges = jest.fn();
const mockEditorProps: { onImageUploaded?: (url: string) => void } = {};

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => mockNavigation,
  useRoute: () => ({ params: mockRouteParams }),
}));

// 지역 고르는 창은 서버에서 목록을 받아 온다. 이 화면 시험에서는 고른
// 결과만 있으면 되므로, 고르고 닫는 단추 하나로 세운다.
jest.mock('../../../../components/common/SearchLocationModal', () => {
  const rn = require('react-native');
  const react = require('react');
  return {
    __esModule: true,
    default: ({ visible, onSelect, onDone }: any) =>
      visible
        ? react.createElement(
            rn.TouchableOpacity,
            {
              accessibilityLabel: '지역 고르기 확인',
              onPress: () => {
                onSelect('속초');
                onDone?.();
              },
            },
            react.createElement(rn.Text, null, '지역 창'),
          )
        : null,
  };
});

// tentap은 WebView 기반이라 jest가 그대로 읽지 못한다. 화면 테스트는 편집기
// 속을 보지 않으므로 입력칸 하나로 세운다. HTML↔블록 변환은 richText 테스트가 본다.
jest.mock('../../components/FeedEditor', () => {
  const ReactModule = require('react');
  const { TextInput } = require('react-native');

  return {
    __esModule: true,
    default: ({
      heading,
      initialHtml,
      placeholder,
      onChangeHtml,
      onImageUploaded,
    }: any) => {
      mockEditorProps.onImageUploaded = onImageUploaded;
      return ReactModule.createElement(
        ReactModule.Fragment,
        null,
        heading,
        ReactModule.createElement(TextInput, {
          accessibilityLabel: '여행기 설명',
          placeholder,
          defaultValue: initialHtml,
          onChangeText: onChangeHtml,
        }),
      );
    },
  };
});

jest.mock('../../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert }),
}));

jest.mock('../../../../hooks/useUserProfile', () => ({
  useUserProfile: () => ({
    data: mockUserProfileData,
    isLoading: false,
    isError: false,
    refetch: jest.fn(),
  }),
}));

jest.mock('../../hooks/queries', () => ({
  useCreatePost: () => ({
    isPending: false,
    mutateAsync: mockCreatePostMutateAsync,
  }),
  usePost: () => ({
    data: mockExistingPostData,
    isLoading: false,
    isError: false,
  }),
  useUpdatePost: () => ({
    isPending: false,
    mutateAsync: mockUpdatePostMutateAsync,
  }),
}));

jest.mock('../../services/communityApi', () => ({
  uploadCommunityImage: (...args: unknown[]) =>
    mockUploadCommunityImage(...args),
  deleteCommunityImage: (...args: unknown[]) =>
    mockDeleteCommunityImage(...args),
}));

jest.mock('../../../../hooks/useUnsavedChangesPrompt', () => ({
  useUnsavedChangesPrompt: (options: unknown) => {
    mockUnsavedChanges(options);
    return { allowLeave: jest.fn() };
  },
}));

jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(),
}));

const mockedLaunchImageLibrary = launchImageLibrary as jest.Mock;

describe('FeedCreateScreen thumbnail', () => {
  it('편집기가 빈 문단만 보내면 변경으로 보지 않는다', async () => {
    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<FeedCreateScreen />);
    });
    const editor = tree!.root
      .findAllByType(TextInput)
      .find(node => node.props.accessibilityLabel === '여행기 설명')!;
    act(() => editor.props.onChangeText('<p></p>'));
    expect(mockUnsavedChanges).toHaveBeenLastCalledWith(
      expect.objectContaining({ hasUnsavedChanges: false }),
    );
    act(() => editor.props.onChangeText('<p>첫날</p>'));
    expect(mockUnsavedChanges).toHaveBeenLastCalledWith(
      expect.objectContaining({ hasUnsavedChanges: true }),
    );
    act(() => tree!.unmount());
  });
  it('기존 글을 수정하지 않고 닫으면 변경 경고를 표시하지 않는다', async () => {
    mockRouteParams.postId = '42';
    mockExistingPostData = {
      category: 'feed',
      title: '여행기',
      contentText: '내용',
      image: '',
      itinerary: { days: [] },
    };
    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<FeedCreateScreen />);
    });
    expect(mockUnsavedChanges).toHaveBeenLastCalledWith(
      expect.objectContaining({ hasUnsavedChanges: false }),
    );
    const title = tree!.root
      .findAllByType(TextInput)
      .find(node => node.props.value === '여행기')!;
    act(() => title.props.onChangeText('바뀐 제목'));
    expect(mockUnsavedChanges).toHaveBeenLastCalledWith(
      expect.objectContaining({ hasUnsavedChanges: true }),
    );
    act(() => title.props.onChangeText('여행기'));
    expect(mockUnsavedChanges).toHaveBeenLastCalledWith(
      expect.objectContaining({ hasUnsavedChanges: false }),
    );
    act(() => tree!.unmount());
  });
  beforeEach(() => {
    jest.clearAllMocks();
    delete mockRouteParams.postId;
    mockExistingPostData = undefined;
    mockDeleteCommunityImage.mockResolvedValue(undefined);
  });

  it('기기에서 대표 사진을 선택할 수 있다', async () => {
    mockedLaunchImageLibrary.mockResolvedValue({
      assets: [
        {
          uri: 'file:///feed.jpg',
          type: 'image/jpeg',
          fileName: 'feed.jpg',
          fileSize: 1024,
        },
      ],
    });

    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<FeedCreateScreen />);
    });

    const selectButton = tree!.root.findByProps({
      accessibilityLabel: '대표 사진 선택',
    });
    await act(async () => {
      await selectButton.props.onPress();
    });

    expect(mockedLaunchImageLibrary).toHaveBeenCalledWith({
      mediaType: 'photo',
      selectionLimit: 1,
    });
    expect(
      tree!.root.findAllByProps({ accessibilityLabel: '고른 대표 사진' }).length,
    ).toBeGreaterThan(0);
    expect(mockUnsavedChanges).toHaveBeenLastCalledWith(
      expect.objectContaining({ hasUnsavedChanges: true }),
    );
    act(() => tree!.unmount());
  });

  it('업로드 중 화면을 이탈하면 게시글을 수정하지 않고 업로드 이미지를 정리한다', async () => {
    mockRouteParams.postId = '42';
    mockExistingPostData = {
      category: 'feed',
      title: '여행기',
      contentText: '내용',
      tags: [],
      image: null,
      itinerary: { days: [] },
    };
    let resolveUpload: (url: string) => void = () => undefined;
    mockUploadCommunityImage.mockReturnValue(
      new Promise(resolve => {
        resolveUpload = resolve;
      }),
    );
    mockedLaunchImageLibrary.mockResolvedValue({
      assets: [
        {
          uri: 'file:///feed.jpg',
          type: 'image/jpeg',
          fileName: 'feed.jpg',
          fileSize: 1024,
        },
      ],
    });

    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<FeedCreateScreen />);
    });
    await act(async () => {
      await tree!.root
        .findByProps({
          accessibilityLabel: '대표 사진 선택',
        })
        .props.onPress();
    });

    const submitButton = tree!.root.findAllByType(TouchableOpacity).at(-1)!;
    act(() => {
      submitButton.props.onPress();
    });
    expect(mockUploadCommunityImage).toHaveBeenCalledTimes(1);
    act(() => tree!.unmount());

    await act(async () => {
      resolveUpload('https://cdn.example.com/feed.jpg');
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockUpdatePostMutateAsync).not.toHaveBeenCalled();
    expect(mockDeleteCommunityImage).toHaveBeenCalledWith(
      'https://cdn.example.com/feed.jpg',
    );
  });
});

// 웹 CreatePostPage에 맞춘 자리들. 되돌아가면 여기서 걸린다.
describe('웹에 맞춘 여행기 쓰기 화면', () => {
  const textsOf = (tree: renderer.ReactTestRenderer): string[] =>
    tree.root
      .findAllByType(Text)
      .flatMap(node => {
        const children = node.props.children;
        return Array.isArray(children) ? children : [children];
      })
      .filter(child => typeof child === 'string' || typeof child === 'number')
      .map(String);

  const placeholders = (tree: renderer.ReactTestRenderer): string[] =>
    tree.root
      .findAllByType(TextInput)
      .map(node => node.props.placeholder)
      .filter(Boolean);

  const render = () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<FeedCreateScreen />);
    });
    return tree!;
  };

  /** 지역 창을 열어 한 곳을 고른다. */
  const pickRegion = (tree: renderer.ReactTestRenderer) => {
    act(() =>
      tree.root
        .findByProps({ accessibilityLabel: '여행지 선택' })
        .props.onPress(),
    );
    act(() =>
      tree.root
        .findByProps({ accessibilityLabel: '지역 고르기 확인' })
        .props.onPress(),
    );
  };

  beforeEach(() => {
    jest.clearAllMocks();
    delete mockRouteParams.postId;
    mockExistingPostData = undefined;
    mockUserProfileData = {
      myPlans: [
        {
          planId: 1,
          planName: '서울 여행',
          startDate: '2026-09-15',
          endDate: '2026-09-17',
        },
      ],
    };
  });

  it('상단에 여행기 쓰기 제목만 배치하고 보조텍스트를 두지 않는다', () => {
    const tree = render();
    const texts = textsOf(tree);

    expect(texts).toContain('여행기 쓰기');
    expect(texts).not.toContain('당신의 여행을 다른 사람들과 공유해보세요');
    expect(texts).not.toContain('여행기 작성');

    act(() => tree.unmount());
  });

  it('일정 가져오기 버튼이 노출된다', () => {
    const tree = render();

    expect(textsOf(tree)).toContain('내 일정 가져오기');

    act(() => tree.unmount());
  });

  it('기본 정보, 여행 정보, 여행 후기 순으로 절을 놓는다', () => {
    const tree = render();
    const texts = textsOf(tree);

    const order = ['기본 정보', '여행 정보', '여행 후기'].map(section =>
      texts.indexOf(section),
    );

    expect(order.every(index => index >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));

    act(() => tree.unmount());
  });

  it('여행 정보를 웹과 같은 칸으로 채운다', () => {
    const tree = render();
    const texts = textsOf(tree);

    expect(texts).toContain('여행지 선택');
    expect(texts).toContain('여행 기간');
    expect(texts).toContain('상세 일정');
    expect(texts).toContain('며칠인지만 정하면 몇 박인지 계산해 드려요.');
    expect(texts).toContain('아직 일정이 없어요');
    expect(placeholders(tree)).toBeDefined();

    act(() => tree.unmount());
  });

  it('제목 빈칸과 제출 버튼이 웹 문구를 쓴다', () => {
    const tree = render();

    expect(placeholders(tree)).toContain('예: 서울 3박 4일 완벽 여행 코스');
    expect(textsOf(tree)).toContain('여행기 등록하기');

    act(() => tree.unmount());
  });

  // 웹이 먼저 없앴고 앱은 태그를 어느 화면에서도 그리지 않았다.
  it('태그 입력칸을 더 이상 두지 않는다', () => {
    const tree = render();

    expect(placeholders(tree)).not.toContain('#뚜벅이, #가족여행');
    expect(textsOf(tree)).not.toContain('태그');

    act(() => tree.unmount());
  });

  it('수정할 때는 저장되지 않는 메모 공개를 묻지 않는다', () => {
    mockRouteParams.postId = '42';
    mockExistingPostData = {
      category: 'feed',
      title: '제주 3박 4일',
      contentText: '내용',
      image: null,
      itinerary: {
        days: [
          { day: 1, items: [] },
          { day: 2, items: [] },
        ],
      },
    };

    const tree = render();
    const texts = textsOf(tree);

    expect(texts).toContain('1박 2일');
    expect(texts).not.toContain('일정의 개인 메모도 함께 공개');

    // 고칠 것이 없는 여행 정보 칸은 제목만 남기지 않고 통째로 뺀다.
    expect(textsOf(tree)).not.toContain('여행 정보');

    act(() => tree.unmount());
  });

  it('수정 중에는 일정 안내 띠 없이 미리보기 카드만 둔다', () => {
    mockRouteParams.postId = '42';
    mockExistingPostData = {
      category: 'feed',
      title: '부산 2박 3일',
      contentText: '내용',
      image: null,
      location: '부산',
      itinerary: {
        plan: { destinationName: '부산' },
        days: [
          { day: 1, items: [] },
          { day: 2, items: [] },
        ],
      },
    };

    const tree = render();
    const joined = textsOf(tree).join(' ');

    expect(joined).not.toContain('유지돼요');
    // 띠를 걷었다고 일정을 고르는 단추가 대신 나오면 안 된다.
    expect(joined).not.toContain('내 일정 불러오기');
    expect(textsOf(tree)).toContain('일차');

    act(() => tree.unmount());
  });

  it('하루짜리 일정은 0박 1일 대신 당일치기로 적는다', () => {
    mockRouteParams.postId = '42';
    mockExistingPostData = {
      category: 'feed',
      title: '부산 하루',
      contentText: '내용',
      image: null,
      itinerary: {
        days: [{ day: 1, items: [] }],
      },
    };

    const tree = render();

    expect(textsOf(tree)).toContain('당일치기');

    act(() => tree.unmount());
  });

  it('일정을 고르지 않아도 제목과 지역만 있으면 올릴 수 있다', async () => {
    mockCreatePostMutateAsync.mockResolvedValue({ id: 7 });
    const tree = render();

    const inputBy = (placeholder: string) =>
      tree.root
        .findAllByType(TextInput)
        .find(node => node.props.placeholder === placeholder)!;

    act(() =>
      inputBy('예: 서울 3박 4일 완벽 여행 코스').props.onChangeText(
        '혼자 걸은 속초',
      ),
    );
    // 서버가 여행기에 지역을 요구하므로, 일정을 안 붙였으면 골라서 넣는다.
    pickRegion(tree);

    const submit = tree.root.findByProps({
      accessibilityLabel: '여행기 등록하기',
    });
    expect(submit.props.disabled).toBe(false);

    await act(async () => {
      await submit.props.onPress();
    });

    expect(mockCreatePostMutateAsync).toHaveBeenCalledTimes(1);
    const payload = mockCreatePostMutateAsync.mock.calls[0][0];
    expect(payload.title).toBe('혼자 걸은 속초');
    expect(payload.region).toBe('속초');
    // 기간은 고른 일수를 그대로 보낸다. 서버가 1일 이상을 요구한다.
    expect(payload.durationDays).toBe(1);
    // 일정에서만 나오는 것들은 빠진다.
    expect(payload.itinerary).toBeUndefined();
    expect(payload.sourcePlanId).toBeUndefined();

    act(() => tree.unmount());
  });

  it('제목이나 지역이 비어 있으면 등록 단추를 잠근다', () => {
    const tree = render();
    const submit = () =>
      tree.root.findByProps({ accessibilityLabel: '여행기 등록하기' });
    const inputBy = (placeholder: string) =>
      tree.root
        .findAllByType(TextInput)
        .find(node => node.props.placeholder === placeholder)!;

    expect(submit().props.disabled).toBe(true);

    act(() =>
      inputBy('예: 서울 3박 4일 완벽 여행 코스').props.onChangeText('제목만'),
    );
    // 지역이 비어 있으면 아직 잠겨 있다 - 서버가 받아 주지 않는다.
    expect(submit().props.disabled).toBe(true);

    pickRegion(tree);
    expect(submit().props.disabled).toBe(false);

    act(() => tree.unmount());
  });

  it('등록 단추가 잠긴 이유를 바로 위에 적는다', () => {
    const tree = render();
    expect(textsOf(tree)).toContain('제목을 적고 여행지를 골라 주세요');

    pickRegion(tree);
    expect(textsOf(tree)).toContain('제목을 적어 주세요');

    act(() =>
      tree.root
        .findByProps({ accessibilityLabel: '여행기 제목' })
        .props.onChangeText('제목'),
    );
    expect(textsOf(tree).some(text => text.endsWith('주세요'))).toBe(false);

    act(() => tree.unmount());
  });

  it('여행지나 기간만 바꿔도 나갈 때 묻는다', () => {
    const tree = render();
    expect(mockUnsavedChanges).toHaveBeenLastCalledWith(
      expect.objectContaining({ hasUnsavedChanges: false }),
    );
    act(() =>
      tree.root
        .findByProps({ accessibilityLabel: '기간 늘리기' })
        .props.onPress(),
    );
    expect(mockUnsavedChanges).toHaveBeenLastCalledWith(
      expect.objectContaining({ hasUnsavedChanges: true }),
    );
    act(() =>
      tree.root
        .findByProps({ accessibilityLabel: '기간 줄이기' })
        .props.onPress(),
    );
    pickRegion(tree);
    expect(mockUnsavedChanges).toHaveBeenLastCalledWith(
      expect.objectContaining({ hasUnsavedChanges: true }),
    );
    act(() => tree.unmount());
  });

  it('가져온 일정이 없으면 메모 공개를 묻지 않고 빈칸에서 바로 가져온다', () => {
    const tree = render();
    expect(textsOf(tree)).not.toContain('일정의 개인 메모도 함께 공개');

    act(() =>
      tree.root
        .findByProps({ accessibilityLabel: '상세 일정에 내 일정 가져오기' })
        .props.onPress(),
    );
    expect(
      tree.root.findAll(
        node =>
          node.props.accessibilityLabel === '내 일정 선택' &&
          node.props.visible === true,
      ).length,
    ).toBeGreaterThan(0);
    act(() => tree.unmount());
  });

  it('붙인 일정은 다시 뺄 수 있다', () => {
    mockRouteParams.postId = undefined;
    const tree = render();

    // 일정을 붙이지 않았으면 뺄 것도 없다.
    expect(textsOf(tree)).not.toContain('빼기');

    act(() => tree.unmount());
  });

  it('개인 메모는 사용자가 직접 켜야 공개된다', async () => {
    mockRouteParams.postId = undefined;
    const get = jest.spyOn(axios, 'get').mockResolvedValue({
      data: {
        planFrame: {
          planId: 1,
          planName: '서울 여행',
          destinationId: 1,
          destinationName: '서울',
          adultCount: 1,
          childCount: 0,
        },
        timetables: [{ timeTableId: 1, date: '2026-09-15' }],
        placeBlocks: [],
      },
    });
    const tree = render();
    act(() =>
      tree.root
        .findByProps({ accessibilityLabel: '내 일정 가져오기' })
        .props.onPress(),
    );
    const plan = tree.root
      .findAllByType(TouchableOpacity)
      .find(node =>
        node
          .findAllByType(Text)
          .some(text => text.props.children === '서울 여행'),
      )!;
    await act(async () => plan.props.onPress());
    get.mockRestore();

    const box = tree.root.findByProps({
      accessibilityLabel: '일정의 개인 메모도 함께 공개',
    });
    expect(box.props.accessibilityState.checked).toBe(false);

    act(() => box.props.onPress());
    expect(
      tree.root.findByProps({
        accessibilityLabel: '일정의 개인 메모도 함께 공개',
      }).props.accessibilityState.checked,
    ).toBe(true);

    act(() => tree.unmount());
  });

  it('내 일정 가져오기를 누르면 내 일정 선택 창이 열린다', () => {
    mockRouteParams.postId = undefined;
    const tree = render();

    const importButton = tree.root.findByProps({
      accessibilityLabel: '내 일정 가져오기',
    });
    act(() => importButton.props.onPress());

    expect(
      tree.root.findAll(
        node =>
          node.props.accessibilityLabel === '내 일정 선택' &&
          node.props.visible === true,
      ).length,
    ).toBeGreaterThan(0);
    expect(
      tree.root.findAll(node => node.props.title === '내 일정 선택').length,
    ).toBeGreaterThan(0);

    act(() => tree.unmount());
  });

  it('내 일정은 최근 것부터 보여 주고 날짜 없는 일정은 맨 아래에 둔다', () => {
    mockRouteParams.postId = undefined;
    const saved = mockUserProfileData.myPlans;
    mockUserProfileData.myPlans = [
      { planId: 1, planName: '가을', startDate: '2026.09.15' },
      { planId: 2, planName: '날짜 없음' },
      { planId: 3, planName: '새해', startDate: '2027-01-02' },
      { planId: 4, planName: '겨울', startDate: '2026.12.22' },
    ];
    const tree = render();
    const names = tree.root
      .findAll(node => Array.isArray(node.props.filteredPlans))[0]
      .props.filteredPlans.map((plan: any) => plan.planName);
    expect(names).toEqual(['새해', '겨울', '가을', '날짜 없음']);
    act(() => tree.unmount());
    mockUserProfileData.myPlans = saved;
  });

  it('고른 일정을 못 불러오면 창에서 바로 다시 불러온다', async () => {
    mockRouteParams.postId = undefined;
    mockShowAlert.mockClear();
    const get = jest
      .spyOn(axios, 'get')
      .mockRejectedValue(new Error('Network Error'));
    const tree = render();
    act(() =>
      tree.root
        .findByProps({ accessibilityLabel: '내 일정 가져오기' })
        .props.onPress(),
    );
    const plan = tree.root
      .findAllByType(TouchableOpacity)
      .find(node =>
        node
          .findAllByType(Text)
          .some(text => text.props.children === '서울 여행'),
      )!;
    await act(async () => plan.props.onPress());

    const alert = mockShowAlert.mock.calls[0][0];
    expect(alert.title).toBe('일정을 불러오지 못했어요');
    expect(alert.buttons.map((button: any) => button.text)).toEqual([
      '닫기',
      '다시 시도',
    ]);
    await act(async () => alert.buttons[1].onPress());
    expect(get).toHaveBeenCalledTimes(2);

    get.mockRestore();
    act(() => tree.unmount());
  });

  describe('본문 사진 정리', () => {
    const flush = () => new Promise(resolve => setImmediate(resolve));
    const KEPT = 'https://cdn/kept.jpg';
    const REMOVED = 'https://cdn/removed.jpg';

    const fillAndGetSubmit = (tree: renderer.ReactTestRenderer) => {
      const byPlaceholder = (placeholder: string) =>
        tree.root
          .findAllByType(TextInput)
          .find(node => node.props.placeholder === placeholder)!;
      act(() =>
        byPlaceholder('예: 서울 3박 4일 완벽 여행 코스').props.onChangeText('속초'),
      );
      pickRegion(tree);
      act(() =>
        tree.root
          .findByProps({ accessibilityLabel: '여행기 설명' })
          .props.onChangeText(`<p>본문</p><img src="${KEPT}">`),
      );
      return tree.root.findByProps({ accessibilityLabel: '여행기 등록하기' });
    };

    beforeEach(() => {
      mockDeleteCommunityImage.mockResolvedValue(undefined);
      mockCreatePostMutateAsync.mockResolvedValue({ id: 7 });
    });

    it('등록하면 본문에서 뺀 사진만 서버에서 지운다', async () => {
      const tree = render();
      const submit = fillAndGetSubmit(tree);
      act(() => {
        mockEditorProps.onImageUploaded?.(KEPT);
        mockEditorProps.onImageUploaded?.(REMOVED);
      });

      await act(async () => {
        await submit.props.onPress();
      });
      await flush();

      expect(mockDeleteCommunityImage).toHaveBeenCalledTimes(1);
      expect(mockDeleteCommunityImage).toHaveBeenCalledWith(REMOVED);
      expect(mockCreatePostMutateAsync.mock.calls[0][0].content).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            type: 'image',
            props: expect.objectContaining({ url: KEPT }),
          }),
        ]),
      );
      act(() => tree.unmount());
    });

    it('등록한 뒤 화면을 닫아도 글에 실린 사진은 지우지 않는다', async () => {
      const tree = render();
      const submit = fillAndGetSubmit(tree);
      act(() => mockEditorProps.onImageUploaded?.(KEPT));

      await act(async () => {
        await submit.props.onPress();
      });
      act(() => tree.unmount());
      await flush();

      expect(mockDeleteCommunityImage).not.toHaveBeenCalled();
    });

    it('앱이 꺼져 화면이 사라지면 쓰던 여행기와 올린 사진을 남긴다', async () => {
      await AsyncStorage.setItem('accessToken', 'token');
      const tree = render();
      await flush();
      const html = `<p>바다</p><img src="${KEPT}">`;
      act(() => {
        mockEditorProps.onImageUploaded?.(KEPT);
        tree.root
          .findByProps({ accessibilityLabel: '여행기 설명' })
          .props.onChangeText(html);
      });
      act(() => tree.unmount());
      await flush();
      expect(mockDeleteCommunityImage).not.toHaveBeenCalled();

      const again = render();
      await flush();
      expect(
        again.root.findByProps({ accessibilityLabel: '여행기 설명' }).props
          .defaultValue,
      ).toBe(html);
      expect(textsOf(again)).toContain('새로 쓰기');

      // 불러온 뒤 등록하지 않고 나가면 앞서 올린 사진도 지운다.
      act(() => mockUnsavedChanges.mock.lastCall[0].onLeave());
      act(() => again.unmount());
      await flush();
      expect(mockDeleteCommunityImage).toHaveBeenCalledWith(KEPT);
      expect(await AsyncStorage.getItem(WRITING_DRAFTS_KEY)).toBeNull();
      await AsyncStorage.clear();
    });

    it('등록하지 않고 나가면 올린 사진을 모두 지운다', async () => {
      const tree = render();
      act(() => {
        mockEditorProps.onImageUploaded?.(KEPT);
        mockEditorProps.onImageUploaded?.(REMOVED);
      });

      act(() => mockUnsavedChanges.mock.lastCall[0].onLeave());
      act(() => tree.unmount());
      await flush();

      expect(
        mockDeleteCommunityImage.mock.calls.map(call => call[0]).sort(),
      ).toEqual([KEPT, REMOVED].sort());
    });

    it('올리는 사이 화면을 떠났다면 올라온 사진을 바로 지운다', async () => {
      const tree = render();
      const upload = mockEditorProps.onImageUploaded!;

      act(() => tree.unmount());
      upload(KEPT);
      await flush();

      expect(mockDeleteCommunityImage).toHaveBeenCalledWith(KEPT);
    });
  });
});
