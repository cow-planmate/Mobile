import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { onlineManager } from '@tanstack/react-query';
import KakaoMapView from '../KakaoMapView';

const mockInject = jest.fn();
jest.mock('react-native-webview', () => {
  const { View } = require('react-native');
  const ReactLib = require('react');
  const MockWebView = ReactLib.forwardRef((props: any, ref: any) => {
    ReactLib.useImperativeHandle(ref, () => ({ injectJavaScript: mockInject }));
    return <View {...props} />;
  });
  return { __esModule: true, default: MockWebView, WebView: MockWebView };
});

/** 지도 HTML의 첫 스크립트(도우미 함수 정의)를 가짜 window에서 실행해 꺼낸다. */
const loadHelpers = () => {
  let tree: renderer.ReactTestRenderer;
  act(() => {
    // 장소가 하나도 없으면 지도 대신 빈 안내만 그린다.
    tree = renderer.create(
      <KakaoMapView
        places={[{ id: '1', name: '장소', latitude: 37.5, longitude: 127 } as any]}
      />,
    );
  });
  const webView = tree!.root.findAll(node => !!node.props.source?.html)[0];
  const html: string = webView.props.source.html;
  const script = html.match(/<script>([\s\S]*?)<\/script>/)![1];
  const win: any = {};
  // eslint-disable-next-line no-new-func
  new Function('window', script)(win);
  act(() => tree!.unmount());
  return win;
};

describe('지도 정보 창에 넣는 글', () => {
  it('장소 이름에 섞인 태그를 글자로 바꾼다', () => {
    const { __escapeHtml } = loadHelpers();
    expect(__escapeHtml('<img src=x onerror=alert(1)>')).toBe(
      '&lt;img src=x onerror=alert(1)&gt;',
    );
    expect(__escapeHtml(`"'&`)).toBe('&quot;&#39;&amp;');
    expect(__escapeHtml(undefined)).toBe('');
  });

  it('장소 링크는 http(s)만 남긴다', () => {
    const { __safeUrl } = loadHelpers();
    expect(__safeUrl('https://place.map.kakao.com/1')).toBe(
      'https://place.map.kakao.com/1',
    );
    expect(__safeUrl('javascript:alert(1)')).toBe('');
    expect(__safeUrl(' JavaScript:alert(1)')).toBe('');
    expect(__safeUrl('')).toBe('');
  });
});

it('목록이 새로 만들어져도 내용이 같으면 지도에 다시 보내지 않는다', () => {
  const list = (name = '장소') => [
    { id: '1', name, latitude: 37.5, longitude: 127 } as any,
  ];
  const sent = () =>
    mockInject.mock.calls.filter(([js]) => js.includes('__setPlaces(')).length;
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(<KakaoMapView places={list()} />);
  });
  act(() =>
    tree.root.findAll(n => !!n.props.source?.html)[0].props.onLoadEnd(),
  );
  expect(sent()).toBe(1);
  act(() => tree.update(<KakaoMapView places={list()} />));
  expect(sent()).toBe(1);
  act(() => tree.update(<KakaoMapView places={list('바뀐 이름')} />));
  expect(sent()).toBe(2);
  act(() => tree.unmount());
});

it('지도를 받지 못한 채 인터넷이 돌아오면 새로 열고, 이미 받았으면 그대로 둔다', () => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <KakaoMapView
        places={[{ id: '1', name: '장소', latitude: 37.5, longitude: 127 } as any]}
      />,
    );
  });
  const webView = () => tree.root.findAll(n => !!n.props.source?.html)[0];
  const reconnect = () =>
    act(() => {
      onlineManager.setOnline(false);
      onlineManager.setOnline(true);
    });
  const first = webView().instance ?? webView();
  reconnect();
  const second = webView().instance ?? webView();
  expect(second).not.toBe(first);

  act(() =>
    webView().props.onMessage({
      nativeEvent: { data: JSON.stringify({ type: 'ready' }) },
    }),
  );
  reconnect();
  expect(webView().instance ?? webView()).toBe(second);
  act(() => tree.unmount());
});

it('여행지가 그려질 때까지 지도를 가리고, 처음 장소는 지도를 만들 때부터 넣는다', () => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <KakaoMapView
        places={[{ id: '1', name: '죽녹원', latitude: 35.3, longitude: 127 } as any]}
      />,
    );
  });
  const webView = () => tree.root.findAll(n => !!n.props.source?.html)[0];
  const waiting = () =>
    tree.root.findAll(n => n.props.children === '지도를 불러오고 있어요').length > 0;
  expect(webView().props.source.html).toMatch(/__pending = \{ places: \[\{[^\n]*죽녹원/);
  expect(waiting()).toBe(true);
  const send = (type: string) =>
    act(() =>
      webView().props.onMessage({
        nativeEvent: { data: JSON.stringify({ type }) },
      }),
    );
  send('ready');
  expect(waiting()).toBe(true);
  send('drawn');
  expect(waiting()).toBe(false);
  act(() => tree.unmount());
});
