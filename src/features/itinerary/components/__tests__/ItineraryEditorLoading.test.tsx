import React from 'react';
import renderer, { act } from 'react-test-renderer';
import ItineraryEditorLoading from '../ItineraryEditorLoading';

jest.mock('../../../../hooks/useScreenInsets', () => ({
  useScreenInsets: () => ({}),
}));

describe('ItineraryEditorLoading', () => {
  const render = (failed: boolean) => {
    const onRetry = jest.fn();
    const onBack = jest.fn();
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ItineraryEditorLoading
          failed={failed}
          onRetry={onRetry}
          onBack={onBack}
        />,
      );
    });
    const press = (accessibilityLabel: string) =>
      act(() => tree.root.findByProps({ accessibilityLabel }).props.onPress());
    return { tree, onRetry, onBack, press };
  };

  it('불러오는 동안에도 뒤로 나갈 수 있다', () => {
    const { tree, onBack, press } = render(false);
    expect(
      tree.root.findAllByProps({ accessibilityLabel: '일정을 불러오는 중' })
        .length,
    ).toBeGreaterThan(0);
    press('뒤로 가기');
    expect(onBack).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });

  it('못 불러오면 다시 시도할 수 있다', () => {
    const { tree, onRetry, press } = render(true);
    expect(JSON.stringify(tree.toJSON())).toContain('일정을 불러오지 못했어요');
    press('다시 시도');
    expect(onRetry).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });
});
