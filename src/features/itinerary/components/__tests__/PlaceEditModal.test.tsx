import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { StyleSheet, Text, TextInput } from 'react-native';
import PopupModal from '../../../../components/modals/PopupModal';
import PlaceEditModal from '../PlaceEditModal';
import TimeWheelModal from '../scheduleEdit/TimeWheelModal';

const mockShowAlert = jest.fn();
jest.mock('../../../../contexts/AlertContext', () => ({ useAlert: () => ({ showAlert: mockShowAlert }) }));
jest.mock('../../../../components/modals/PopupModal', () => ({ children, footer }: any) => <>{children}{footer}</>);
jest.mock('../../../../components/common/FallbackImage', () => () => null);
jest.mock('../scheduleEdit/TimeWheelModal', () => () => null);

const place = { id: '1', name: '장소', memo: '', startTime: '09:00:00', endTime: '10:00:00', categoryId: 0 };
const render = (hasNextDay = false) => {
  const onSave = jest.fn();
  const onClose = jest.fn();
  let tree: renderer.ReactTestRenderer;
  act(() => { tree = renderer.create(<PlaceEditModal visible place={place} dayStartTime="09:00" dayEndTime="18:00" hasNextDay={hasNextDay} onSave={onSave} onClose={onClose} onDelete={jest.fn()} />); });
  return { tree: tree!, onSave, onClose };
};
const press = (tree: renderer.ReactTestRenderer, label: RegExp | string) =>
  act(() =>
    tree.root
      .find(
        node =>
          typeof node.type !== 'string' &&
          !!node.props.onPress &&
          (typeof label === 'string'
            ? node.props.accessibilityLabel === label
            : label.test(node.props.accessibilityLabel ?? '')),
      )
      .props.onPress(),
  );
const pick = (tree: renderer.ReactTestRenderer, which: '시작' | '종료', time: string) => {
  press(tree, new RegExp(`^${which} 시간`));
  act(() => tree.root.findByType(TimeWheelModal).props.onConfirm(time));
};
const texts = (tree: renderer.ReactTestRenderer) =>
  tree.root.findAllByType(Text).map(node => [node.props.children].flat().join(''));
const isSaveOff = (tree: renderer.ReactTestRenderer) =>
  tree.root.findAllByProps({ accessibilityLabel: '저장' })[0].props.disabled;
beforeEach(() => jest.clearAllMocks());

it('범위 밖 시간은 보정값을 확인한 뒤에만 저장한다', () => {
  const { tree, onSave } = render();
  pick(tree, '시작', '08:00');
  press(tree, '저장');
  expect(onSave).not.toHaveBeenCalled();
  const alert = mockShowAlert.mock.calls[0][0];
  expect(alert.message).toContain('09:00 ~ 10:00');
  act(() => alert.buttons[1].onPress());
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ startTime: '09:00:00', endTime: '10:00:00' }));
  act(() => tree.unmount());
});

it('다음 일차가 없으면 자정을 넘기는 시간을 막는다', () => {
  const { tree, onSave } = render();
  pick(tree, '종료', '02:00');
  press(tree, '저장');
  expect(onSave).not.toHaveBeenCalled();
  expect(mockShowAlert).toHaveBeenCalledWith(expect.objectContaining({ title: '마지막 일차예요' }));
  act(() => tree.unmount());
});

it('다음 일차가 있으면 종료가 시작보다 빠를 때 24:00까지와 나머지로 나눠 저장한다', () => {
  const { tree, onSave } = render(true);
  pick(tree, '시작', '23:00');
  pick(tree, '종료', '02:00');
  press(tree, '저장');
  expect(onSave).not.toHaveBeenCalled();
  const alert = mockShowAlert.mock.calls[0][0];
  expect(alert.message).toContain('23:00 ~ 24:00');
  expect(alert.message).toContain('00:00 ~ 02:00');
  act(() => alert.buttons[1].onPress());
  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({ startTime: '23:00:00', endTime: '24:00:00', overnightEndTime: '02:00:00' }),
  );
  act(() => tree.unmount());
});

it('실제로 변경한 메모만 닫기 전에 보호한다', () => {
  const { tree, onClose } = render();
  act(() => tree.root.findByType(PopupModal).props.onClose());
  expect(onClose).toHaveBeenCalledTimes(1);
  act(() => tree.root.findByType(TextInput).props.onChangeText('메모'));
  act(() => tree.root.findByType(PopupModal).props.onClose());
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(mockShowAlert).toHaveBeenCalledWith(expect.objectContaining({ title: '저장하지 않고 닫을까요?' }));
  act(() => tree.root.findByType(TextInput).props.onChangeText(''));
  act(() => tree.root.findByType(PopupModal).props.onClose());
  expect(onClose).toHaveBeenCalledTimes(2);
  act(() => tree.unmount());
});

it('창은 내용만큼이고 메모가 길어도 칸 안에서 스크롤한다', () => {
  const { tree } = render();
  expect(tree.root.findByType(PopupModal).props.size).toBeUndefined();
  const style = StyleSheet.flatten(tree.root.findByType(TextInput).props.style);
  expect(style.maxHeight).toBeGreaterThan(style.minHeight);
  act(() => tree.unmount());
});

it('종료 00:00은 다음 날이 아니라 그날의 끝으로 저장한다', () => {
  const onSave = jest.fn();
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <PlaceEditModal visible place={place} dayStartTime="09:00" dayEndTime="24:00:00" hasNextDay onSave={onSave} onClose={jest.fn()} onDelete={jest.fn()} />,
    );
  });
  pick(tree, '시작', '22:00');
  pick(tree, '종료', '00:00');
  press(tree, '저장');
  expect(mockShowAlert).not.toHaveBeenCalled();
  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({ startTime: '22:00:00', endTime: '24:00:00' }),
  );
  expect(onSave.mock.calls[0][0].overnightEndTime).toBeUndefined();
  act(() => tree.unmount());
});

it('시작을 옮기면 머무는 시간을 지키며 종료도 함께 옮긴다', () => {
  const { tree, onSave } = render();
  expect(texts(tree)).toContain('1시간 머물러요');
  pick(tree, '시작', '13:00');
  expect(texts(tree)).toContain('14:00');
  press(tree, '저장');
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ startTime: '13:00:00', endTime: '14:00:00' }));
  act(() => tree.unmount());
});

it('종료가 새벽 6시보다 늦으면 이어 넣지 않고 다시 정하게 한다', () => {
  const { tree, onSave } = render(true);
  pick(tree, '종료', '08:00');
  expect(texts(tree)).toContain('종료 시간이 시작 시간보다 빨라요');
  press(tree, '저장');
  expect(onSave).not.toHaveBeenCalled();
  expect(mockShowAlert).toHaveBeenCalledWith(expect.objectContaining({ title: '시간을 다시 정해 주세요' }));
  act(() => tree.unmount());
});

it('하루 시간을 벗어나면 정할 수 있는 시간을 알린다', () => {
  const { tree } = render();
  pick(tree, '시작', '17:30');
  expect(texts(tree)).toContain('이 날은 09:00 ~ 18:00 안에서 정할 수 있어요');
  act(() => tree.unmount());
});

it('바꾼 것이 있을 때만 저장할 수 있다', () => {
  const { tree } = render();
  expect(isSaveOff(tree)).toBe(true);
  act(() => tree.root.findByType(TextInput).props.onChangeText('메모'));
  expect(isSaveOff(tree)).toBe(false);
  act(() => tree.root.findByType(TextInput).props.onChangeText(''));
  expect(isSaveOff(tree)).toBe(true);
  act(() => tree.unmount());
});

it('묻지 않고 바로 삭제한다', () => {
  const onDelete = jest.fn();
  const onClose = jest.fn();
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(<PlaceEditModal visible place={place} onSave={jest.fn()} onClose={onClose} onDelete={onDelete} />);
  });
  press(tree, '장소 삭제');
  expect(mockShowAlert).not.toHaveBeenCalled();
  expect(onDelete).toHaveBeenCalledWith('1');
  expect(onClose).toHaveBeenCalled();
  act(() => tree.unmount());
});

it('시간이 함께 밀리는 장소를 저장하기 전에 알린다', () => {
  const next = { ...place, id: '2', name: '자매국수', startTime: '10:00', endTime: '11:00' };
  const later = { ...place, id: '3', name: '섭지코지', startTime: '11:00', endTime: '12:00' };
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <PlaceEditModal visible place={place} dayPlaces={[place, next, later] as any} dayStartTime="09:00" dayEndTime="18:00" onSave={jest.fn()} onClose={jest.fn()} onDelete={jest.fn()} />,
    );
  });
  const shifted = () => texts(tree).filter(text => text.includes('함께 바뀌어요'));
  expect(shifted()).toEqual([]);
  pick(tree, '종료', '10:30');
  expect(shifted()).toEqual(['자매국수 외 1곳 시간도 함께 바뀌어요']);
  act(() => tree.unmount());
});

it('앞에 자리가 없으면 넣을 수 있는 시간을 알리고 저장 전에 묻는다', () => {
  mockShowAlert.mockClear();
  const first = { ...place, id: '0', name: '시인이생진시비거리' };
  const target = { ...place, startTime: '10:00:00', endTime: '11:00:00' };
  const onSave = jest.fn();
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <PlaceEditModal visible place={target} dayPlaces={[first, target] as any} dayStartTime="09:00" dayEndTime="18:00" onSave={onSave} onClose={jest.fn()} onDelete={jest.fn()} />,
    );
  });
  pick(tree, '시작', '09:30');
  expect(texts(tree)).toContain('앞에 자리가 없어 10:00부터 넣을 수 있어요');
  press(tree, '저장');
  expect(onSave).not.toHaveBeenCalled();
  const alert = mockShowAlert.mock.calls[0][0];
  expect(alert.title).toBe('시간을 조정해서 저장할까요?');
  expect(alert.message).toBe('앞에 자리가 없어 10:00 ~ 11:00으로 바꿔요.');
  act(() => alert.buttons[1].onPress());
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ startTime: '09:30:00', endTime: '10:30:00' }));
  pick(tree, '시작', '11:00');
  expect(texts(tree)).toContain('1시간 머물러요');
  act(() => tree.unmount());
});

it('뒤에 자리가 없으면 넣을 수 있는 시간을 알리고 저장 전에 묻는다', () => {
  mockShowAlert.mockClear();
  const next = { ...place, id: '2', name: '자매국수', startTime: '10:00:00', endTime: '11:00:00' };
  const onSave = jest.fn();
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <PlaceEditModal visible place={place} dayPlaces={[place, next] as any} dayStartTime="09:00" dayEndTime="18:00" onSave={onSave} onClose={jest.fn()} onDelete={jest.fn()} />,
    );
  });
  pick(tree, '종료', '17:45');
  expect(texts(tree)).toContain('8시간 45분 머물러요');
  pick(tree, '종료', '18:00');
  expect(texts(tree)).toContain('뒤에 자리가 없어 17:45까지 넣을 수 있어요');
  press(tree, '저장');
  expect(onSave).not.toHaveBeenCalled();
  expect(mockShowAlert.mock.calls[0][0].message).toBe('뒤에 자리가 없어 09:00 ~ 17:45으로 바꿔요.');
  act(() => tree.unmount());
});

it('장소 정보를 보고 돌아와도 고치던 내용이 남는다', () => {
  const element = (visible: boolean) => (
    <PlaceEditModal visible={visible} place={place} onSave={jest.fn()} onClose={jest.fn()} onDelete={jest.fn()} onShowDetail={jest.fn()} />
  );
  let tree!: renderer.ReactTestRenderer;
  act(() => { tree = renderer.create(element(true)); });
  act(() => tree.root.findByType(TextInput).props.onChangeText('고치던 메모'));
  act(() => tree.update(element(false)));
  act(() => tree.update(element(true)));
  expect(tree.root.findByType(TextInput).props.value).toBe('고치던 메모');
  act(() => tree.unmount());
});
