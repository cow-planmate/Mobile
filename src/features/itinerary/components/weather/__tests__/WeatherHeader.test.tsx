import React from 'react';
import renderer, { act } from 'react-test-renderer';
import WeatherHeader from '../WeatherHeader';
import type { SimpleWeatherInfo } from '../../../../../api/trips';

jest.mock('../WeatherIcon', () => {
  const React = require('react');
  const { View } = require('react-native');
  return () => React.createElement(View, { testID: 'mock-weather-icon' });
});

jest.mock('react-native-linear-gradient', () => {
  const React = require('react');
  const { View } = require('react-native');
  return (props: any) => React.createElement(View, props);
});

const baseWeather: SimpleWeatherInfo = {
  date: '2025-09-19',
  description: '흐림',
  tempMin: 18.6,
  tempMax: 26.4,
  feelsLike: 29.2,
};

const collect = (node: any, out: string[]) => {
  if (typeof node === 'string') {
    out.push(node);
    return;
  }
  if (Array.isArray(node)) {
    node.forEach(child => collect(child, out));
    return;
  }
  if (node?.children) collect(node.children, out);
};

const textsOf = (
  weather: SimpleWeatherInfo,
  appearance: 'default' | 'overlay' | 'band' = 'band',
) => {
  let tree: renderer.ReactTestRenderer | undefined;
  act(() => {
    tree = renderer.create(
      <WeatherHeader dayNumber={1} weather={weather} appearance={appearance} />,
    );
  });
  const out: string[] = [];
  collect(tree!.toJSON(), out);
  return out.join('');
};

describe('WeatherHeader', () => {
  it('band는 상태와 최저·최고를 한 줄로 보여 준다', () => {
    const text = textsOf(baseWeather);

    expect(text).toContain('흐림');
    expect(text).toContain('최저19°최고26°');
  });

  it('band는 체감 온도를 적지 않는다', () => {
    expect(textsOf(baseWeather)).not.toContain('체감');
  });

  it('band에는 일차 글자를 적지 않는다', () => {
    expect(textsOf(baseWeather)).not.toContain('일차');
  });

  it('band는 예보면 값의 출처 문구를 적지 않는다', () => {
    const text = textsOf({ ...baseWeather, dataSource: 'FORECAST' });

    expect(text).not.toContain('기록');
    expect(text).not.toContain('평균');
  });

  it('band는 작년 값이면 짧게 밝힌다', () => {
    const text = textsOf({ ...baseWeather, dataSource: 'LAST_YEAR_ACTUAL' });

    expect(text).toContain('작년 기록');
  });

  it('band는 계절 평균으로 추정한 값이면 짧게 밝힌다', () => {
    const text = textsOf({ ...baseWeather, dataSource: 'SEASONAL_AVERAGE' });

    expect(text).toContain('계절 평균');
  });

  it('overlay는 기존처럼 일차와 °C 단위를 보여 준다', () => {
    const text = textsOf(baseWeather, 'overlay');

    expect(text).toContain('1일차');
    expect(text).toContain('19°C');
  });
});
