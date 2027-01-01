import React from 'react';
import { Dimensions, StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import CalendarModal from '../CalendarModal';

const WEEK_DAYS = ['일', '월', '화', '수', '목', '금', '토'];

// 2026-09-01(화)에 고정한다. 지난 날짜는 누를 수 없으므로 기준일이 흔들리면 안 된다.
const FIXED_NOW = new Date(2026, 8, 1, 9, 0, 0);

const dayLabel = (y: number, m: number, d: number) =>
  `${y}년 ${m + 1}월 ${d}일 ${WEEK_DAYS[new Date(y, m, d).getDay()]}요일`;

const press = (tree: renderer.ReactTestRenderer, label: string) =>
  act(() => {
    tree.root.findByProps({ accessibilityLabel: label }).props.onPress();
  });

const mount = (
  onConfirm: jest.Mock,
  onClose = jest.fn(),
  doneAction: 'next' | 'last' = 'next',
) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <CalendarModal
        visible
        onClose={onClose}
        onConfirm={onConfirm}
        doneAction={doneAction}
      />,
    );
  });
  return tree;
};

describe('CalendarModal', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(FIXED_NOW);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('달마다 주 수가 달라도 창은 같은 높이로 고정된다', () => {
    const tree = mount(jest.fn());
    const heightOf = () =>
      StyleSheet.flatten(tree.root.findByProps({ testID: 'popup-card' }).props.style).height;
    expect(heightOf()).toBe('67%');
    press(tree, '다음 달');
    expect(heightOf()).toBe('67%');
    act(() => tree.unmount());
  });

  it('작은 화면에서는 마지막 주가 보이게 창을 키운다', () => {
    const original = Dimensions.get('window');
    Dimensions.set({ window: { ...original, height: 800 } });
    const tree = mount(jest.fn());
    expect(
      StyleSheet.flatten(
        tree.root.findByProps({ testID: 'popup-card' }).props.style,
      ).height,
    ).toBe('80%');
    act(() => tree.unmount());
    Dimensions.set({ window: original });
  });

  it('고르기 전에는 달력 위에 보조 설명을 두지 않는다', () => {
    const tree = mount(jest.fn());
    const texts = tree.root
      .findAll(n => (n.type as unknown) === 'Text')
      .map(n => [n.props.children].flat().join(''));
    expect(texts).not.toContain('날짜를 선택하세요');
    expect(texts).not.toContain('가는 날과 오는 날을 차례로 눌러요');
    act(() => tree.unmount());
  });

  it('고른 기간을 박·일 수로 알려 준다', () => {
    const tree = mount(jest.fn(), jest.fn(), 'last');

    press(tree, dayLabel(2026, 8, 12));
    press(tree, dayLabel(2026, 8, 13));
    const texts = () =>
      tree.root
        .findAll(n => (n.type as unknown) === 'Text')
        .map(n => [n.props.children].flat().join(''));
    expect(texts().some(t => t.includes('1박 2일'))).toBe(true);
    expect(texts().some(t => t.includes('2박 3일'))).toBe(false);

    act(() => tree.unmount());
  });

  it('출발일만 고르면 다음에 할 일을 알리고, 닫으면 정하지 않는다', () => {
    const onConfirm = jest.fn();
    const onClose = jest.fn();
    const tree = mount(onConfirm, onClose);

    press(tree, dayLabel(2026, 8, 12));
    const texts = tree.root
      .findAll(n => (n.type as unknown) === 'Text')
      .map(n => [n.props.children].flat().join(''));
    expect(texts.some(t => t.includes('돌아오는 날을 골라 주세요'))).toBe(true);

    press(tree, '닫기');
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
    act(() => tree.unmount());
  });

  it('지난 날짜는 누를 수 있는 앞뒤 달 날짜보다 흐리다', () => {
    jest.setSystemTime(new Date(2026, 8, 10, 9, 0, 0));
    const tree = mount(jest.fn());
    const colorOf = (label: string) =>
      StyleSheet.flatten(
        tree.root
          .findByProps({ accessibilityLabel: label })
          .findAll(n => (n.type as unknown) === 'Text')[0].props.style,
      ).color;
    expect(colorOf(dayLabel(2026, 8, 9))).toBe('#D1D5DB');
    expect(colorOf(dayLabel(2026, 7, 31))).toBe('#D1D5DB');
    expect(colorOf(dayLabel(2026, 9, 1))).toBe('#646B78');
    act(() => tree.unmount());
  });

  it('시작일만 고르고 완료하면 당일치기로 확정한다', () => {
    const onConfirm = jest.fn();
    const onClose = jest.fn();
    const tree = mount(onConfirm, onClose);

    press(tree, dayLabel(2026, 8, 12));
    press(tree, '당일치기로 정하기');

    expect(onConfirm).toHaveBeenCalledTimes(1);
    const { startDate, endDate } = onConfirm.mock.calls[0][0];
    expect(startDate.getTime()).toBe(endDate.getTime());
    expect(onClose).toHaveBeenCalled();

    act(() => tree.unmount());
  });

  it('30일을 넘기면 반영하지 않고 경고를 보여준다', () => {
    const onConfirm = jest.fn();
    const tree = mount(onConfirm);

    // 9월 2일 → 10월 3일은 32일이라 한도를 넘는다. 다음 달 날짜는 달을 넘겨야 누를 수 있다.
    press(tree, dayLabel(2026, 8, 2));
    press(tree, '다음 달');
    press(tree, dayLabel(2026, 9, 3));

    expect(onConfirm).not.toHaveBeenCalled();
    expect(
      tree.root.findAllByProps({
        children: '한 번에 최대 30일까지 선택할 수 있어요',
      }).length,
    ).toBeGreaterThan(0);

    act(() => tree.unmount());
  });

  describe('버튼을 눌러야 정해진다', () => {
    it('끝 날짜를 골라도 완료를 누르기 전에는 반영하지 않는다', () => {
      const onConfirm = jest.fn();
      let tree!: renderer.ReactTestRenderer;
      act(() => {
        tree = renderer.create(
          <CalendarModal
            visible
            onClose={jest.fn()}
            onConfirm={onConfirm}
          />,
        );
      });

      press(tree, dayLabel(2026, 8, 12));
      press(tree, dayLabel(2026, 8, 14));
      expect(onConfirm).not.toHaveBeenCalled();

      press(tree, '선택 완료');
      expect(onConfirm).toHaveBeenCalledTimes(1);
      const { startDate, endDate } = onConfirm.mock.calls[0][0];
      expect(startDate.getDate()).toBe(12);
      expect(endDate.getDate()).toBe(14);

      act(() => tree.unmount());
    });

    it('배경을 눌러 닫으면 아무것도 반영하지 않는다', () => {
      const onConfirm = jest.fn();
      const onClose = jest.fn();
      const tree = mount(onConfirm, onClose, 'last');

      press(tree, dayLabel(2026, 8, 12));
      press(tree, '닫기');

      expect(onConfirm).not.toHaveBeenCalled();
      expect(onClose).toHaveBeenCalled();

      act(() => tree.unmount());
    });
  });

  it('생성 흐름이면 다음, 가져오기면 완료로 문구가 갈린다', () => {
    const inFlow = mount(jest.fn(), jest.fn(), 'next');
    expect(
      inFlow.root.findAllByProps({ accessibilityLabel: '다음 단계로' }).length,
    ).toBeGreaterThan(0);
    expect(
      inFlow.root.findAllByProps({ accessibilityLabel: '선택 완료' }),
    ).toHaveLength(0);
    act(() => inFlow.unmount());

    const standalone = mount(jest.fn(), jest.fn(), 'last');
    expect(
      standalone.root.findAllByProps({ accessibilityLabel: '선택 완료' }).length,
    ).toBeGreaterThan(0);
    act(() => standalone.unmount());
  });

  it('닫기 버튼으로도 닫을 수 있다', () => {
    const onConfirm = jest.fn();
    const onClose = jest.fn();
    const tree = mount(onConfirm, onClose, 'last');

    press(tree, '닫기');

    expect(onClose).toHaveBeenCalled();
    // 가져오기 모드에서는 닫기만으로 일정이 복사되면 안 된다.
    expect(onConfirm).not.toHaveBeenCalled();

    act(() => tree.unmount());
  });

  it('일수가 정해져 있으면 출발일만 고르고 끝 날은 따라 정해진다', () => {
    const onConfirm = jest.fn();
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <CalendarModal
          visible
          onClose={jest.fn()}
          onConfirm={onConfirm}
          fixedDays={3}
          doneLabel="이 날짜로 가져가기"
        />,
      );
    });
    const texts = () =>
      tree.root
        .findAll(n => (n.type as unknown) === 'Text')
        .map(n => [n.props.children].flat().join(''));

    expect(texts().some(t => t.includes('출발일을 골라 주세요'))).toBe(true);
    press(tree, dayLabel(2026, 8, 12));
    // 다시 누르면 끝 날이 아니라 출발일이 바뀐다. 달을 넘겨도 일수는 그대로다.
    press(tree, dayLabel(2026, 8, 29));
    expect(texts().some(t => t.includes('2박 3일'))).toBe(true);

    press(tree, '이 날짜로 가져가기');
    const { startDate, endDate } = onConfirm.mock.calls[0][0];
    expect(startDate).toEqual(new Date(2026, 8, 29));
    expect(endDate).toEqual(new Date(2026, 9, 1));
    act(() => tree.unmount());
  });

  it('지난 날짜는 누를 수 없다', () => {
    const onConfirm = jest.fn();
    jest.setSystemTime(new Date(2026, 8, 10, 9, 0, 0));
    const tree = mount(onConfirm);

    // 9월 10일 기준으로 9월 9일은 지난 날짜다.
    expect(
      tree.root.findByProps({ accessibilityLabel: dayLabel(2026, 8, 9) }).props
        .disabled,
    ).toBe(true);

    act(() => tree.unmount());
  });
});
