import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Modal, Text } from 'react-native';
import { AlertProvider, useAlert } from '../AlertContext';

const BLUE = '#1344FF';
const RED = '#CF2020';
const GRAY = '#F1F3F5';

/** showAlert를 밖에서 부를 수 있게 통로만 내주는 껍데기. */
let fire: ((opts: any) => void) | null = null;
const Probe = () => {
  const { showAlert } = useAlert();
  fire = showAlert;
  return null;
};

const open = (opts: any) => {
  let tree: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <AlertProvider>
        <Probe />
      </AlertProvider>,
    );
  });
  act(() => {
    fire!(opts);
  });
  return tree!;
};

/** 단추만 골라 채움·글자색을 뽑는다. */
const buttonsOf = (tree: renderer.ReactTestRenderer) =>
  tree.root
    .findAll(
      n =>
        typeof n.props?.testID === 'string' &&
        n.props.testID.startsWith('alert-button-'),
    )
    // findAll은 껍데기와 실제 요소를 둘 다 집어 온다. testID로 하나만 남긴다.
    .filter(
      (n, i, all) =>
        all.findIndex(m => m.props.testID === n.props.testID) === i,
    )
    .map(node => {
      const flat = ([] as any[])
        .concat(
          typeof node.props.style === 'function'
            ? node.props.style({ pressed: false })
            : node.props.style,
        )
        .flat()
        .filter(Boolean);
      const texts = node.findAllByType(Text);
      return {
        label: texts.map(t => t.props.children).join(''),
        background: flat.reduce(
          (acc: string | undefined, x: any) => x?.backgroundColor ?? acc,
          undefined,
        ),
        color: ([] as any[])
          .concat(texts[0]?.props.style)
          .flat()
          .filter(Boolean)
          .reduce((acc: string | undefined, x: any) => x?.color ?? acc, undefined),
      };
    });

const textOf = (tree: renderer.ReactTestRenderer) =>
  tree.root
    .findAllByType(Text)
    .map(t => t.props.children)
    .filter(c => typeof c === 'string')
    .join(' ');

afterEach(() => {
  fire = null;
});

describe('대화상자', () => {
  it('제목과 본문을 그대로 보여준다', () => {
    const tree = open({
      title: '장소를 삭제할까요?',
      message: '메모와 시간도 사라져요.',
    });
    expect(textOf(tree)).toContain('장소를 삭제할까요?');
    expect(textOf(tree)).toContain('메모와 시간도 사라져요.');
  });

  it('단추를 안 주면 확인 하나만 채워서 낸다', () => {
    const tree = open({ title: '저장하지 못했어요' });
    const btns = buttonsOf(tree);
    expect(btns).toHaveLength(1);
    expect(btns[0].label).toBe('확인');
    expect(btns[0].background).toBe(BLUE);
  });

  it('지우기는 오른쪽에서 빨갛게 채우고 취소는 회색으로 둔다', () => {
    const tree = open({
      title: '장소를 삭제할까요?',
      buttons: [
        { text: '취소', style: 'cancel' },
        { text: '삭제', style: 'destructive' },
      ],
    });
    const [cancel, remove] = buttonsOf(tree);
    expect(cancel.label).toBe('취소');
    expect(cancel.background).toBe(GRAY);
    expect(remove.label).toBe('삭제');
    expect(remove.background).toBe(RED);
  });

  it('왼쪽에 있는 지우기는 글자만 빨갛다', () => {
    const tree = open({
      title: '만들던 일정이 있어요',
      buttons: [
        { text: '버리기', style: 'destructive' },
        { text: '이어서 만들기' },
      ],
    });
    const [discard, resume] = buttonsOf(tree);
    expect(discard.background).toBe(GRAY);
    expect(discard.color).toBe(RED);
    expect(resume.background).toBe(BLUE);
  });

  it('지우기가 없으면 밀고 나가는 쪽을 채우고 취소는 조용히 둔다', () => {
    const tree = open({
      title: '수락하지 못했어요',
      buttons: [
        { text: '닫기', style: 'cancel' },
        { text: '다시 시도' },
      ],
    });
    const [close, retry] = buttonsOf(tree);
    expect(close.label).toBe('닫기');
    expect(close.background).toBe(GRAY);
    expect(retry.label).toBe('다시 시도');
    expect(retry.background).toBe(BLUE);
  });

  it('backOnlyCloses면 뒤로 가기가 어느 버튼도 대신 누르지 않는다', async () => {
    const onPress = jest.fn();
    const tree = open({
      title: '다시 넣을까요?',
      message: '설명',
      note: '함께 바뀌는 것',
      backOnlyCloses: true,
      buttons: [
        { text: '넣지 않고 닫기', onPress },
        { text: '다시 넣기', onPress },
      ],
    });
    expect(textOf(tree)).toContain('함께 바뀌는 것');
    await act(async () => {
      tree.root.findByType(Modal).props.onRequestClose();
    });
    expect(onPress).not.toHaveBeenCalled();
    expect(tree.root.findByType(Modal).props.visible).toBe(false);
    act(() => tree.unmount());
  });

  it('뒤로 가기는 잃는 동작을 대신 누르지 않는다', async () => {
    const discard = jest.fn();
    const cancel = jest.fn();
    const back = (tree: renderer.ReactTestRenderer) =>
      act(async () => {
        tree.root.findByType(Modal).props.onRequestClose();
        await new Promise<void>(resolve => setTimeout(resolve, 400));
      });

    await back(
      open({
        title: '작성하던 일정이 있어요',
        buttons: [
          { text: '버리기', style: 'destructive', onPress: discard },
          { text: '이어서 만들기' },
        ],
      }),
    );
    expect(discard).not.toHaveBeenCalled();

    await back(
      open({
        title: '지울까요?',
        buttons: [
          { text: '취소', style: 'cancel', onPress: cancel },
          { text: '삭제', style: 'destructive', onPress: discard },
        ],
      }),
    );
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(discard).not.toHaveBeenCalled();
  });
});
