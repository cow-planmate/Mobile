import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Text, TouchableOpacity } from 'react-native';
import ThemeSelector from '../ThemeSelector';
import PopupModal from '../PopupModal';
import { getPreferredThemes, PreferredThemeVO } from '../../../api/themes';

jest.mock('../../../api/themes', () => ({
  getPreferredThemes: jest.fn(),
}));

const mockShowAlert = jest.fn();

jest.mock('../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert }),
}));

const mockGetPreferredThemes = getPreferredThemes as jest.MockedFunction<
  typeof getPreferredThemes
>;

describe('ThemeSelector', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('마지막 단계 건너뛰기는 기존 선택을 유지한 결과를 전달한다', async () => {
    const theme = {
      preferredThemeId: 1,
      preferredThemeName: '박물관',
      category: 'ATTRACTION' as const,
    };
    mockGetPreferredThemes.mockResolvedValue({ preferredThemes: [theme] });
    const onComplete = jest.fn();

    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <ThemeSelector
          visible
          onClose={jest.fn()}
          onComplete={onComplete}
          initialSelections={{ 0: [theme] }}
        />,
      );
      await Promise.resolve();
    });

    const skipButton = tree!.root
      .findAllByType(TouchableOpacity)
      .find(node =>
        node
          .findAllByType(Text)
          .some(text => text.props.children === '건너뛰기'),
      );

    act(() => {
      skipButton!.props.onPress();
    });

    expect(onComplete).toHaveBeenCalledWith({ 0: [theme] });
    act(() => tree!.unmount());
  });

  it('한 갈래만 고칠 때 바꾼 것이 있으면 닫기 전에 묻는다', async () => {
    mockGetPreferredThemes.mockResolvedValue({
      preferredThemes: [
        {
          preferredThemeId: 1,
          preferredThemeName: '박물관',
          category: 'ATTRACTION',
        },
      ],
    });
    const onClose = jest.fn();
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <ThemeSelector
          visible
          singleCategoryId={0}
          onClose={onClose}
          onComplete={jest.fn()}
        />,
      );
    });
    const close = () =>
      act(() => tree.root.findByType(PopupModal).props.onClose());
    const toggle = () =>
      act(() =>
        tree.root
          .findAllByType(TouchableOpacity)
          .find(node => node.props.accessibilityLabel === '박물관')!
          .props.onPress(),
      );

    toggle();
    close();
    expect(onClose).not.toHaveBeenCalled();
    expect(mockShowAlert).toHaveBeenCalledWith(
      expect.objectContaining({ title: '저장하지 않고 닫을까요?' }),
    );

    toggle();
    close();
    expect(onClose).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });

  it('목록을 못 불러오면 창 안에서 알리고 다시 받는다', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    mockGetPreferredThemes
      .mockRejectedValueOnce(new Error('Network Error'))
      .mockResolvedValueOnce({
        preferredThemes: [
          {
            preferredThemeId: 1,
            preferredThemeName: '박물관',
            category: 'ATTRACTION',
          },
        ],
      });
    const onComplete = jest.fn();

    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <ThemeSelector visible onClose={jest.fn()} onComplete={onComplete} />,
      );
    });
    const texts = () =>
      tree!.root.findAllByType(Text).map(node => node.props.children);
    const button = (accessibilityLabel: string) =>
      tree!.root
        .findAllByType(TouchableOpacity)
        .find(node => node.props.accessibilityLabel === accessibilityLabel)!;

    expect(texts()).toContain('키워드를 불러오지 못했어요');
    expect(mockShowAlert).not.toHaveBeenCalled();

    // 목록이 없어도 건너뛰면 빈 단계로 넘어가지 않고 바로 끝난다.
    act(() => button('이 갈래 건너뛰기').props.onPress());
    expect(onComplete).toHaveBeenCalledWith({});

    await act(async () => button('다시 시도').props.onPress());
    expect(texts()).not.toContain('키워드를 불러오지 못했어요');
    expect(texts()).toContain('박물관');

    act(() => tree!.unmount());
    log.mockRestore();
  });

  it('모달이 닫히면 테마 목록 조회를 취소한다', async () => {
    let resolveThemes:
      | ((value: { preferredThemes: PreferredThemeVO[] }) => void)
      | undefined;
    mockGetPreferredThemes.mockImplementationOnce(
      () =>
        new Promise(resolve => {
          resolveThemes = resolve;
        }),
    );

    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <ThemeSelector visible onClose={jest.fn()} onComplete={jest.fn()} />,
      );
    });
    const signal = mockGetPreferredThemes.mock.calls[0][0];

    act(() => {
      tree!.update(
        <ThemeSelector
          visible={false}
          onClose={jest.fn()}
          onComplete={jest.fn()}
        />,
      );
    });
    expect(signal?.aborted).toBe(true);

    await act(async () => {
      resolveThemes?.({ preferredThemes: [] });
    });
    act(() => tree!.unmount());
  });
});
