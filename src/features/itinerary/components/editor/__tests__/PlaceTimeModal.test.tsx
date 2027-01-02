import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import PlaceTimeModal from '../PlaceTimeModal';

jest.mock('../../../../../components/modals/PopupModal', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: ({ children, footer }: any) => (
      <View>
        {children}
        {footer}
      </View>
    ),
  };
});

const place = (name: string, startTime: string, endTime: string) => ({
  id: name,
  name,
  startTime,
  endTime,
});

const render = (places: unknown[], onSelect = jest.fn()) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <PlaceTimeModal
        visible
        place={{ id: 'p', name: '해녀박물관', type: '관광지' } as any}
        day={
          {
            dayNumber: 1,
            startTime: '09:00:00',
            endTime: '13:00:00',
            places,
          } as any
        }
        onSelect={onSelect}
        onClose={jest.fn()}
      />,
    );
  });
  const label = (pattern: RegExp) => [
    ...new Set(
      tree.root
        .findAll(node => pattern.test(node.props.accessibilityLabel ?? ''))
        .map(node => node.props.accessibilityLabel as string),
    ),
  ];
  const press = (name: string) =>
    act(() =>
      tree.root
        .findAll(
          node =>
            node.props.accessibilityLabel === name &&
            typeof node.props.onPress === 'function',
        )[0]
        .props.onPress(),
    );
  return { tree, label, press };
};

describe('넣을 시간 창', () => {
  it('빈 시간을 앞 장소별로 묶고, 고른 시간에 넣는다', () => {
    const onSelect = jest.fn();
    const { tree, label, press } = render(
      [
        place('자매국수', '09:00:00', '11:00:00'),
        place('광치기해변', '11:15:00', '12:00:00'),
      ],
      onSelect,
    );
    expect(label(/비어 있어요$/)).toEqual([
      '자매국수 다음, 15분 비어 있어요',
      '광치기해변 다음, 1시간 비어 있어요',
    ]);
    // 처음에는 맨 앞 시간이 골라져 있다.
    expect(label(/넣기$/)).toEqual(['11:00부터 11:15까지 넣기']);
    press('12:00부터 13:00까지');
    press('12:00부터 13:00까지 넣기');
    expect(onSelect.mock.calls[0].map((t: string) => t.slice(0, 5))).toEqual([
      '12:00',
      '13:00',
    ]);
    act(() => tree.unmount());
  });

  it('빈 시간이 없으면 안내를 보인다', () => {
    const { tree, label } = render([place('섭지코지', '09:00:00', '13:00:00')]);
    expect(label(/넣기$/)).toEqual([]);
    expect(
      tree.root
        .findAllByType(Text)
        .some(t => String(t.props.children).includes('빈 시간이 없어요')),
    ).toBe(true);
    act(() => tree.unmount());
  });
});
