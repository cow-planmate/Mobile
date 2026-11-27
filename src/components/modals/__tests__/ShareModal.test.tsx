import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { KeyboardAvoidingView, StyleSheet, Switch, TouchableOpacity } from 'react-native';
import { SectionHeader } from '../../ui';
import { WEB_URL } from '@env';

// 설정값이 슬래시로 끝나도 링크에는 슬래시가 한 번만 있어야 한다.
const WEB_BASE = WEB_URL.trim().replace(/\/+$/, '');
import ShareModal from '../ShareModal';
import {
  getEditors,
  getShareUrl,
  inviteEditor,
  updateShareStatus,
} from '../../../api/trips';

jest.mock('../../../api/trips', () => ({
  buildShareUrl: jest.requireActual('../../../api/trips').buildShareUrl,
  getEditors: jest.fn(),
  getShareUrl: jest.fn(),
  inviteEditor: jest.fn(),
  removeEditor: jest.fn(),
  updateShareStatus: jest.fn(),
}));

const mockShowAlert = jest.fn();

jest.mock('../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert }),
}));

const mockGetEditors = getEditors as jest.MockedFunction<typeof getEditors>;
const mockGetShareUrl = getShareUrl as jest.MockedFunction<typeof getShareUrl>;
const mockUpdateShareStatus = updateShareStatus as jest.MockedFunction<
  typeof updateShareStatus
>;
const mockInviteEditor = inviteEditor as jest.MockedFunction<
  typeof inviteEditor
>;

describe('ShareModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetShareUrl.mockResolvedValue({ shareUrl: 'https://example.com', isShared: true });
    mockGetEditors.mockResolvedValue([]);
  });

  it('모달이 닫히면 진행 중인 공유 정보 조회를 취소한다', async () => {
    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <ShareModal visible onClose={jest.fn()} planId="plan-1" isOwner />,
      );
      await Promise.resolve();
    });

    const shareSignal = mockGetShareUrl.mock.calls[0][1];
    const editorsSignal = mockGetEditors.mock.calls[0][1];

    act(() => {
      tree!.update(
        <ShareModal visible={false} onClose={jest.fn()} planId="plan-1" isOwner />,
      );
    });

    expect(shareSignal?.aborted).toBe(true);
    expect(editorsSignal?.aborted).toBe(true);
    act(() => tree!.unmount());
  });

  it('공유 상태 저장 중에는 중복 변경을 막는다', async () => {
    let resolveUpdate: (() => void) | undefined;
    mockUpdateShareStatus.mockImplementationOnce(
      () => new Promise<void>(resolve => {
        resolveUpdate = resolve;
      }),
    );

    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <ShareModal visible onClose={jest.fn()} planId="plan-1" isOwner />,
      );
      await Promise.resolve();
    });

    act(() => {
      tree!.root.findByType(Switch).props.onValueChange(false);
    });
    expect(tree!.root.findByType(Switch).props.disabled).toBe(true);

    act(() => {
      tree!.root.findByType(Switch).props.onValueChange(true);
    });
    expect(mockUpdateShareStatus).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveUpdate?.();
    });
    expect(tree!.root.findByType(Switch).props.disabled).toBe(false);
    act(() => tree!.unmount());
  });

  it('공유 상태 응답 전부터 링크를 표시한다', async () => {
    mockGetShareUrl.mockImplementationOnce(() => new Promise(() => undefined));
    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <ShareModal visible onClose={jest.fn()} planId="plan-1" isOwner />,
      );
    });
    expect(tree!.root.findByProps({ accessibilityLabel: '공유 링크' }).props.children).toBe(
      `${WEB_BASE}/complete?id=plan-1`,
    );
    act(() => tree!.unmount());
  });

  it('다른 일정으로 바뀌면 링크를 즉시 교체하고 이전 편집자를 비운다', async () => {
    mockGetShareUrl.mockResolvedValueOnce({
      shareUrl: 'https://example.com/plan-1',
      isShared: true,
    });
    mockGetEditors.mockResolvedValueOnce([
      { userId: 'user-1', nickname: '이전 편집자' },
    ]);

    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <ShareModal visible onClose={jest.fn()} planId="plan-1" isOwner />,
      );
      await Promise.resolve();
    });

    mockGetShareUrl.mockImplementationOnce(() => new Promise(() => undefined));
    mockGetEditors.mockImplementationOnce(() => new Promise(() => undefined));
    act(() => {
      tree!.update(
        <ShareModal visible onClose={jest.fn()} planId="plan-2" isOwner />,
      );
    });

    expect(
      tree!.root.findAllByProps({ children: `${WEB_BASE}/complete?id=plan-1` }),
    ).toHaveLength(0);
    expect(tree!.root.findByProps({ accessibilityLabel: '공유 링크' }).props.children).toBe(
      `${WEB_BASE}/complete?id=plan-2`,
    );
    expect(
      tree!.root.findAllByProps({ children: '이전 편집자' }),
    ).toHaveLength(0);
    act(() => tree!.unmount());
  });

  it('같은 렌더에서 초대를 연속 실행해도 한 번만 요청한다', async () => {
    let resolveInvite: (() => void) | undefined;
    const pendingInvite = new Promise<void>(resolve => {
      resolveInvite = resolve;
    });
    mockInviteEditor.mockReturnValue(pendingInvite);

    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <ShareModal visible onClose={jest.fn()} planId="plan-1" isOwner />,
      );
      await Promise.resolve();
    });

    const nicknameInput = tree!.root.findByProps({
      placeholder: '닉네임',
    });
    act(() => nicknameInput.props.onChangeText('친구'));
    const inviteButton = tree!.root
      .findAllByType(require('react-native').TouchableOpacity)
      .find(node => node.findAllByProps({ children: '초대' }).length > 0)!;

    let first: Promise<unknown>;
    let second: Promise<unknown>;
    act(() => {
      first = inviteButton.props.onPress();
      second = inviteButton.props.onPress();
    });

    mockGetEditors.mockImplementationOnce(() => new Promise(() => undefined));
    await act(async () => {
      resolveInvite?.();
      await Promise.all([first!, second!]);
    });
    act(() => tree!.unmount());
    expect(mockInviteEditor).toHaveBeenCalledTimes(1);
  });

  it('같은 렌더의 공유 상태 변경은 한 번만 요청한다', async () => {
    let resolveUpdate: (() => void) | undefined;
    const pendingUpdate = new Promise<void>(resolve => {
      resolveUpdate = resolve;
    });
    mockUpdateShareStatus.mockReturnValue(pendingUpdate);

    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <ShareModal visible onClose={jest.fn()} planId="plan-1" isOwner />,
      );
      await Promise.resolve();
    });
    const shareSwitch = tree!.root.findByType(Switch);

    let first: Promise<unknown>;
    let second: Promise<unknown>;
    act(() => {
      first = shareSwitch.props.onValueChange(false);
      second = shareSwitch.props.onValueChange(true);
    });

    await act(async () => {
      resolveUpdate?.();
      await Promise.all([first!, second!]);
    });
    act(() => tree!.unmount());
    expect(mockUpdateShareStatus).toHaveBeenCalledTimes(1);
  });

  it('이전 일정의 초대 후속 조회가 새 일정 편집자를 덮지 않는다', async () => {
    let resolveInvite: (() => void) | undefined;
    mockInviteEditor.mockImplementationOnce(
      () =>
        new Promise<void>(resolve => {
          resolveInvite = resolve;
        }),
    );
    mockGetShareUrl.mockImplementation(planId =>
      Promise.resolve({
        shareUrl: `https://example.com/${planId}`,
        isShared: true,
      }),
    );
    let firstPlanEditorFetches = 0;
    mockGetEditors.mockImplementation(planId => {
      if (planId === 'plan-2') {
        return Promise.resolve([
          { userId: 'user-2', nickname: '새 일정 편집자' },
        ]);
      }
      firstPlanEditorFetches += 1;
      return Promise.resolve(
        firstPlanEditorFetches === 1
          ? []
          : [{ userId: 'user-1', nickname: '이전 일정 편집자' }],
      );
    });

    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <ShareModal visible onClose={jest.fn()} planId="plan-1" isOwner />,
      );
      await Promise.resolve();
    });
    act(() => {
      tree!.root
        .findByProps({ placeholder: '닉네임' })
        .props.onChangeText('친구');
    });
    const inviteButton = tree!.root
      .findAllByType(require('react-native').TouchableOpacity)
      .find(node => node.findAllByProps({ children: '초대' }).length > 0)!;
    let inviteRequest: Promise<unknown>;
    act(() => {
      inviteRequest = inviteButton.props.onPress();
    });

    await act(async () => {
      tree!.update(
        <ShareModal visible onClose={jest.fn()} planId="plan-2" isOwner />,
      );
      await Promise.resolve();
    });
    expect(
      tree!.root.findAllByProps({ children: '새 일정 편집자' }).length,
    ).toBeGreaterThan(0);

    await act(async () => {
      resolveInvite?.();
      await inviteRequest!;
      await Promise.resolve();
    });

    expect(
      tree!.root.findAllByProps({ children: '이전 일정 편집자' }),
    ).toHaveLength(0);
    expect(
      tree!.root.findAllByProps({ children: '새 일정 편집자' }).length,
    ).toBeGreaterThan(0);
    act(() => tree!.unmount());
  });

  it('공유가 꺼진 일정은 링크와 복사·공유 버튼을 숨긴다', async () => {
    mockGetShareUrl.mockResolvedValueOnce({
      shareUrl: `${WEB_BASE}/complete?id=plan-1`,
      isShared: false,
    });
    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <ShareModal visible onClose={jest.fn()} planId="plan-1" isOwner />,
      );
      await Promise.resolve();
    });

    expect(tree!.root.findAllByProps({ accessibilityLabel: '공유 링크' })).toHaveLength(0);
    expect(tree!.root.findAllByProps({ accessibilityLabel: '공유 링크 복사' })).toHaveLength(0);
    expect(tree!.root.findAllByProps({ accessibilityLabel: '공유 링크 보내기' })).toHaveLength(0);

    mockUpdateShareStatus.mockResolvedValueOnce(undefined);
    await act(async () => {
      tree!.root.findByType(Switch).props.onValueChange(true);
    });
    expect(tree!.root.findByProps({ accessibilityLabel: '공유 링크' }).props.children).toBe(
      `${WEB_BASE}/complete?id=plan-1`,
    );
    act(() => tree!.unmount());
  });
  const mountShare = async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <ShareModal visible onClose={jest.fn()} planId="plan-1" isOwner />,
      );
      await Promise.resolve();
    });
    return tree;
  };

  const button = (tree: renderer.ReactTestRenderer, label: string) =>
    tree.root.findAll(
      n => n.type === TouchableOpacity && n.props.accessibilityLabel === label,
    )[0];

  it('링크 아래에 복사와 공유 버튼이 같은 폭으로 나란히 있다', async () => {
    const tree = await mountShare();
    const copy = button(tree, '공유 링크 복사');
    const share = button(tree, '공유 링크 보내기');
    expect(StyleSheet.flatten(copy.props.style).flex).toBe(1);
    expect(StyleSheet.flatten(share.props.style).flex).toBe(1);
    expect(copy.parent).toBe(share.parent);
    expect(StyleSheet.flatten(copy.parent!.props.style).flexDirection).toBe('row');
    act(() => tree.unmount());
  });

  it('채운 파란 버튼은 초대 하나이고 복사·공유는 같은 흰 면에 border 선이다', async () => {
    const tree = await mountShare();
    const copy = StyleSheet.flatten(button(tree, '공유 링크 복사').props.style);
    const share = StyleSheet.flatten(button(tree, '공유 링크 보내기').props.style);
    expect(share.backgroundColor).toBe(copy.backgroundColor);
    expect(copy.borderColor).toBe(share.borderColor);
    expect(copy.borderColor).toBe('#E5E7EB');
    act(() => tree.unmount());
  });

  it('버튼 글자는 링크 복사와 공유하기다', async () => {
    const tree = await mountShare();
    const textsOf = (label: string) =>
      button(tree, label)
        .findAll(n => (n.type as unknown) === 'Text')
        .map(n => n.props.children);
    expect(textsOf('공유 링크 복사')).toEqual(['링크 복사']);
    expect(textsOf('공유 링크 보내기')).toEqual(['공유하기']);
    act(() => tree.unmount());
  });

  it('공유가 꺼지면 링크가 있던 자리에 안내를 두어 아래 영역이 움직이지 않는다', async () => {
    mockGetShareUrl.mockResolvedValueOnce({ shareUrl: 'https://example.com', isShared: false });
    const tree = await mountShare();
    expect(
      tree.root.findAll(
        node => node.props.children === '공유를 켜면 링크가 여기에 나와요',
      ).length,
    ).toBeGreaterThan(0);
    act(() => tree.unmount());
  });

  it('공유를 꺼서 링크가 사라져도 창 크기는 그대로다', async () => {
    mockGetShareUrl.mockResolvedValueOnce({ shareUrl: 'https://example.com', isShared: false });
    const tree = await mountShare();
    expect(
      StyleSheet.flatten(tree.root.findByProps({ testID: 'popup-card' }).props.style).height,
    ).toBe('60%');
    act(() => tree.unmount());
  });

  it('닉네임을 적을 때 자판에 가려지지 않게 자판을 피한다', async () => {
    const tree = await mountShare();
    expect(tree.root.findAllByType(KeyboardAvoidingView)).toHaveLength(1);
    act(() => tree.unmount());
  });

  it('섹션은 머릿줄로 나뉜다', async () => {
    mockGetEditors.mockResolvedValue([{ userId: 1, nickname: '홍길동' }] as any);
    const tree = await mountShare();
    const headers = tree.root.findAllByType(SectionHeader);
    expect(headers.map(h => h.props.title)).toEqual([
      '링크로 공유',
      '편집자 초대',
      '편집자 · 1명',
    ]);
    expect(headers.map(h => Boolean(h.props.divider))).toEqual([false, true, true]);
    act(() => tree.unmount());
  });

  it('복사와 공유 버튼은 둘 다 아이콘과 글자를 한 짝으로 둔다', async () => {
    const tree = await mountShare();
    const copy = button(tree, '공유 링크 복사');
    const share = button(tree, '공유 링크 보내기');
    expect(React.Children.count(copy.props.children)).toBe(2);
    expect(React.Children.count(share.props.children)).toBe(2);
    act(() => tree.unmount());
  });

  it('편집자 목록은 회색 상자 없이 줄 사이 선으로 나뉘고 삭제는 차분한 색이다', async () => {
    mockGetEditors.mockResolvedValue([
      { userId: 1, nickname: '홍길동' },
      { userId: 2, nickname: '김철수' },
    ] as any);
    const tree = await mountShare();
    const rows = ['홍길동', '김철수'].map(name =>
      StyleSheet.flatten(
        button(tree, `${name} 편집 권한 삭제`).parent!.props.style,
      ),
    );
    expect(rows[0].backgroundColor).toBeUndefined();
    expect(rows[0].borderTopWidth).toBeUndefined();
    expect(rows[1].borderTopWidth).toBe(1);
    expect(rows[1].borderTopColor).toBe('#E5E7EB');
    const removeText = button(tree, '홍길동 편집 권한 삭제').findByType(
      'Text' as any,
    );
    expect(StyleSheet.flatten(removeText.props.style).color).not.toBe('#DC2626');
    act(() => tree.unmount());
  });
});
