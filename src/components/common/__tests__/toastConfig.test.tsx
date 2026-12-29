import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Animated, Text, TouchableOpacity } from 'react-native';
import * as Reanimated from 'react-native-reanimated';
import Toast from 'react-native-toast-message';
import { toastConfig } from '../toastConfig';
import PopupModal from '../../modals/PopupModal';
import { showToastAfterClose } from '../../../utils/toast';

const noop = () => {};

const render = (element: React.ReactElement) => {
  let tree: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(element);
  });
  return tree!;
};

const card = (type: 'success' | 'error' | 'info', params: object) =>
  render(
    <>{toastConfig[type]!({ onPress: noop, props: {}, ...params } as any)}</>,
  );

const texts = (tree: renderer.ReactTestRenderer) =>
  tree.root.findAllByType(Text).map(t => t.props.children);

describe('토스트', () => {
  it('제목과 설명을 함께 보여준다', () => {
    const tree = card('error', { text1: '저장하지 못했어요', text2: '다시' });
    expect(texts(tree)).toEqual(['저장하지 못했어요', '다시']);
  });

  it('애니메이션 줄이기를 켜면 움직임 없이 바로 보여준다', () => {
    jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
    const timing = jest.spyOn(Animated, 'timing');
    const tree = card('success', { text1: '저장했어요' });
    expect(timing).not.toHaveBeenCalled();
    expect(texts(tree)).toEqual(['저장했어요']);
    jest.restoreAllMocks();
  });

  // 라이브러리는 onPress를 안 넘겨도 빈 함수를 채워 준다.
  it('할 일이 없는 토스트는 버튼으로 만들지 않는다', () => {
    const tree = card('info', { text1: '한 번 더 누르면 종료돼요' });
    expect(tree.root.findAllByType(TouchableOpacity)).toHaveLength(0);
  });

  it('할 일이 있으면 글자를 보여주고 눌리게 한다', () => {
    const onPress = jest.fn();
    const tree = card('info', {
      text1: '새 일정 알림이 왔어요',
      props: { actionLabel: '보기' },
      onPress,
    });
    expect(texts(tree)).toContain('보기');
    tree.root.findByType(TouchableOpacity).props.onPress();
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('성공 토스트에도 되돌리기를 달 수 있다', () => {
    const onPress = jest.fn();
    const tree = card('success', {
      text1: '장소를 삭제했어요',
      props: { actionLabel: '되돌리기' },
      onPress,
    });
    expect(texts(tree)).toEqual(['장소를 삭제했어요', '되돌리기']);
    tree.root.findByType(TouchableOpacity).props.onPress();
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('창이 열린 동안만 창 안에 토스트 자리를 둔다', () => {
    jest.useFakeTimers();
    const popup = (visible: boolean) => (
      <PopupModal visible={visible} title="창" onClose={noop}>
        <Text>내용</Text>
      </PopupModal>
    );
    const tree = render(popup(true));
    expect(tree.root.findAllByType(Toast)).toHaveLength(1);
    act(() => {
      tree.update(popup(false));
    });
    expect(tree.root.findAllByType(Toast)).toHaveLength(0);
    act(() => tree.unmount());
    jest.useRealTimers();
  });

  it('창을 닫으며 띄우는 토스트는 창이 사라진 뒤에 뜬다', () => {
    jest.useFakeTimers();
    (Toast.show as jest.Mock).mockClear();
    showToastAfterClose({ type: 'success', text1: '저장했어요' });
    expect(Toast.show).not.toHaveBeenCalled();
    jest.advanceTimersByTime(200);
    expect(Toast.show).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });
});
