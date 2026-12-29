import { AppState } from 'react-native';
import { afterDialogClose } from '../afterDialogClose';

describe('afterDialogClose', () => {
  let focus: () => void;
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((
      _type: string,
      listener: () => void,
    ) => {
      focus = listener;
      return { remove: jest.fn() };
    }) as never);
  });
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('화면이 초점을 돌려받으면 한 번만 부른다', () => {
    const callback = jest.fn();
    afterDialogClose(callback);
    expect(callback).not.toHaveBeenCalled();
    focus();
    jest.advanceTimersByTime(2000);
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('소식이 없으면 잠시 뒤에 부르고, 그만두면 부르지 않는다', () => {
    const callback = jest.fn();
    afterDialogClose(callback);
    jest.advanceTimersByTime(2000);
    expect(callback).toHaveBeenCalledTimes(1);
    afterDialogClose(callback)();
    jest.advanceTimersByTime(2000);
    expect(callback).toHaveBeenCalledTimes(1);
  });
});
