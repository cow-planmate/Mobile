import React from 'react';
import { AccessibilityInfo, Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import AppNavigator from '../AppNavigator';

let mockInitializing = true;
let mockGateVisible = true;

jest.mock('../../store/useAuthStore', () => ({
  useAuthStore: (sel: any) =>
    sel({
      user: null,
      isInitializing: mockInitializing,
      needsThemeSelection: false,
      setNeedsThemeSelection: jest.fn(),
    }),
}));
jest.mock('../../hooks/useSplashGate', () => ({
  useSplashGate: () => ({ visible: mockGateVisible }),
}));
jest.mock('../useAuthTransitions', () => ({ useAuthTransitions: () => {} }));
jest.mock('../AppStack', () => () => {
  const { Text: T } = require('react-native');
  return <T>메인화면</T>;
});
jest.mock('../../components/modals/LoginPromptSheet', () => () => null);
jest.mock('../../features/auth', () => ({ ProfileLoginSheet: () => null }));
jest.mock('../../components/common/ThemeSelector', () => () => null);
jest.mock('../../components/common/Logo', () => 'Logo');
jest.mock('../../api/themes', () => ({ savePreferredThemes: jest.fn() }));
jest.mock('react-native-toast-message', () => ({ show: jest.fn() }));

const texts = (tree: renderer.ReactTestRenderer) =>
  tree.root.findAllByType(Text).map(n => n.props.children);
const hasSplash = (tree: renderer.ReactTestRenderer) =>
  tree.root.findAllByProps({ accessibilityLabel: 'planMate' }).length > 0;

const render = async () => {
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(<AppNavigator />);
  });
  return tree;
};

describe('AppNavigator 시작 화면', () => {
  beforeEach(() => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  });
  afterEach(() => jest.restoreAllMocks());

  it('로그인 정보를 읽는 동안은 시작 화면만 있고 메인은 그리지 않는다', async () => {
    mockInitializing = true;
    mockGateVisible = true;
    const tree = await render();
    expect(hasSplash(tree)).toBe(true);
    expect(texts(tree)).not.toContain('메인화면');
  });

  it('읽기가 끝나도 게이트가 열리기 전까지 시작 화면이 메인을 덮고 있다', async () => {
    mockInitializing = false;
    mockGateVisible = true;
    const tree = await render();
    expect(texts(tree)).toContain('메인화면');
    expect(hasSplash(tree)).toBe(true);
  });

  it('게이트가 닫혀 있는 동안은 시작 화면이 터치를 막고 열리면 통과시킨다', async () => {
    mockInitializing = false;
    mockGateVisible = true;
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    jest
      .spyOn(require('react-native-reanimated'), 'withTiming')
      .mockImplementation((toValue: unknown) => toValue);
    const tree = await render();
    expect(tree.root.findByProps({ accessibilityLabel: 'planMate' }).props.pointerEvents).toBe('auto');
    mockGateVisible = false;
    await act(async () => {
      tree.update(<AppNavigator />);
    });
    expect(tree.root.findByProps({ accessibilityLabel: 'planMate' }).props.pointerEvents).toBe('none');
    act(() => tree.unmount());
  });

  it('게이트가 열리면 시작 화면이 사라지고 메인이 남는다', async () => {
    mockInitializing = false;
    mockGateVisible = false;
    const tree = await render();
    expect(texts(tree)).toContain('메인화면');
    expect(hasSplash(tree)).toBe(false);
  });
});
