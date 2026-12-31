import React from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
} from 'react-native';
import renderer, { act } from 'react-test-renderer';
import PopupModal from '../PopupModal';
import { normalize } from '../../../utils/normalize';

const render = (props: Partial<React.ComponentProps<typeof PopupModal>> = {}) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <PopupModal visible title="여행지 선택" onClose={jest.fn()} {...props}>
        <Text>내용</Text>
      </PopupModal>,
    );
  });
  return tree;
};

const style = (tree: renderer.ReactTestRenderer, testID: string) =>
  StyleSheet.flatten(tree.root.findByProps({ testID }).props.style);

describe('PopupModal', () => {
  it('제목은 시안의 창 제목 크기(20)를 쓴다', () => {
    const tree = render();
    const title = tree.root.findAll(
      n => (n.type as unknown) === 'Text' && n.props.children === '여행지 선택',
    )[0];
    expect(StyleSheet.flatten(title.props.style).fontSize).toBe(normalize(20));
  });

  it('작은 제목은 17이고 옆에 단계나 인원을 붙일 수 있다', () => {
    const tree = render({ titleSize: 'small', titleNote: '1 / 3' });
    const title = tree.root.findAll(
      n =>
        (n.type as unknown) === 'Text' &&
        n.props.accessibilityRole === 'header',
    )[0];
    expect(StyleSheet.flatten(title.props.style).fontSize).toBe(normalize(17));
    expect(
      title.findAll(
        n => (n.type as unknown) === 'Text' && n.props.children === ' 1 / 3',
      ),
    ).toHaveLength(1);
  });

  it('기본 크기는 내용만큼이라 높이를 정하지 않는다', () => {
    expect(style(render(), 'popup-card').height).toBeUndefined();
  });

  it('글을 적는 창은 avoidKeyboard로 자판을 피한다', () => {
    expect(render({ avoidKeyboard: true }).root.findAllByType(KeyboardAvoidingView)).toHaveLength(1);
  });

  it('안드로이드는 자판이 떠 있는 동안에만 비켜 자판이 내려가면 바닥까지 돌아온다', () => {
    const os = Platform.OS;
    Platform.OS = 'android';
    const listeners: Record<string, Array<(event: unknown) => void>> = {};
    const spy = jest
      .spyOn(Keyboard, 'addListener')
      .mockImplementation((name, listener) => {
        (listeners[name] ??= []).push(listener as (event: unknown) => void);
        return { remove: jest.fn() } as never;
      });
    try {
      const tree = render({ avoidKeyboard: true });
      const fire = (name: string) =>
        act(() =>
          listeners[name].forEach(listener =>
            listener({ endCoordinates: { screenY: 500 } }),
          ),
        );
      const enabled = () =>
        tree.root.findByType(KeyboardAvoidingView).props.enabled;
      expect(enabled()).toBe(false);
      fire('keyboardDidShow');
      expect(enabled()).toBe(true);
      fire('keyboardDidHide');
      expect(enabled()).toBe(false);
      act(() => tree.unmount());
    } finally {
      spy.mockRestore();
      Platform.OS = os;
    }
  });

  it('기본은 자판 회피 없이 그린다', () => {
    expect(render().root.findAllByType(KeyboardAvoidingView)).toHaveLength(0);
  });

  it('0.8보다 큰 비율도 창 최대 높이에 잘리지 않는다', () => {
    const card = style(render({ size: 'fixed', fixedHeightRatio: 0.9 }), 'popup-card');
    expect(card.height).toBe('90%');
    expect(card.maxHeight).toBe('90%');
  });

  it("fixedHeightRatio로 고정 높이 비율을 정한다", () => {
    const tree = render({ size: 'fixed', fixedHeightRatio: 0.6 });
    expect(style(tree, 'popup-card').height).toBe('60%');
  });

  it('fixedHeight를 주면 비율 대신 그 높이로 고정하고 최대 높이(80%)는 남긴다', () => {
    const card = style(render({ size: 'fixed', fixedHeight: 560 }), 'popup-card');
    expect(card.height).toBe(560);
    expect(card.maxHeight).toBe('80%');
  });

  it("size='fixed'면 내용과 상관없이 높이가 80%로 고정된다", () => {
    const tree = render({ size: 'fixed' });
    expect(style(tree, 'popup-card').height).toBe('80%');
    expect(style(tree, 'popup-body').flex).toBe(1);
  });
});
