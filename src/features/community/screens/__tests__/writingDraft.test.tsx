import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { AppState, TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import PostCreateScreen from '../PostCreateScreen';
import {
  LOGOUT_CLEARED_KEYS,
  WRITING_DRAFTS_KEY,
} from '../../../../constants/storageKeys';
import { savedAtLabel } from '../../utils/writingDraft';

const mockShowAlert = jest.fn();
const mockDispatch = jest.fn();
let mockBeforeRemove: ((e: any) => void) | undefined;
const mockNavigation = {
  goBack: jest.fn(),
  replace: jest.fn(),
  dispatch: mockDispatch,
  addListener: (_: string, listener: (e: any) => void) => {
    mockBeforeRemove = listener;
    return () => {};
  },
};
const mockRouteParams: { postId?: string } = {};

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => mockNavigation,
  useRoute: () => ({ params: mockRouteParams }),
}));
jest.mock('../../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert }),
}));
jest.mock('../../hooks/queries', () => ({
  useCreatePost: () => ({ isPending: false, mutateAsync: jest.fn() }),
  usePost: () => ({ data: undefined, isLoading: false, isError: false }),
  useUpdatePost: () => ({ isPending: false, mutateAsync: jest.fn() }),
}));

const flushAll = async () => {
  for (let i = 0; i < 12; i += 1) await Promise.resolve();
};
const open = async () => {
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(<PostCreateScreen />);
    await flushAll();
  });
  return tree;
};
const field = (tree: renderer.ReactTestRenderer, label: string) =>
  tree.root
    .findAllByType(TextInput)
    .find(node => node.props.accessibilityLabel === label)!;
const type = (tree: renderer.ReactTestRenderer, label: string, text: string) =>
  act(async () => {
    field(tree, label).props.onChangeText(text);
  });
const wait = () =>
  act(async () => {
    jest.advanceTimersByTime(600);
    await flushAll();
  });
const stored = async () =>
  JSON.parse((await AsyncStorage.getItem(WRITING_DRAFTS_KEY)) ?? 'null');
const newButton = (tree: renderer.ReactTestRenderer) =>
  tree.root.findAllByProps({ accessibilityLabel: '새로 쓰기' });

describe('쓰던 글 이어 쓰기', () => {
  beforeEach(async () => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    delete mockRouteParams.postId;
    await AsyncStorage.clear();
    await AsyncStorage.setItem('accessToken', 'token');
  });
  afterEach(() => jest.useRealTimers());

  it('앱이 꺼져 화면이 사라져도 다시 열면 쓰던 글이 채워진다', async () => {
    const first = await open();
    await type(first, '제목', '제주');
    await type(first, '내용', '버스 여행');
    // 손을 멈추기 전에 앱이 내려가도 남는다.
    await act(async () => {
      first.unmount();
      await flushAll();
    });

    const again = await open();
    expect(field(again, '제목').props.value).toBe('제주');
    expect(field(again, '내용').props.value).toBe('버스 여행');
    expect(newButton(again).length).toBeGreaterThan(0);
    act(() => again.unmount());
  });

  it('쓰던 글이 없으면 불러왔다는 줄이 없다', async () => {
    const tree = await open();
    expect(newButton(tree)).toHaveLength(0);
    act(() => tree.unmount());
  });

  it('나가기로 나가면 남기지 않는다', async () => {
    const tree = await open();
    await type(tree, '제목', '제주');
    await wait();
    expect((await stored()).post.value.title).toBe('제주');

    act(() =>
      mockBeforeRemove!({
        preventDefault: jest.fn(),
        data: { action: 'back' },
      }),
    );
    const leave = mockShowAlert.mock.calls[0][0].buttons[1];
    await act(async () => {
      leave.onPress();
      tree.unmount();
      await flushAll();
    });
    expect(mockDispatch).toHaveBeenCalledWith('back');
    expect(await stored()).toBeNull();
  });

  it('새로 쓰기는 확인한 뒤에 비우고, 새로 쓰는 글을 다시 저장한다', async () => {
    await AsyncStorage.setItem(
      WRITING_DRAFTS_KEY,
      JSON.stringify({
        post: {
          value: { category: 'qna', title: '옛 글', content: '' },
          savedAt: 1,
        },
      }),
    );
    const tree = await open();
    expect(field(tree, '제목').props.value).toBe('옛 글');

    act(() => newButton(tree)[0].props.onPress());
    expect(field(tree, '제목').props.value).toBe('옛 글');
    await act(async () => {
      mockShowAlert.mock.calls[0][0].buttons[1].onPress();
      await flushAll();
    });
    expect(field(tree, '제목').props.value).toBe('');
    expect(newButton(tree)).toHaveLength(0);
    expect(await stored()).toBeNull();

    await type(tree, '제목', '새 글');
    await wait();
    expect((await stored()).post.value.title).toBe('새 글');
    act(() => tree.unmount());
  });

  it('올린 글을 수정할 때는 쓰던 글을 불러오지도 지우지도 않는다', async () => {
    const saved = JSON.stringify({
      post: { value: { category: 'free', title: '쓰던 글' }, savedAt: 1 },
    });
    await AsyncStorage.setItem(WRITING_DRAFTS_KEY, saved);
    mockRouteParams.postId = '7';
    const tree = await open();
    expect(newButton(tree)).toHaveLength(0);
    await act(async () => {
      mockBeforeRemove!({ preventDefault: jest.fn(), data: {} });
      tree.unmount();
      await flushAll();
    });
    expect(await AsyncStorage.getItem(WRITING_DRAFTS_KEY)).toBe(saved);
  });

  it('로그아웃하면 지우고, 로그아웃한 뒤의 저장은 남기지 않는다', async () => {
    expect(LOGOUT_CLEARED_KEYS).toContain(WRITING_DRAFTS_KEY);
    const tree = await open();
    await AsyncStorage.removeItem('accessToken');
    await type(tree, '제목', '제주');
    await wait();
    expect(await stored()).toBeNull();
    act(() => tree.unmount());
  });

  it('앱을 내리면 기다리지 않고 바로 저장한다', async () => {
    const listeners: ((state: any) => void)[] = [];
    const spy = jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation((_, listener) => {
        listeners.push(listener as any);
        return { remove: jest.fn() } as any;
      });
    const tree = await open();
    await type(tree, '제목', '제주');
    await act(async () => {
      listeners.forEach(listen => listen('background'));
      await flushAll();
    });
    expect((await stored()).post.value.title).toBe('제주');
    act(() => tree.unmount());
    spy.mockRestore();
  });
});

it('저장한 때를 오늘·어제·날짜로 적는다', () => {
  const now = new Date(2026, 0, 1, 9, 0).getTime();
  expect(savedAtLabel(new Date(2026, 0, 1, 0, 5).getTime(), now)).toBe(
    '오늘 오전 12:05에 저장됨',
  );
  expect(savedAtLabel(new Date(2025, 11, 31, 20, 20).getTime(), now)).toBe(
    '어제 오후 8:20에 저장됨',
  );
  expect(savedAtLabel(new Date(2025, 11, 28, 12, 0).getTime(), now)).toBe(
    '12월 28일 오후 12:00에 저장됨',
  );
});
