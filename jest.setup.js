// react-native의 기본 대역은 글자 크기를 2배로 알려 준다. 테스트는 기본 크기에서 돈다.
const { Dimensions } = require('react-native');
Dimensions.set({
  window: { ...Dimensions.get('window'), fontScale: 1 },
  screen: { ...Dimensions.get('screen'), fontScale: 1 },
});

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  const frame = { x: 0, y: 0, width: 0, height: 0 };
  return {
    SafeAreaProvider: ({ children }) => children,
    SafeAreaView: ({ children, ...props }) =>
      React.createElement('RNCSafeAreaView', props, children),
    SafeAreaInsetsContext: React.createContext(inset),
    SafeAreaFrameContext: React.createContext(frame),
    useSafeAreaInsets: () => inset,
    useSafeAreaFrame: () => frame,
    initialWindowMetrics: { insets: inset, frame },
  };
});

jest.mock('@env', () => ({
  API_URL: 'http://localhost:8080',
  KAKAO_APP_KEY: 'test-kakao-app-key',
  WEB_URL: 'http://localhost:3000',
  OAUTH_CALLBACK_URL: 'https://web.planmate.example/oauth/callback',
  GOOGLE_WEB_CLIENT_ID: 'test-web-client-id.apps.googleusercontent.com',
}), { virtual: true });

// 암호화 저장소. 서비스 이름별로 메모리에 담아 저장·삭제 흐름을 그대로 검증한다.
jest.mock('react-native-keychain', () => {
  const store = new Map();
  const serviceOf = options => (options && options.service) || 'default';
  return {
    ACCESSIBLE: {
      AFTER_FIRST_UNLOCK: 'AccessibleAfterFirstUnlock',
      AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY:
        'AccessibleAfterFirstUnlockThisDeviceOnly',
    },
    setGenericPassword: jest.fn((username, password, options) => {
      const service = serviceOf(options);
      store.set(service, { username, password, service });
      return Promise.resolve({ service, storage: 'mock' });
    }),
    getGenericPassword: jest.fn(options =>
      Promise.resolve(store.get(serviceOf(options)) || false),
    ),
    resetGenericPassword: jest.fn(options =>
      Promise.resolve(store.delete(serviceOf(options))),
    ),
  };
});

jest.mock('@react-native-clipboard/clipboard', () => ({
  setString: jest.fn(),
  getString: jest.fn(() => Promise.resolve('')),
  hasString: jest.fn(() => Promise.resolve(true)),
}));

jest.mock('react-native-toast-message', () => {
  // 창 안에서 그려지기도 하므로 컴포넌트로 둔다.
  const Toast = Object.assign(() => null, {
    show: jest.fn(),
    hide: jest.fn(),
  });
  return { __esModule: true, default: Toast };
});

jest.mock('react-native-linear-gradient', () => {
  const React = require('react');
  const { View } = require('react-native');
  return class LinearGradient extends React.Component {
    render() {
      return <View {...this.props}>{this.props.children}</View>;
    }
  };
});

jest.mock('react-native-date-picker', () => {
  const React = require('react');
  const { View } = require('react-native');
  return class DatePicker extends React.Component {
    render() {
      return <View {...this.props} />;
    }
  };
});

// 플레이 인앱 업데이트는 네이티브 모듈이 없으면 import 시점에 터진다.
jest.mock('sp-react-native-in-app-updates', () => {
  const InAppUpdates = jest.fn().mockImplementation(() => ({
    checkNeedsUpdate: jest.fn(() => Promise.resolve({ shouldUpdate: false })),
    startUpdate: jest.fn(() => Promise.resolve()),
    installUpdate: jest.fn(),
  }));
  return {
    __esModule: true,
    default: InAppUpdates,
    IAUUpdateKind: { FLEXIBLE: 0, IMMEDIATE: 1 },
  };
});

jest.mock('@react-native-community/netinfo', () =>
  require('@react-native-community/netinfo/jest/netinfo-mock'),
);

jest.mock('@react-native-cookies/cookies', () => ({
  clearAll: jest.fn(() => Promise.resolve(true)),
  getAll: jest.fn(() => Promise.resolve({})),
  get: jest.fn(() => Promise.resolve({})),
  set: jest.fn(() => Promise.resolve(true)),
  clearByName: jest.fn(() => Promise.resolve(true)),
  flush: jest.fn(() => Promise.resolve()),
}));

// 위치 모듈은 네이티브 모듈이 없으면 import 시점에 터진다.
jest.mock('@react-native-community/geolocation', () => ({
  __esModule: true,
  default: {
    getCurrentPosition: jest.fn(),
    requestAuthorization: jest.fn(),
    setRNConfiguration: jest.fn(),
  },
}));

// tentap 편집기는 WebView 위에서 도는 웹 번들이라 jest 환경에서는 그대로 뜨지 않는다.
// 편집기 속을 보는 테스트는 없고, HTML↔블록 변환은 richText 테스트가 따로 본다.
jest.mock('@10play/tentap-editor', () => ({
  Images: {},
  TenTapStartKit: [],
  PlaceholderBridge: { configureExtension: jest.fn(() => ({})) },
  RichText: () => null,
  Toolbar: () => null,
  useEditorBridge: () => ({
    setPlaceholder: jest.fn(),
    getHTML: jest.fn(() => Promise.resolve('')),
  }),
  useEditorContent: () => undefined,
}));

// 로그인 화면·프로필 로그인 시트가 쓰는 웹뷰. 네이티브 모듈이라 테스트에서는 빈 View로 대신한다.
jest.mock('react-native-webview', () => {
  const { View } = require('react-native');
  return { WebView: View };
});

// 기기 저장소. 개별 테스트가 직접 mock하면 그쪽이 우선한다.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// 설정의 글자 크기를 저장하는 네이티브 모듈.
require('react-native').NativeModules.TextSize = {
  current: 'system',
  phoneScale: 1,
  setTextSize: jest.fn(),
};

// 줄바꿈을 막는 보이지 않는 표시는 문구 비교를 어긋나게 하므로 테스트에서는 끼우지 않는다.
// 표시 자체를 보는 테스트만 원래 함수를 쓴다.
jest.mock('./src/utils/keepWords', () => ({ keepWords: text => text }));
