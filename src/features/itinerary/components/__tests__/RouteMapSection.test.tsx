import React from 'react';
import renderer, { act } from 'react-test-renderer';
import RouteMapSection from '../RouteMapSection';
import RouteSegmentSheet from '../RouteSegmentSheet';
import {
  Linking,
  PermissionsAndroid,
  Platform,
  Text,
  TouchableOpacity,
} from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import { useDirections, useSegmentInfo } from '../../hooks/useRouteQueries';
import {
  fetchRouteTable,
  fetchRouteTrip,
  RouteTripResponse,
} from '../../../../api/route';
import OptimizedOrderSheet from '../OptimizedOrderSheet';

jest.mock('../KakaoMapView', () => {
  const ReactLib = require('react');
  const move = jest.fn();
  const captured: { props?: Record<string, any> } = {};
  return {
    __esModule: true,
    default: ReactLib.forwardRef((props: Record<string, any>, ref: any) => {
      captured.props = props;
      ReactLib.useImperativeHandle(ref, () => ({
        moveToLocation: move,
      }));
      return null;
    }),
    __move: move,
    __captured: captured,
  };
});

jest.mock('../RouteSegmentSheet', () => ({
  __esModule: true,
  ROUTE_TOP_BAR_BOTTOM: 76,
  NumberBadge: () => null,
  default: () => null,
}));

jest.mock('../../hooks/useRouteQueries', () => ({
  pointsKey: (points: Array<{ lat: number; lng: number }>) =>
    points.map(point => `${point.lat},${point.lng}`).join('|'),
  useDirections: jest.fn(() => ({ data: undefined })),
  useSegmentInfo: jest.fn(() => ({ data: undefined })),
  useTransitLane: () => ({ data: undefined }),
}));

jest.mock('../../../../api/route', () => ({
  fetchRouteTrip: jest.fn(),
  fetchRouteTable: jest.fn(),
  isRouteFallback: (result: unknown) => !result,
}));

jest.mock('@react-native-community/geolocation', () => ({
  __esModule: true,
  default: {
    getCurrentPosition: jest.fn(),
    requestAuthorization: jest.fn(),
    setRNConfiguration: jest.fn(),
  },
}));

const mockShowAlert = jest.fn();

jest.mock('../../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert }),
}));

const mockFetchRouteTrip = fetchRouteTrip as jest.MockedFunction<
  typeof fetchRouteTrip
>;

const mockFetchRouteTable = fetchRouteTable as jest.MockedFunction<
  typeof fetchRouteTable
>;

/** 화면 글자로 버튼을 찾는다 */
const buttonByText = (tree: renderer.ReactTestRenderer, text: string) =>
  tree.root
    .findAllByType(TouchableOpacity)
    .find(node =>
      node.findAllByType(Text).some(label => label.props.children === text),
    )!;

const mapMock = jest.requireMock('../KakaoMapView') as {
  __move: jest.Mock;
  __captured: { props?: Record<string, any> };
};
const mockUseDirections = useDirections as jest.MockedFunction<
  typeof useDirections
>;
const mockGetCurrentPosition = Geolocation.getCurrentPosition as jest.Mock;
const mockSetRNConfiguration = Geolocation.setRNConfiguration as jest.Mock;
const locationPermissionResult = (fine: string, coarse: string) =>
  ({
    [PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION]: fine,
    [PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION]: coarse,
  } as unknown as Awaited<
    ReturnType<typeof PermissionsAndroid.requestMultiple>
  >);

const places = [
  { id: '1', name: 'A', address: '', latitude: 37.1, longitude: 127.1 },
  { id: '2', name: 'B', address: '', latitude: 37.2, longitude: 127.2 },
  { id: '3', name: 'C', address: '', latitude: 37.3, longitude: 127.3 },
];

describe('RouteMapSection', () => {
  it('현재 위치는 GPS만 기다리지 않고 fused 위치 제공자를 우선한다', () => {
    expect(mockSetRNConfiguration).toHaveBeenCalledWith({
      skipPermissionRequests: true,
      locationProvider: 'playServices',
    });
  });

  it('구간마다 고른 이동 방법대로 선을 긋고 대중교통은 점선으로 그린다', () => {
    const drivingMid = { lat: 37.15, lng: 127.12 };
    const footMid = { lat: 37.25, lng: 127.29 };
    const point = (i: number) => ({
      lat: places[i].latitude,
      lng: places[i].longitude,
    });
    mockUseDirections.mockImplementation(
      (target, profile = 'driving') =>
        ({
          data:
            target.length < 2
              ? undefined
              : {
                  path:
                    profile === 'foot'
                      ? [point(0), point(1), footMid, point(2)]
                      : [point(0), drivingMid, point(1), point(2)],
                  distance: 100,
                  duration: 60,
                },
        } as ReturnType<typeof useDirections>),
    );
    const alternative = {
      duration: 90,
      distance: 120,
      path: [point(0), { lat: 37.18, lng: 127.18 }, point(1)],
    };
    (useSegmentInfo as jest.Mock).mockReturnValue({
      data: {
        driving: {
          legs: [{ fromIndex: 0, toIndex: 1, alternatives: [alternative] }],
        },
        foot: null,
        transit: [null, null],
      },
    });

    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<RouteMapSection places={places} />);
    });
    const segments = () => mapMock.__captured.props!.segments;
    const sheet = () => tree!.root.findByType(RouteSegmentSheet).props;
    expect(segments().map((s: any) => s.dashed)).toEqual([true, true]);

    act(() => sheet().onChangeMode(0, 'driving'));
    act(() => sheet().onChangeMode(1, 'foot'));
    expect(segments().map((s: any) => s.dashed)).toEqual([false, false]);
    expect(segments()[0].path).toContainEqual(drivingMid);
    expect(segments()[1].path).toContainEqual(footMid);

    act(() => sheet().onSelectAlternative(0, 0));
    expect(segments()[0].path).toEqual(alternative.path);

    // 이동 방법을 바꾸면 고른 대안 경로는 버린다
    act(() => sheet().onChangeMode(0, 'transit'));
    expect(segments()[0].dashed).toBe(true);
    expect(sheet().alternativeIndexes[0]).toBeUndefined();
    act(() => tree!.unmount());
  });

  it('인터넷이 없어 멈춘 조회는 경로 없음이 아니라 불러오지 못한 것으로 보여 준다', () => {
    (useSegmentInfo as jest.Mock).mockReturnValue({
      data: undefined,
      isPending: true,
      isPaused: true,
      isFetching: false,
      isError: false,
    });
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<RouteMapSection places={places} />);
    });
    expect(tree!.root.findByType(RouteSegmentSheet).props.isError).toBe(true);
    act(() => tree!.unmount());
    (useSegmentInfo as jest.Mock).mockReturnValue({ data: undefined });
  });

  it('구간 정보는 열자마자 조회하고 접었다 펼 수 있다', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<RouteMapSection places={places} />);
    });
    const sheet = () => tree!.root.findByType(RouteSegmentSheet).props;
    expect(useSegmentInfo).toHaveBeenLastCalledWith(expect.any(Array), true);
    expect(sheet().collapsed).toBe(false);
    act(() => sheet().onChangeCollapsed(true));
    expect(sheet().collapsed).toBe(true);
    act(() => tree!.unmount());
  });

  const trip = (visitOrder: number[]): RouteTripResponse => ({
    visitOrder,
    totalDistance: 0,
    totalDuration: 0,
    legs: [],
  });
  const table = (...seconds: number[]) => ({
    profile: 'driving',
    distances: [],
    durations: seconds.map((value, i) => {
      const row: (number | null)[] = [];
      row[i + 1] = value;
      return row;
    }),
  });

  it('새 순서는 확인을 받은 뒤에만 적용한다', async () => {
    mockFetchRouteTrip.mockResolvedValue(trip([0, 2, 1]));
    mockFetchRouteTable
      .mockResolvedValueOnce(table(2400, 2400))
      .mockResolvedValueOnce(table(1560, 1560))
      .mockResolvedValueOnce(table(2400, 2400))
      .mockResolvedValueOnce(table(1560, 1560));
    const onApplyOptimizedOrder = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <RouteMapSection
          places={places}
          onApplyOptimizedOrder={onApplyOptimizedOrder}
        />,
      );
    });

    const findOrder = async () => {
      await act(async () => {
        await buttonByText(tree!, '가까운 순서로 정리').props.onPress();
      });
    };
    await findOrder();
    const sheet = tree!.root.findByType(OptimizedOrderSheet).props;
    expect(sheet.beforeMinutes).toBe(80);
    expect(sheet.afterMinutes).toBe(52);
    expect(sheet.items.map((item: any) => item.originalNumber)).toEqual([
      1, 3, 2,
    ]);
    expect(onApplyOptimizedOrder).not.toHaveBeenCalled();

    act(() => buttonByText(tree!, '취소').props.onPress());
    expect(tree!.root.findAllByType(OptimizedOrderSheet)).toHaveLength(0);
    expect(onApplyOptimizedOrder).not.toHaveBeenCalled();

    await findOrder();
    act(() => buttonByText(tree!, '이 순서로 바꾸기').props.onPress());
    expect(onApplyOptimizedOrder).toHaveBeenCalledWith(['1', '3', '2']);
    act(() => tree!.unmount());
  });

  it('찾아 둔 뒤 그날 장소가 바뀌면 제안을 거둔다', async () => {
    mockFetchRouteTrip.mockResolvedValue(trip([0, 2, 1]));
    mockFetchRouteTable
      .mockResolvedValueOnce(table(2400, 2400))
      .mockResolvedValueOnce(table(1560, 1560));
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <RouteMapSection places={places} onApplyOptimizedOrder={jest.fn()} />,
      );
    });
    await act(async () => {
      await buttonByText(tree!, '가까운 순서로 정리').props.onPress();
    });
    expect(tree!.root.findAllByType(OptimizedOrderSheet)).toHaveLength(1);
    act(() => {
      tree!.update(
        <RouteMapSection
          places={[
            ...places,
            { ...places[0], id: 'custom', latitude: 0, longitude: 0 },
          ]}
          onApplyOptimizedOrder={jest.fn()}
        />,
      );
    });
    expect(tree!.root.findAllByType(OptimizedOrderSheet)).toHaveLength(0);
    act(() => tree!.unmount());
  });

  it('새 순서가 더 빠르지 않으면 바꾸자고 하지 않는다', async () => {
    mockShowAlert.mockClear();
    mockFetchRouteTrip.mockResolvedValue(trip([0, 2, 1]));
    mockFetchRouteTable.mockResolvedValue(table(600, 600));
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <RouteMapSection places={places} onApplyOptimizedOrder={jest.fn()} />,
      );
    });
    await act(async () => {
      await buttonByText(tree!, '가까운 순서로 정리').props.onPress();
    });
    expect(tree!.root.findAllByType(OptimizedOrderSheet)).toHaveLength(0);
    expect(mockShowAlert).toHaveBeenCalledWith(
      expect.objectContaining({ title: '이미 최적 순서예요' }),
    );
    mockShowAlert.mockClear();
    act(() => tree!.unmount());
  });

  it('장소 좌표가 바뀌면 진행 중인 순서 최적화를 취소한다', async () => {
    let resolveTrip: ((value: RouteTripResponse) => void) | undefined;
    mockFetchRouteTrip.mockImplementationOnce(
      () =>
        new Promise(resolve => {
          resolveTrip = resolve;
        }),
    );
    const onApplyOptimizedOrder = jest.fn();

    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <RouteMapSection
          places={places}
          onApplyOptimizedOrder={onApplyOptimizedOrder}
        />,
      );
    });

    act(() => {
      buttonByText(tree!, '가까운 순서로 정리').props.onPress();
    });
    const signal = mockFetchRouteTrip.mock.lastCall![3];

    act(() => {
      tree!.update(
        <RouteMapSection
          places={[...places.slice(0, 2), { ...places[2], latitude: 38 }]}
          onApplyOptimizedOrder={onApplyOptimizedOrder}
        />,
      );
    });
    expect(signal?.aborted).toBe(true);

    await act(async () => {
      resolveTrip?.({
        visitOrder: [0, 1, 2],
        totalDistance: 0,
        totalDuration: 0,
        legs: [],
      });
    });
    expect(onApplyOptimizedOrder).not.toHaveBeenCalled();
    expect(mockShowAlert).not.toHaveBeenCalled();
    act(() => tree!.unmount());
  });

  it('내 위치 단추는 권한을 받은 뒤 지도를 옮기고 실패하면 안내한다', async () => {
    const originalOS = Platform.OS;
    Platform.OS = 'android';
    const requestSpy = jest
      .spyOn(PermissionsAndroid, 'requestMultiple')
      .mockResolvedValue(
        locationPermissionResult(
          PermissionsAndroid.RESULTS.DENIED,
          PermissionsAndroid.RESULTS.GRANTED,
        ),
      );
    mapMock.__move.mockClear();
    mockShowAlert.mockClear();

    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <RouteMapSection places={places} />,
      );
    });
    // 지도 조작 단추는 구간 정보를 펼쳐도 그대로 남는다
    const locateButton = tree!.root
      .findAllByType(TouchableOpacity)
      .find(node => node.props.accessibilityLabel === '내 위치로 이동')!;

    await act(async () => {
      await locateButton.props.onPress();
    });
    expect(requestSpy).toHaveBeenCalledWith(
      expect.arrayContaining([
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
      ]),
    );
    expect(mockGetCurrentPosition).toHaveBeenCalledWith(
      expect.any(Function),
      expect.any(Function),
      expect.objectContaining({ enableHighAccuracy: false }),
    );
    act(() => {
      mockGetCurrentPosition.mock.calls[0][0]({
        coords: { latitude: 37.5665, longitude: 126.978 },
      });
    });
    expect(mapMock.__move).toHaveBeenCalledWith(37.5665, 126.978);
    expect(mockShowAlert).not.toHaveBeenCalled();

    act(() => mapMock.__captured.props!.onLocateResult(false));
    expect(mockShowAlert).toHaveBeenCalledWith(
      expect.objectContaining({ title: '현재 위치를 가져오지 못했어요' }),
    );

    requestSpy.mockResolvedValue(
      locationPermissionResult(
        PermissionsAndroid.RESULTS.DENIED,
        PermissionsAndroid.RESULTS.DENIED,
      ),
    );
    mockShowAlert.mockClear();
    await act(async () => {
      await locateButton.props.onPress();
    });
    expect(mockGetCurrentPosition).toHaveBeenCalledTimes(1);
    expect(mockShowAlert).toHaveBeenCalledTimes(1);
    // 거절하면 켤 수 있는 휴대폰 설정으로 보낸다.
    const denied = mockShowAlert.mock.calls[0][0];
    expect(denied.title).toBe('위치 권한이 꺼져 있어요');
    const openSettings = jest
      .spyOn(Linking, 'openSettings')
      .mockResolvedValue(undefined as any);
    denied.buttons.find((b: any) => b.text === '설정 열기').onPress();
    expect(openSettings).toHaveBeenCalledTimes(1);
    openSettings.mockRestore();

    act(() => tree!.unmount());
    requestSpy.mockRestore();
    Platform.OS = originalOS;
  });
});
