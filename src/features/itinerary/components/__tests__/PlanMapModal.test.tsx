import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Modal, Text, TouchableOpacity } from 'react-native';
import PlanMapModal from '../PlanMapModal';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

const mockDismissProposal = jest.fn(() => false);

jest.mock('../RouteMapSection', () => ({
  __esModule: true,
  default: ({ ref }: { ref?: React.Ref<unknown> }) => {
    require('react').useImperativeHandle(ref, () => ({
      dismissProposal: mockDismissProposal,
    }));
    return null;
  },
}));

// 공용 mock은 함수만 있는 객체라 화면에 그릴 수 없다.
jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('../KakaoMapView', () => ({
  __esModule: true,
  default: () => null,
}));

describe('PlanMapModal', () => {
  const places = [
    { id: '1', name: '장소 1', address: '', latitude: 37.5, longitude: 127.0 },
    { id: '2', name: '장소 2', address: '', latitude: 37.6, longitude: 127.1 },
  ];

  it('모달 내부를 GestureHandlerRootView로 감싸 제스처 컨텍스트를 제공한다', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <PlanMapModal
          visible
          onClose={jest.fn()}
          places={places}
        />,
      );
    });

    const rootViews = tree!.root.findAllByType(GestureHandlerRootView);
    expect(rootViews.length).toBeGreaterThanOrEqual(1);

    act(() => tree!.unmount());
  });

  it('위쪽 막대에서 날짜를 넘기고, 첫날에는 이전 화살표를 끈다', () => {
    const onNextDay = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <PlanMapModal
          visible
          onClose={jest.fn()}
          places={places}
          dayLabel="1일차"
          dateLabel="1.6(수)"
          onNextDay={onNextDay}
        />,
      );
    });
    const button = (label: string) =>
      tree!.root
        .findAllByType(TouchableOpacity)
        .find(node => node.props.accessibilityLabel === label)!;

    const texts = tree!.root
      .findAllByType(Text)
      .map(node => [node.props.children].flat().join(''));
    expect(texts).toEqual(
      expect.arrayContaining(['1일차 여행 동선', '1.6(수) · 2곳']),
    );
    expect(button('이전 날').props.disabled).toBe(true);
    act(() => button('다음 날').props.onPress());
    expect(onNextDay).toHaveBeenCalledTimes(1);

    act(() => tree!.unmount());
  });

  it('순서 확인 시트가 떠 있으면 뒤로 가기는 그 시트만 닫는다', () => {
    const onClose = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <PlanMapModal visible onClose={onClose} places={places} />,
      );
    });
    const goBack = () =>
      act(() => tree!.root.findByType(Modal).props.onRequestClose());

    mockDismissProposal.mockReturnValueOnce(true);
    goBack();
    expect(onClose).not.toHaveBeenCalled();
    goBack();
    expect(onClose).toHaveBeenCalledTimes(1);

    act(() => tree!.unmount());
  });
});
