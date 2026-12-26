import React from 'react';
import renderer, { act } from 'react-test-renderer';

import AirplaneLoading from '../AirplaneLoading';

describe('AirplaneLoading', () => {
  it('로딩 문구와 접근성 정보를 보여준다', () => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<AirplaneLoading />);
    });

    const json = JSON.stringify(tree.toJSON());
    expect(json).toContain('일정을 만들고 있어요');
    expect(json).toContain('잠시만 기다려 주세요');
    expect(
      tree.root.findAll(
        node =>
          node.props.accessibilityRole === 'progressbar' &&
          node.props.accessibilityLabel === '일정을 만들고 있어요',
      ).length,
    ).toBeGreaterThan(0);

    act(() => tree.unmount());
  });
});
