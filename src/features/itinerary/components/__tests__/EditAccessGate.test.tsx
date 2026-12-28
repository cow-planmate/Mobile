import React from 'react';
import { DeviceEventEmitter, Text, TouchableOpacity } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import EditAccessGate from '../EditAccessGate';
import { requestEditAccess } from '../../../../api/trips';
import { REQUEST_REJECTED_EVENT } from '../../../../utils/collaborationRequest';

jest.mock('../../../../api/trips', () => ({
  requestEditAccess: jest.fn(() => Promise.resolve()),
}));
jest.mock('../../../../components/common/AppToast', () => () => null);
jest.mock('../../../../components/common/LoadingSpinner', () => ({
  Spinner: () => null,
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, left: 0, right: 0, bottom: 0 }),
}));

describe('EditAccessGate', () => {
  it('요청이 수락돼 걷힌 뒤 권한을 다시 잃으면 새로 요청할 수 있다', async () => {
    const gate = (visible: boolean) => (
      <EditAccessGate visible={visible} planId="p1" onGoBack={jest.fn()} />
    );
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(gate(true));
    });
    const button = () => tree.root.findAllByType(TouchableOpacity)[0];
    const label = () => button().findByType(Text).props.children;

    await act(async () => button().props.onPress());
    expect(requestEditAccess).toHaveBeenCalledWith('p1');
    expect(label()).toBe('요청 완료');

    act(() => tree.update(gate(false)));
    act(() => tree.update(gate(true)));
    expect(label()).toBe('편집 권한 요청하기');
    expect(button().props.disabled).toBe(false);
    act(() => tree.unmount());
  });

  it('요청이 거절되면 바로 다시 요청할 수 있다', async () => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <EditAccessGate visible planId="p1" onGoBack={jest.fn()} />,
      );
    });
    const button = () => tree.root.findAllByType(TouchableOpacity)[0];

    await act(async () => button().props.onPress());
    expect(button().props.disabled).toBe(true);

    act(() => {
      DeviceEventEmitter.emit(REQUEST_REJECTED_EVENT);
    });
    expect(button().props.disabled).toBe(false);
    expect(button().findByType(Text).props.children).toBe('편집 권한 요청하기');
    act(() => tree.unmount());
  });
});
