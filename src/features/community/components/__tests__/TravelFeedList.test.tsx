import React from 'react';
import renderer, { act } from 'react-test-renderer';
import TravelFeedList from '../TravelFeedList';

jest.mock('@shopify/flash-list', () => {
  const { View } = require('react-native');
  return {
    FlashList: (props: any) => {
      const {
        data,
        renderItem,
        ListHeaderComponent,
        ListFooterComponent,
        ListEmptyComponent,
        onScroll,
      } = props;
      return (
        <View testID="mock-flash-list" onScroll={onScroll}>
          {ListHeaderComponent && ListHeaderComponent()}
          {data && data.length > 0
            ? data.map((item: any, index: number) => {
                const element = renderItem({ item, index });
                return require('react').cloneElement(element, {
                  key: item.id || index.toString(),
                });
              })
            : ListEmptyComponent &&
              (typeof ListEmptyComponent === 'function'
                ? ListEmptyComponent()
                : ListEmptyComponent)}
          {ListFooterComponent && ListFooterComponent()}
        </View>
      );
    },
  };
});

jest.mock('lucide-react-native/dist/esm/icons/thumbs-up', () => ({
  __esModule: true,
  default: () =>
    require('react').createElement(require('react-native').View, {
      testID: 'mock-icon-thumbsup',
    }),
}));
jest.mock('lucide-react-native/dist/esm/icons/thumbs-down', () => ({
  __esModule: true,
  default: () =>
    require('react').createElement(require('react-native').View, {
      testID: 'mock-icon-thumbsdown',
    }),
}));
jest.mock('lucide-react-native/dist/esm/icons/message-square', () => ({
  __esModule: true,
  default: () =>
    require('react').createElement(require('react-native').View, {
      testID: 'mock-icon-message',
    }),
}));
jest.mock('lucide-react-native/dist/esm/icons/eye', () => ({
  __esModule: true,
  default: () =>
    require('react').createElement(require('react-native').View, {
      testID: 'mock-icon-eye',
    }),
}));
jest.mock('lucide-react-native/dist/esm/icons/copy', () => ({
  __esModule: true,
  default: () =>
    require('react').createElement(require('react-native').View, {
      testID: 'mock-icon-copy',
    }),
}));
jest.mock('lucide-react-native/dist/esm/icons/clock', () => ({
  __esModule: true,
  default: () =>
    require('react').createElement(require('react-native').View, {
      testID: 'mock-icon-clock',
    }),
}));

jest.mock('../../../../utils/normalize', () => ({
  normalize: (size: number) => size,
}));

const mockItem = {
  id: '1',
  title: '제주 3박4일',
  description: '가족과 함께한 여행',
  author: '민영',
  authorAvatar: '',
  authorLevel: 2,
  thumbnailUrl: 'https://example.com/thumb.jpg',
  createdAt: '2026.08.01',
  likes: 3,
  dislikes: 0,
  comments: 1,
  views: 10,
  forks: 0,
  tags: ['#뚜벅이최적화'],
  location: '제주',
  duration: '3박4일',
  routePlaces: ['공항', '성산일출봉', '섭지코지', '광치기해변', '숙소'],
  placeCount: 7,
};

function flattenStyle(style: any): any {
  if (Array.isArray(style)) {
    return Object.assign({}, ...style.map(flattenStyle));
  }
  return style || {};
}

describe('TravelFeedList Component', () => {
  it('조회 실패는 빈 목록과 구분하고 다시 시도할 수 있다', () => {
    const onRefresh = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => { tree = renderer.create(<TravelFeedList items={[]} isError onRefresh={onRefresh} />); });
    expect(JSON.stringify(tree!.toJSON())).toContain('여행기를 불러오지 못했어요');
    expect(JSON.stringify(tree!.toJSON())).not.toContain('등록된 여행기가 없어요');
    const button = tree!.root.findByType(require('react-native').TouchableOpacity);
    act(() => button.props.onPress());
    expect(onRefresh).toHaveBeenCalledTimes(1);
    act(() => tree!.unmount());
  });
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders correctly and loads mock data after timer', async () => {
    let component: any;

    await act(async () => {
      component = renderer.create(<TravelFeedList items={[]} />);
    });

    await act(async () => {
      jest.runAllTimers();
    });

    const tree = component.toJSON();
    expect(tree).toBeTruthy();

    expect(JSON.stringify(tree)).toContain('mock-flash-list');
  });

  it('renders a populated list card', async () => {
    let component: any;

    await act(async () => {
      component = renderer.create(
        <TravelFeedList items={[mockItem]} viewMode="list" />,
      );
    });

    const tree = JSON.stringify(component.toJSON());
    expect(tree).toContain(mockItem.title);
    expect(tree).toContain(mockItem.author);
    // 코스 미리보기는 두 줄에 들어가는 만큼 보여주고 나머지는 접는다.
    // 테스트 화면은 폭이 넓어 첫날 다섯 곳이 모두 들어간다.
    expect(tree).toContain('DAY 1');
    expect(tree).toContain('성산일출봉');
    expect(tree).toContain('숙소');
    expect(tree).toContain('외 2곳');
  });

  it('코스 정보가 없으면 코스 줄을 그리지 않는다', async () => {
    let component: any;

    await act(async () => {
      component = renderer.create(
        <TravelFeedList
          items={[{ ...mockItem, routePlaces: [], placeCount: 0 }]}
          viewMode="list"
        />,
      );
    });

    const tree = JSON.stringify(component.toJSON());
    expect(tree).toContain(mockItem.title);
    expect(tree).not.toContain('DAY 1');
  });

  // 설명이 짧거나 없어도 두 줄 자리를 지켜야 카드마다 코스 줄과 작성자 줄이
  // 같은 높이에서 시작한다.
  it.each([
    ['설명이 있을 때', mockItem.description],
    ['설명이 비었을 때', ''],
  ])('%s 설명 자리를 두 줄 높이로 지킨다', async (_name, description) => {
    let component: any;

    await act(async () => {
      component = renderer.create(
        <TravelFeedList
          items={[{ ...mockItem, description }]}
          viewMode="list"
        />,
      );
    });

    const slots = component.root
      .findAllByType(require('react-native').Text)
      .map((node: any) => flattenStyle(node.props.style))
      .filter((style: any) => style.lineHeight === 19);

    expect(slots).toHaveLength(1);
    expect(slots[0].minHeight).toBe(38);
    expect(slots[0].height).toBeUndefined();
  });

  it.each(['list', 'grid'] as const)(
    '%s에서 줄바꿈 때문에 요약이 조기에 잘리지 않는다',
    async viewMode => {
      let tree: renderer.ReactTestRenderer;
      await act(async () => {
        tree = renderer.create(
          <TravelFeedList
            items={[
              { ...mockItem, description: '첫째 날\n\n둘째 날\t셋째 날' },
            ]}
            viewMode={viewMode}
          />,
        );
      });
      const summary = tree!.root
        .findAllByType(require('react-native').Text)
        .find(node => node.props.children === '첫째 날 둘째 날 셋째 날');
      expect(summary?.props.numberOfLines).toBe(2);
      act(() => tree!.unmount());
    },
  );

  it('목록이 굴러가면 굴러간 거리를 알린다', async () => {
    const onScrollOffset = jest.fn();
    let component: any;

    await act(async () => {
      component = renderer.create(
        <TravelFeedList
          items={[mockItem]}
          viewMode="list"
          onScrollOffset={onScrollOffset}
        />,
      );
    });

    const list = component.root.findAllByProps({
      testID: 'mock-flash-list',
    })[0];

    await act(async () => {
      list.props.onScroll({ nativeEvent: { contentOffset: { y: 140 } } });
    });

    expect(onScrollOffset).toHaveBeenCalledWith(140);
  });

  it('renders a populated grid card with an author avatar fallback', async () => {
    let component: any;

    await act(async () => {
      component = renderer.create(
        <TravelFeedList items={[mockItem]} viewMode="grid" />,
      );
    });

    const tree = JSON.stringify(component.toJSON());
    expect(tree).toContain(mockItem.title);
    expect(tree).toContain(mockItem.author.charAt(0));
  });
});
