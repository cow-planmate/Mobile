import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import ScheduleEditModal from '../ScheduleEditModal';
import { getWeekSegment } from '../scheduleEdit/DepartureDateSheet';
import { normalize } from '../../../../utils/normalize';
import { formatDateLocal } from '../../../../utils/timeUtils';
import { formatTripLength } from '../../utils/scheduleEditDraft';

const mockShowAlert = jest.fn();
jest.mock('../../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert }),
}));

const day = (date: number, places: any[] = []) => ({
  date: new Date(2027, 0, date),
  startTime: '09:00:00',
  endTime: '20:00:00',
  places,
});
const DAYS = [day(6), day(7), day(8), day(9, [{ id: 'a' }, { id: 'b' }])];

const mount = (initialDays: any[] = DAYS) => {
  const onConfirm = jest.fn();
  const onClose = jest.fn();
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <ScheduleEditModal
        visible
        initialDays={initialDays}
        onClose={onClose}
        onConfirm={onConfirm}
      />,
    );
  });
  const texts = () =>
    tree.root
      .findAll(n => (n.type as unknown) === 'Text')
      .map(n =>
        [n.props.children]
          .flat()
          .filter(c => typeof c !== 'object')
          .join(''),
      );
  const button = (label: string) => {
    const found = tree.root.findAll(
      n =>
        n.type === TouchableOpacity &&
        String(n.props.accessibilityLabel ?? '').startsWith(label),
    );
    if (found.length === 0) throw new Error(`버튼 없음: ${label}`);
    return found[found.length - 1];
  };
  const press = (label: string) =>
    act(() => {
      button(label).props.onPress();
    });
  const turn = (label: '시' | '분', actionName: string, times = 1) => {
    for (let i = 0; i < times; i++) {
      act(() => {
        tree.root
          .findAll(
            n =>
              n.props.accessibilityLabel === label &&
              n.props.onAccessibilityAction,
          )[0]
          .props.onAccessibilityAction({ nativeEvent: { actionName } });
      });
    }
  };
  return { tree, texts, button, press, turn, onConfirm, onClose };
};

const savedDates = (onConfirm: jest.Mock) =>
  onConfirm.mock.calls[0][0].map((d: any) => formatDateLocal(d.date));

describe('ScheduleEditModal', () => {
  beforeEach(() => mockShowAlert.mockClear());

  it('처음에는 저장 버튼이 꺼져 있다', () => {
    const { button, texts } = mount();
    expect(button('변경 저장').props.disabled).toBe(true);
    expect(texts()).toContain('장소 2곳');
  });

  it('일수를 바꿔도 버튼을 누르기 전에는 저장하지 않는다', () => {
    const { press, onConfirm, texts } = mount();
    press('하루 추가');
    expect(texts()).toContain('새로 추가');
    expect(onConfirm).not.toHaveBeenCalled();
    press('4박 5일로 변경');
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(savedDates(onConfirm)).toHaveLength(5);
    expect(mockShowAlert).not.toHaveBeenCalled();
  });

  it('줄였다가 다시 늘리면 원래 일정으로 돌아온다', () => {
    const { press, button } = mount();
    press('마지막 날 빼기');
    press('하루 추가');
    expect(button('변경 저장').props.disabled).toBe(true);
  });

  it('장소가 있는 날이 사라지면 저장 전에 한 번 더 묻는다', () => {
    const { press, onConfirm, texts } = mount();
    press('마지막 날 빼기');
    expect(texts()).toContain('장소 2곳 삭제');
    press('2박 3일로 변경');
    expect(onConfirm).not.toHaveBeenCalled();
    const { title, message, buttons } = mockShowAlert.mock.calls[0][0];
    expect(title).toBe('4일차를 삭제할까요?');
    expect(message).toBe('4일차에 넣은 장소도 함께 사라져요.');
    act(() => buttons[1].onPress());
    expect(savedDates(onConfirm)).toHaveLength(3);
  });

  it('빠지는 날은 목록에 남고, 되돌리면 그 날까지 되살아난다', () => {
    const { press, button, onConfirm } = mount();
    press('마지막 날 빼기');
    press('마지막 날 빼기');
    press('마지막 날 빼기');
    expect(() => button('2일차 시간 바꾸기')).toThrow();
    press('3일차 되돌리기');
    button('3일차 시간 바꾸기');
    button('4일차 되돌리기');
    press('2박 3일로 변경');
    act(() => mockShowAlert.mock.calls[0][0].buttons[1].onPress());
    expect(savedDates(onConfirm)).toHaveLength(3);
  });

  it('일수는 1일과 14일에서 멈춘다', () => {
    const one = mount([day(6)]);
    expect(one.button('마지막 날 빼기').props.disabled).toBe(true);
    const full = mount(Array.from({ length: 14 }, (_, i) => day(i + 1)));
    expect(full.button('최대 14일').props.disabled).toBe(true);
  });

  it('출발일을 고르면 전체 날짜가 함께 옮겨진다', () => {
    const { press, button, onConfirm, texts } = mount();
    press('출발일 바꾸기');
    expect(button('출발일 선택').props.disabled).toBe(true);
    press('2027년 1월 13일');
    press('1월 13일 출발로 선택');
    expect(texts()).toContain('날짜만 7일 뒤로 옮겨요');
    expect(onConfirm).not.toHaveBeenCalled();
    press('1월 13일 출발로 변경');
    expect(savedDates(onConfirm)).toEqual([
      '2027-01-13',
      '2027-01-14',
      '2027-01-15',
      '2027-01-16',
    ]);
  });

  it('지금 출발일을 다시 누르면 고르기 전으로 돌아간다', () => {
    const { press, button, texts } = mount();
    press('출발일 바꾸기');
    press('2027년 1월 13일');
    press('2027년 1월 6일');
    expect(button('출발일 선택').props.disabled).toBe(true);
    expect(texts()).toContain('출발일을 골라 주세요');
  });

  it('옮겨 둔 출발일을 원래대로 되돌릴 수 있다', () => {
    const { press, button } = mount();
    press('출발일 바꾸기');
    press('2027년 1월 13일');
    press('1월 13일 출발로 선택');
    press('출발일 바꾸기');
    press('2027년 1월 6일');
    press('1월 6일 출발로 선택');
    expect(button('변경 저장').props.disabled).toBe(true);
  });

  it('시작을 고르면 이어서 종료를 고르고, 목록에 바로 반영된다', () => {
    const { press, turn, texts, onConfirm } = mount();
    press('1일차 시간 바꾸기');
    expect(texts()).toContain('1일차 시작 시간');
    turn('시', 'increment');
    press('시간 선택');
    expect(texts()).toContain('1일차 종료 시간');
    turn('시', 'increment', 4);
    press('시간 선택');
    expect(texts()).toContain('10:00 ~ 24:00');
    expect(texts()).toContain('장소 없음 · 시간 변경');
    press('하루 시간 변경');
    expect(onConfirm.mock.calls[0][0][0]).toMatchObject({
      startTime: '10:00:00',
      endTime: '23:59:00',
    });
  });

  it('검증에 걸린 시간은 화면에도 남기지 않는다', () => {
    const { press, turn, texts } = mount();
    press('1일차 시간 바꾸기');
    turn('시', 'decrement', 10);
    press('시간 선택');
    press('시간 선택');
    expect(mockShowAlert.mock.calls[0][0].title).toBe(
      '시간을 다시 정해 주세요',
    );
    expect(texts().filter(t => t === '09:00 ~ 20:00')).toHaveLength(4);
  });

  it('5분 단위가 아닌 시각도 그대로 열린다', () => {
    const { tree, press } = mount([{ ...day(6), startTime: '09:07:00' }]);
    press('1일차 시간 바꾸기');
    const minute = tree.root.findAll(
      n => n.props.accessibilityLabel === '분' && n.props.accessibilityValue,
    )[0];
    expect(minute.props.accessibilityValue.text).toBe('7분');
  });

  it('돌려서 멈춘 자리의 시각을 쓴다', () => {
    const { tree, press, texts } = mount([day(6)]);
    press('1일차 시간 바꾸기');
    const wheel = tree.root
      .findAll(
        n => n.props.accessibilityLabel === '시' && n.props.accessibilityValue,
      )[0]
      .findByType(ScrollView);
    const y = wheel.props.contentOffset.y + normalize(44) * 2;
    act(() => {
      wheel.props.onMomentumScrollEnd({
        nativeEvent: { contentOffset: { x: 0, y } },
      });
    });
    press('시간 선택');
    press('시간 선택');
    expect(texts()).toContain('11:00 ~ 20:00');
  });

  it('누르는 곳은 44 이상이다', () => {
    const { button } = mount();
    ['마지막 날 빼기', '하루 추가', '출발일 바꾸기', '변경 저장'].forEach(
      label => {
        const style = StyleSheet.flatten(button(label).props.style);
        expect(style.height ?? style.minHeight).toBeGreaterThanOrEqual(
          normalize(44),
        );
      },
    );
  });
});

describe('getWeekSegment', () => {
  const week = (date: number) => new Date(2027, 0, date);
  const range = { start: week(8), end: week(11) };

  it('줄이 바뀌면 이어지는 쪽만 끝까지 닿고 덜 둥글다', () => {
    const first = getWeekSegment(week(3), range, 40)!;
    const second = getWeekSegment(week(10), range, 40)!;
    expect(first.left + first.width).toBe(280);
    expect(first.rightRadius).toBeLessThan(first.leftRadius);
    expect(second.left).toBe(0);
    expect(second.leftRadius).toBeLessThan(second.rightRadius);
    expect(getWeekSegment(week(17), range, 40)).toBeNull();
  });
});

describe('이미 최대 일수를 넘긴 일정', () => {
  it('줄이면 하루만 줄어든다', () => {
    const { press, onConfirm } = mount(
      Array.from({ length: 16 }, (_, i) => day(i + 1)),
    );
    press('마지막 날 빼기');
    press('14박 15일로 변경');
    expect(onConfirm.mock.calls[0][0]).toHaveLength(15);
  });
});

describe('장소보다 좁힌 하루 시간', () => {
  it('장소가 시간표 밖으로 밀려나지 않게 모자란 쪽을 넓힌다', () => {
    const { press, turn, texts } = mount([
      day(6, [
        { id: 'a', name: '해녀의집', startTime: '09:30', endTime: '10:30' },
      ]),
    ]);
    press('1일차 시간 바꾸기');
    turn('시', 'increment', 2);
    press('시간 선택');
    press('시간 선택');
    expect(texts()).toContain('09:00 ~ 20:00');
    // 고른 시간과 달라진 까닭을 그 줄에 적는다.
    expect(texts()).toContain(
      '해녀의집이 09:30에 시작해 09:00부터로 맞췄어요.\n더 줄이려면 장소 시간을 먼저 옮겨 주세요.',
    );
  });
});

describe('창을 연 동안 다른 사람이 고친 장소', () => {
  const withId = (timetableId: number, date: number, places: any[] = []) => ({
    ...day(date, places),
    timetableId,
  });

  it('새로 넣은 장소가 있는 날을 줄이면 삭제 전에 확인한다', () => {
    mockShowAlert.mockClear();
    const { tree, texts, press, onConfirm, onClose } = mount([
      withId(1, 6),
      withId(2, 7),
    ]);
    press('마지막 날 빼기');
    act(() => {
      tree.update(
        <ScheduleEditModal
          visible
          initialDays={[withId(1, 6), withId(2, 7, [{ id: 'new' }])]}
          onClose={onClose}
          onConfirm={onConfirm}
        />,
      );
    });

    expect(texts()).toContain('장소 1곳 삭제');
    press(`${formatTripLength(1)}로 변경`);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(mockShowAlert.mock.calls[0][0].title).toBe('2일차를 삭제할까요?');
  });

  it('그사이 지운 장소는 세지 않는다', () => {
    const { tree, texts, press, onConfirm, onClose } = mount([
      withId(1, 6),
      withId(2, 7, [{ id: 'old' }]),
    ]);
    press('마지막 날 빼기');
    expect(texts()).toContain('장소 1곳 삭제');
    act(() => {
      tree.update(
        <ScheduleEditModal
          visible
          initialDays={[withId(1, 6), withId(2, 7)]}
          onClose={onClose}
          onConfirm={onConfirm}
        />,
      );
    });

    expect(texts()).not.toContain('장소 1곳 삭제');
  });
});
