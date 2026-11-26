import React from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import ScheduleEditModal from '../ScheduleEditModal';
import { SectionHeader } from '../../../../components/ui';
import { normalize } from '../../../../utils/normalize';

jest.mock('react-native-date-picker', () => {
  const ReactModule = require('react');
  const { View } = require('react-native');
  return (props: any) => ReactModule.createElement(View, props);
});

jest.mock('../../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: jest.fn() }),
}));

const DAYS = [
  { date: new Date(2026, 11, 1), startTime: '09:00:00', endTime: '20:00:00', places: [] },
  { date: new Date(2026, 11, 2), startTime: '09:00:00', endTime: '20:00:00', places: [] },
];

const mount = (onConfirm = jest.fn()) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <ScheduleEditModal visible initialDays={DAYS} onClose={jest.fn()} onConfirm={onConfirm} />,
    );
  });
  return tree;
};

const textsOf = (tree: renderer.ReactTestRenderer) =>
  tree.root
    .findAll(n => (n.type as unknown) === 'Text')
    .map(n => [n.props.children].flat().join(''));

const press = (tree: renderer.ReactTestRenderer, label: string) =>
  act(() => {
    tree.root
      .findAll(n => n.type === TouchableOpacity && n.props.accessibilityLabel === label)[0]
      .props.onPress();
  });

describe('ScheduleEditModal', () => {
  it('머릿줄은 여행 일수 하나이고 날짜와 시간 구역은 글자 없이 선으로만 나뉜다', () => {
    const tree = mount();
    const headers = tree.root.findAllByType(SectionHeader);
    expect(headers.map(h => h.props.title)).toEqual(['여행 일수']);
    expect(tree.root.findAllByProps({ testID: 'section-divider' }).length).toBeGreaterThan(0);
    expect(textsOf(tree)).not.toContain('날짜와 시간');
  });

  it('바로 저장된다는 안내는 창 전체에 한 번만 있다', () => {
    const tree = mount();
    expect(textsOf(tree).filter(t => t === '바꾸면 바로 저장돼요')).toHaveLength(1);
  });

  it('구역 선과 날짜 줄 사이 선이 같은 색이다', () => {
    const tree = mount();
    const section = StyleSheet.flatten(
      tree.root.findAllByProps({ testID: 'section-divider' })[0].props.style,
    );
    const rows = tree.root
      .findAll(n => (n.type as unknown) === 'View' && StyleSheet.flatten(n.props.style)?.borderTopWidth === 1 && n.props.testID === undefined)
      .map(n => StyleSheet.flatten(n.props.style).borderTopColor);
    expect(rows.length).toBeGreaterThan(0);
    rows.forEach(c => expect(c).toBe(section.borderTopColor));
  });

  it('날짜 칸과 시간 칸은 눌러서 여는 같은 44 높이 면이다', () => {
    const tree = mount();
    const buttons = tree.root.findAll(
      n =>
        n.type === TouchableOpacity &&
        /^1일차 (날짜|시작 시간|종료 시간)/.test(n.props.accessibilityLabel ?? ''),
    );
    expect(buttons).toHaveLength(3);
    buttons.forEach(button => {
      const style = StyleSheet.flatten(button.props.style);
      expect(style.height).toBe(normalize(44));
      expect(style.backgroundColor).toBeDefined();
    });
  });

  it('검증에 걸린 시간은 저장하지 않고 화면에도 남기지 않는다', () => {
    const onConfirm = jest.fn();
    const tree = mount(onConfirm);
    press(tree, '1일차 시작 시간');
    act(() => {
      tree.root
        .findAll(n => n.props.mode === 'time')[0]
        .props.onConfirm(new Date(2026, 11, 1, 21, 0));
    });
    expect(onConfirm).not.toHaveBeenCalled();
    const texts = textsOf(tree);
    expect(texts).not.toContain('21:00');
    expect(texts).toContain('09:00');
  });

  it('창은 고정 크기로 열린다', () => {
    const card = mount().root.findByProps({ testID: 'popup-card' });
    expect(StyleSheet.flatten(card.props.style).height).toBe('70%');
  });

  it('일수를 늘리고 줄이는 기존 동작은 그대로다', () => {
    const onConfirm = jest.fn();
    const tree = mount(onConfirm);
    expect(textsOf(tree)).toContain('2일');
    press(tree, '일수 늘리기');
    expect(textsOf(tree)).toContain('3일');
    expect(onConfirm).toHaveBeenCalledTimes(1);
    press(tree, '일수 줄이기');
    press(tree, '일수 줄이기');
    expect(textsOf(tree)).toContain('1일');
    const minus = tree.root.findAll(
      n => n.type === TouchableOpacity && n.props.accessibilityLabel === '일수 줄이기',
    )[0];
    expect(minus.props.accessibilityState.disabled).toBe(true);
  });
});
