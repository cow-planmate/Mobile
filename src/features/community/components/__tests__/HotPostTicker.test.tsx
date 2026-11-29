import React from 'react';
import { AccessibilityInfo } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import HotPostTicker, { TICKER_INTERVAL_MS } from '../HotPostTicker';
import { CommunityPostSummary } from '../../types';

const post = (id: number): CommunityPostSummary => ({
  id,
  userId: `u${id}`,
  category: 'free',
  title: `글 ${id}`,
  author: '한서준',
  level: 1,
  likes: 10 - id,
  dislikes: 0,
  comments: 0,
  views: 0,
  createdAt: '방금',
  createdAtIso: '2026-11-29T09:00:00Z',
});

const button = (tree: renderer.ReactTestRenderer) =>
  tree.root.findAll(
    node =>
      node.props.accessibilityRole === 'button' &&
      typeof node.props.onPress === 'function',
  )[0];

const mount = async (screenReader = false) => {
  jest
    .spyOn(AccessibilityInfo, 'isScreenReaderEnabled')
    .mockResolvedValue(screenReader);
  const onPress = jest.fn();
  let tree: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(
      <HotPostTicker posts={[post(1), post(2), post(3)]} onPress={onPress} />,
    );
  });
  const press = () => act(() => button(tree).props.onPress());
  const tick = () => act(() => jest.advanceTimersByTime(TICKER_INTERVAL_MS));
  return { tree: tree!, onPress, press, tick };
};

describe('지금 뜨는 글 한 줄', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(true);
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('1→2→3→1위로 돌고 누르면 그때 보이는 글로 간다', async () => {
    const { tree, onPress, press, tick } = await mount();

    press();
    tick();
    press();
    tick();
    press();
    tick();
    press();
    expect(onPress.mock.calls.map(call => call[0])).toEqual([
      '1',
      '2',
      '3',
      '1',
    ]);

    act(() => tree.unmount());
  });

  it('화면 낭독기가 켜져 있으면 돌지 않고 세 줄을 한 번에 읽어 준다', async () => {
    const { tree, onPress, press, tick } = await mount(true);

    tick();
    press();
    expect(onPress).toHaveBeenCalledWith('1');
    expect(button(tree).props.accessibilityLabel).toBe(
      '지금 뜨는 글: 1위 글 1 추천 9, 2위 글 2 추천 8, 3위 글 3 추천 7',
    );

    act(() => tree.unmount());
  });
});
