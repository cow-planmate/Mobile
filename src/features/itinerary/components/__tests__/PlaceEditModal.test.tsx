import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { StyleSheet, TextInput } from 'react-native';
import DatePicker from 'react-native-date-picker';
import PopupModal from '../../../../components/modals/PopupModal';
import PlaceEditModal from '../PlaceEditModal';
import { timeToDate } from '../../../../utils/timeUtils';

const mockShowAlert = jest.fn();
jest.mock('../../../../contexts/AlertContext', () => ({ useAlert: () => ({ showAlert: mockShowAlert }) }));
jest.mock('../../../../components/modals/PopupModal', () => ({ children, footer }: any) => <>{children}{footer}</>);
jest.mock('../../../../components/common/FallbackImage', () => () => null);
jest.mock('react-native-date-picker', () => () => null);

const place = { id: '1', name: '장소', memo: '', startTime: '09:00:00', endTime: '10:00:00', categoryId: 0 };
const render = (hasNextDay = false) => {
  const onSave = jest.fn();
  const onClose = jest.fn();
  let tree: renderer.ReactTestRenderer;
  act(() => { tree = renderer.create(<PlaceEditModal visible place={place} dayStartTime="09:00" dayEndTime="18:00" hasNextDay={hasNextDay} onSave={onSave} onClose={onClose} onDelete={jest.fn()} />); });
  return { tree: tree!, onSave, onClose };
};
beforeEach(() => jest.clearAllMocks());

it('범위 밖 시간은 보정값을 확인한 뒤에만 저장한다', () => {
  const { tree, onSave } = render();
  act(() => tree.root.findAllByType(DatePicker)[0].props.onConfirm(timeToDate('08:00')));
  act(() => tree.root.findByProps({ accessibilityLabel: '저장' }).props.onPress());
  expect(onSave).not.toHaveBeenCalled();
  const alert = mockShowAlert.mock.calls[0][0];
  expect(alert.message).toContain('09:00–11:00');
  act(() => alert.buttons[1].onPress());
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ startTime: '09:00:00', endTime: '11:00:00' }));
  act(() => tree.unmount());
});

it('다음 일차가 없으면 자정을 넘기는 시간을 막는다', () => {
  const { tree, onSave } = render();
  act(() => tree.root.findAllByType(DatePicker)[1].props.onConfirm(timeToDate('08:00')));
  act(() => tree.root.findByProps({ accessibilityLabel: '저장' }).props.onPress());
  expect(onSave).not.toHaveBeenCalled();
  expect(mockShowAlert).toHaveBeenCalledWith(expect.objectContaining({ title: '마지막 일차예요' }));
  act(() => tree.unmount());
});

it('다음 일차가 있으면 종료가 시작보다 빠를 때 24:00까지와 나머지로 나눠 저장한다', () => {
  const { tree, onSave } = render(true);
  act(() => tree.root.findAllByType(DatePicker)[0].props.onConfirm(timeToDate('23:00')));
  act(() => tree.root.findAllByType(DatePicker)[1].props.onConfirm(timeToDate('02:00')));
  act(() => tree.root.findByProps({ accessibilityLabel: '저장' }).props.onPress());
  expect(onSave).not.toHaveBeenCalled();
  const alert = mockShowAlert.mock.calls[0][0];
  expect(alert.message).toContain('23:00–24:00');
  expect(alert.message).toContain('00:00–02:00');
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
  act(() => tree.root.findAllByType(DatePicker)[0].props.onConfirm(timeToDate('22:00')));
  act(() => tree.root.findAllByType(DatePicker)[1].props.onConfirm(timeToDate('00:00')));
  act(() => tree.root.findByProps({ accessibilityLabel: '저장' }).props.onPress());
  expect(mockShowAlert).not.toHaveBeenCalled();
  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({ startTime: '22:00:00', endTime: '24:00:00' }),
  );
  expect(onSave.mock.calls[0][0].overnightEndTime).toBeUndefined();
  act(() => tree.unmount());
});
