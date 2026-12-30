import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Animated } from 'react-native';
import * as Reanimated from 'react-native-reanimated';
import WeatherIcon from '../WeatherIcon';

describe('WeatherIcon', () => {
  // 눈송이의 세로 이동은 애니메이션 값이라, 숫자와 + 로 더하면 문자열이 되어 렌더가 깨졌다.
  it('눈 아이콘을 오류 없이 그린다', () => {
    let tree: renderer.ReactTestRenderer;
    expect(() => {
      act(() => {
        tree = renderer.create(<WeatherIcon description="눈" />);
      });
    }).not.toThrow();
    act(() => tree!.unmount());
  });

  it.each(['맑음', '흐림', '비', '눈', '소나기', '뇌우'])(
    '%s 그림은 끝없이 움직이지 않는다',
    description => {
      const loop = jest.spyOn(Animated, 'loop');
      let tree: renderer.ReactTestRenderer;
      act(() => {
        tree = renderer.create(<WeatherIcon description={description} />);
      });
      expect(loop).toHaveBeenCalled();
      loop.mock.calls.forEach(([, config]) =>
        expect(config?.iterations).toBeGreaterThan(0),
      );
      act(() => tree!.unmount());
      jest.restoreAllMocks();
    },
  );

  it.each(['맑음', '흐림', '비', '눈', '소나기', '뇌우'])(
    '애니메이션 줄이기를 켜면 %s 그림이 움직이지 않는다',
    description => {
      jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
      const loop = jest.spyOn(Animated, 'loop');
      let tree: renderer.ReactTestRenderer;
      act(() => {
        tree = renderer.create(<WeatherIcon description={description} />);
      });
      expect(loop).not.toHaveBeenCalled();
      act(() => tree!.unmount());
      jest.restoreAllMocks();
    },
  );
});
