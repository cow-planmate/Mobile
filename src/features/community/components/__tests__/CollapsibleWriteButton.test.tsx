import React from 'react';
import { Keyboard } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import CollapsibleWriteButton from '../CollapsibleWriteButton';

describe('글쓰기 단추', () => {
  it('자판이 떠 있는 동안에는 치우고 내려가면 다시 보인다', () => {
    const listeners: Record<string, () => void> = {};
    const spy = jest
      .spyOn(Keyboard, 'addListener')
      .mockImplementation((name, listener) => {
        listeners[name] = listener as () => void;
        return { remove: jest.fn() } as never;
      });
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <CollapsibleWriteButton open onPress={jest.fn()} />,
      );
    });
    expect(tree.toJSON()).not.toBeNull();

    act(() => listeners.keyboardDidShow());
    expect(tree.toJSON()).toBeNull();
    act(() => listeners.keyboardDidHide());
    expect(tree.toJSON()).not.toBeNull();

    act(() => tree.unmount());
    spy.mockRestore();
  });
});
