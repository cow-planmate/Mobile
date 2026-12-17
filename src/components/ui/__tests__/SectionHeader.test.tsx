import React from 'react';
import { StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import SectionHeader from '../SectionHeader';
import { normalize } from '../../../utils/normalize';

const render = (
  props: Partial<React.ComponentProps<typeof SectionHeader>> = {},
) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(<SectionHeader title="여행 일수" {...props} />);
  });
  return tree;
};

const title = (tree: renderer.ReactTestRenderer) =>
  tree.root.findAll(
    n => (n.type as unknown) === 'Text' && n.props.children === '여행 일수',
  )[0];

describe('SectionHeader', () => {
  it("size='compact'면 제목이 14다", () => {
    expect(
      StyleSheet.flatten(title(render({ size: 'compact' })).props.style)
        .fontSize,
    ).toBe(normalize(14));
  });

  it('divider면 위에 선을 긋는다', () => {
    const container = StyleSheet.flatten(
      render({ divider: true }).root.findByProps({ testID: 'section-header' })
        .props.style,
    );
    expect(container.borderTopWidth).toBe(1);
    expect(container.borderTopColor).toBe('#E5E7EB');
  });

  it('testID를 바꿀 수 있어 한 화면에 여럿 있어도 찾을 수 있다', () => {
    const tree = render({ testID: 'schedule-section' });
    expect(
      tree.root.findAll(
        n =>
          (n.type as unknown) === 'View' &&
          n.props.testID === 'schedule-section',
      ),
    ).toHaveLength(1);
  });

  it('기본값은 지금과 같다(제목 18, 선 없음)', () => {
    const tree = render();
    expect(StyleSheet.flatten(title(tree).props.style).fontSize).toBe(
      normalize(18),
    );
    const container = StyleSheet.flatten(
      tree.root.findByProps({ testID: 'section-header' }).props.style,
    );
    expect(container.borderTopWidth).toBeUndefined();
  });
});
