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
        placeName="해녀박물관"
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
  const labels = [
    ...new Set(
      tree.root
        .findAll(node => /넣기$/.test(node.props.accessibilityLabel ?? ''))
        .map(node => node.props.accessibilityLabel),
    ),
  ];
  return { tree, labels };
};

describe('넣을 시간 창', () => {
  it('짧은 빈 시간과 앞 장소를 함께 알려 주고, 누르면 그 시간을 넘긴다', () => {
    const onSelect = jest.fn();
    const { tree, labels } = render(
      [
        place('자매국수', '09:00:00', '11:00:00'),
        place('광치기해변', '11:15:00', '12:00:00'),
      ],
      onSelect,
    );
    expect(labels).toEqual([
      '11:00부터 11:15까지, 빈 시간이 15분뿐이라 짧게 넣어요, 넣기',
      '12:00부터 13:00까지, 광치기해변 바로 다음, 넣기',
    ]);
    act(() =>
      tree.root
        .findAllByProps({ accessibilityLabel: labels[1] })[0]
        .props.onPress(),
    );
    expect(onSelect.mock.calls[0].map((t: string) => t.slice(0, 5))).toEqual([
      '12:00',
      '13:00',
    ]);
    act(() => tree.unmount());
  });

  it('빈 시간이 없으면 안내를 보인다', () => {
    const { tree, labels } = render([place('섭지코지', '09:00:00', '13:00:00')]);
    expect(labels).toEqual([]);
    expect(
      tree.root
        .findAllByType(Text)
        .some(t => String(t.props.children).includes('빈 시간이 없어요')),
    ).toBe(true);
    act(() => tree.unmount());
  });
});
