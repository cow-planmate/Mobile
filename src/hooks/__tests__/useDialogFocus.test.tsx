import React from 'react';
import { Keyboard } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { useDialogFocus } from '../useDialogFocus';

const input = { focus: jest.fn(), blur: jest.fn(), isFocused: () => true };
const Probe = () => {
  useDialogFocus({ current: input as never }, true);
  return null;
};
const open = () => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(<Probe />);
  });
  act(() => jest.advanceTimersByTime(3000));
  act(() => tree.unmount());
};

describe('useDialogFocus', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
  });
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('키보드가 열렸으면 초점을 한 번만 준다', () => {
    jest.spyOn(Keyboard, 'isVisible').mockReturnValue(true);
    open();
    expect(input.focus).toHaveBeenCalledTimes(1);
    expect(input.blur).not.toHaveBeenCalled();
  });

  it('키보드가 안 열렸으면 세 번까지만 다시 준다', () => {
    jest.spyOn(Keyboard, 'isVisible').mockReturnValue(false);
    open();
    expect(input.focus).toHaveBeenCalledTimes(3);
  });
});
