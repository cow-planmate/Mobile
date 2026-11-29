import React from 'react';
import { StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import ParticipantsModal from '../ParticipantsModal';
import { CHECKLIST_POPUP_HEIGHT } from '../checklist/ChecklistSheet.styles';

const ME = { uid: 'u1', userNickname: '민영', avatarUrl: null };
const FRIEND = { uid: 'u2', userNickname: '지훈', avatarUrl: null };

const render = (
  props: Partial<React.ComponentProps<typeof ParticipantsModal>> = {},
) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <ParticipantsModal
        visible
        onClose={jest.fn()}
        users={[ME]}
        currentUserId="u1"
        {...props}
      />,
    );
  });
  return tree;
};

const texts = (tree: renderer.ReactTestRenderer) =>
  tree.root
    .findAll(n => (n.type as unknown) === 'Text')
    .map(n => [n.props.children].flat().join(''));

const inviteButtons = (tree: renderer.ReactTestRenderer) =>
  tree.root.findAll(
    n => n.props.accessibilityLabel === '친구 초대' && !!n.props.onPress,
  );

describe('ParticipantsModal', () => {
  it('제목은 인원 없이 현재 편집자만 적는다', () => {
    const t = texts(render({ users: [ME, FRIEND] }));
    expect(t).toContain('현재 편집자');
    expect(t.some(s => /\d+명/.test(s))).toBe(false);
  });

  it('나를 맨 위에 두고 나·소유자를 배지로 단다', () => {
    const t = texts(
      render({ users: [FRIEND, ME], currentUserId: 'u1', isPlanOwner: true }),
    );
    expect(t.indexOf('민영')).toBeLessThan(t.indexOf('지훈'));
    expect(t).toContain('나');
    expect(t).toContain('소유자');
    expect(t).not.toContain('지금 보고 있어요');
  });

  it('인원과 상관없이 여행 준비 창과 같은 높이로 고정한다', () => {
    const card = render().root.findByProps({ testID: 'popup-card' });
    expect(StyleSheet.flatten(card.props.style).height).toBe(
      CHECKLIST_POPUP_HEIGHT,
    );
  });

  it('혼자면 안내와 친구 초대 단추를 보이고, 누르면 onInvite를 부른다', () => {
    const onInvite = jest.fn();
    const tree = render({ onInvite });
    expect(texts(tree)).toContain(
      '링크를 보내면 친구와 같이 일정을 고칠 수 있어요',
    );
    act(() => inviteButtons(tree)[0].props.onPress());
    expect(onInvite).toHaveBeenCalledTimes(1);
  });

  it('다른 사람이 있으면 안내와 초대 단추를 숨긴다', () => {
    const tree = render({ users: [ME, FRIEND], onInvite: jest.fn() });
    expect(texts(tree)).not.toContain(
      '링크를 보내면 친구와 같이 일정을 고칠 수 있어요',
    );
    expect(inviteButtons(tree)).toHaveLength(0);
  });
});
