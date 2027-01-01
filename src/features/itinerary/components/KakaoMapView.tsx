import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { StyleSheet, View, Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { onlineManager } from '@tanstack/react-query';
import MapPin from 'lucide-react-native/dist/esm/icons/map-pin';
import { KAKAO_APP_KEY } from '@env';
import { RoutePoint } from '../../../api/route';

/** WebView로 주입되는 SVG 문자열 안에서 쓰는 색 — JSX가 아니라 문자열이라 토큰을 직접 넣는다 */
const ROUTE_COLOR = '#1344FF';

const COVER_FADE_MS = 200;

export interface MapPlace {
  id: string;
  placeRefId?: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  place_url?: string;
}

export interface MapSegment {
  path: RoutePoint[];
  /** 대중교통처럼 실제 길을 그대로 따라가지 않는 구간은 점선으로 그린다 */
  dashed: boolean;
}

/** 지도 위에 겹쳐 뜬 막대와 시트를 피해 장소를 보여 줄 위아래 여백 */
export interface MapPadding {
  top: number;
  bottom: number;
}

interface KakaoMapViewProps {
  places: MapPlace[];

  segments?: MapSegment[];
  padding?: MapPadding;
  style?: object;
  /** 장소가 없어도 안내 대신 지도를 보여 준다 */
  keepMapWhenEmpty?: boolean;
  /** 내 위치 이동 결과 — 성공하면 true, 권한 거부나 조회 실패면 false */
  onLocateResult?: (ok: boolean) => void;
}

export interface KakaoMapViewHandle {
  moveToLocation: (latitude: number, longitude: number) => void;
  /** 지도를 받지 못해 비어 있을 때만 새로 연다 */
  reloadIfFailed: () => void;
}

const hasKakaoAppKey = !!(KAKAO_APP_KEY ?? '').trim();

const toScriptSafeJson = (value: unknown): string =>
  JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

function KakaoMapView(
  {
    places,
    segments,
    padding,
    style,
    keepMapWhenEmpty = false,
    onLocateResult,
  }: KakaoMapViewProps,
  ref: React.Ref<KakaoMapViewHandle>,
) {
  const webViewRef = useRef<WebView>(null);

  const isLoadedRef = useRef(false);

  // 카카오 지도를 받지 못하면 빈 바탕으로 멈춰 있어서, 인터넷이 돌아오면 새로 연다.
  const isMapReadyRef = useRef(false);
  const [loadCount, setLoadCount] = useState(0);
  // 여행지가 다 그려질 때까지 지도를 가려, 하얀 바탕이나 다른 지역이 보이지 않게 한다.
  const [cover, setCover] = useState<'loading' | 'shown' | 'failed'>('loading');
  const coverOpacity = useSharedValue(1);
  useEffect(() => {
    coverOpacity.value =
      cover === 'shown' ? withTiming(0, { duration: COVER_FADE_MS }) : 1;
  }, [cover, coverOpacity]);
  const coverStyle = useAnimatedStyle(() => ({ opacity: coverOpacity.value }));
  const reloadIfFailed = useCallback(() => {
    if (!isMapReadyRef.current) setLoadCount(count => count + 1);
  }, []);
  useEffect(
    () =>
      onlineManager.subscribe(isOnline => {
        if (isOnline) reloadIfFailed();
      }),
    [reloadIfFailed],
  );

  const validPlaces = useMemo(
    () => places.filter(p => p.latitude !== 0 && p.longitude !== 0),
    [places],
  );

  // 글자로 견주면 목록이 새로 만들어져도 내용이 같을 때는 다시 보내지 않는다.
  const placesJson = useMemo(
    () =>
      toScriptSafeJson(
        validPlaces.map((p, idx) => ({
          id: p.id,
          name: p.name,
          address: p.address,
          lat: p.latitude,
          lng: p.longitude,
          placeUrl: p.place_url || '',
          order: idx + 1,
        })),
      ),
    [validPlaces],
  );

  const pushMapState = useCallback(() => {
    if (!isLoadedRef.current || !webViewRef.current) {
      return;
    }

    webViewRef.current.injectJavaScript(`
      if (window.__setPlaces) { window.__setPlaces(${placesJson}); }
      true;
    `);
  }, [placesJson]);

  // 장소를 다시 보내면 지도 위치가 처음으로 돌아가므로, 선과 여백은 따로 보낸다.
  const pushSegments = useCallback(() => {
    if (!isLoadedRef.current || !webViewRef.current) {
      return;
    }
    webViewRef.current.injectJavaScript(`
      if (window.__setSegments) {
        window.__setSegments(${toScriptSafeJson(segments ?? [])});
      }
      true;
    `);
  }, [segments]);

  const paddingTop = padding?.top;
  const paddingBottom = padding?.bottom;
  const pushPadding = useCallback(() => {
    if (
      !isLoadedRef.current ||
      !webViewRef.current ||
      paddingTop == null ||
      paddingBottom == null
    ) {
      return;
    }
    webViewRef.current.injectJavaScript(`
      if (window.__setPadding) {
        window.__setPadding(${paddingTop}, ${paddingBottom});
      }
      true;
    `);
  }, [paddingTop, paddingBottom]);

  useEffect(() => {
    pushPadding();
  }, [pushPadding]);

  useEffect(() => {
    pushMapState();
  }, [pushMapState]);

  useEffect(() => {
    pushSegments();
  }, [pushSegments]);

  const handleLoadStart = useCallback(() => {
    isLoadedRef.current = false;
    isMapReadyRef.current = false;
    setCover('loading');
  }, []);

  const handleLoadEnd = useCallback(() => {
    isLoadedRef.current = true;
    pushPadding();
    pushMapState();
    pushSegments();
  }, [pushPadding, pushMapState, pushSegments]);

  useImperativeHandle(
    ref,
    () => ({
      moveToLocation: (latitude: number, longitude: number) => {
        if (!isLoadedRef.current || !webViewRef.current) {
          onLocateResult?.(false);
          return;
        }
        webViewRef.current.injectJavaScript(`
          if (window.__setCurrentLocation) {
            window.__setCurrentLocation(${latitude}, ${longitude});
          }
          else if (window.ReactNativeWebView) {
            window.ReactNativeWebView.postMessage(
              JSON.stringify({ type: 'locate', ok: false }),
            );
          }
          true;
        `);
      },
      reloadIfFailed,
    }),
    [onLocateResult, reloadIfFailed],
  );

  const handleMessage = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const payload = JSON.parse(event.nativeEvent.data);
        if (payload?.type === 'ready') {
          isMapReadyRef.current = true;
        } else if (payload?.type === 'drawn') {
          setCover('shown');
        } else if (payload?.type === 'failed') {
          setCover('failed');
        } else if (payload?.type === 'locate') {
          onLocateResult?.(payload.ok === true);
        }
      } catch {
        // 지도에서 온 메시지가 아니면 무시한다
      }
    },
    [onLocateResult],
  );

  // 처음 장소는 지도를 만들 때부터 넣어 둔다. 나중에 보내면 엉뚱한 곳이 먼저 보인다.
  // 지도를 새로 열 때도 그때의 장소로 시작한다.
  const initialPlacesRef = useRef(placesJson);
  initialPlacesRef.current = placesJson;

  const html = useMemo(() => {
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"/>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 100%; height: 100%; overflow: hidden; }
    #map { width: 100%; height: 100%; }

    /* 번호 동그라미의 가운데가 장소 위치에 오도록 폭을 동그라미에 맞춘다 */
    .marker-wrap {
      position: relative;
      display: block;
      width: 34px;
      height: 34px;
      cursor: pointer;
      border: 0;
      background: transparent;
    }
    .marker-pill {
      position: absolute;
      left: 0;
      top: 0;
      display: flex;
      align-items: center;
      width: max-content;
      max-width: 200px;
      height: 34px;
      gap: 7px;
      padding: 0 12px 0 5px;
      background: #FFFFFF;
      color: #1A1A1A;
      border-radius: 17px;
      font-size: 13px;
      font-weight: 700;
      white-space: nowrap;
      box-shadow: 0 2px 8px rgba(26, 26, 26, 0.12);
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
    }
    .marker-number {
      display: flex;
      flex-shrink: 0;
      align-items: center;
      justify-content: center;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      color: #FFFFFF;
      background: ${ROUTE_COLOR};
    }
    .marker-name {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    /* 번호 동그라미 바로 위에 뜬다. 아래 여백은 동그라미 반지름에 틈을 더한 것이다. */
    .info-wrap {
      width: 220px;
      padding-bottom: 27px;
      pointer-events: none;
    }
    .info-card {
      position: relative;
      padding: 12px 14px;
      border-radius: 14px;
      background: #FFFFFF;
      box-shadow: 0 2px 8px rgba(26, 26, 26, 0.16);
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      pointer-events: auto;
    }
    .info-card::after {
      content: '';
      position: absolute;
      left: 50%;
      bottom: -6px;
      width: 14px;
      height: 14px;
      margin-left: -7px;
      border-radius: 2px;
      background: #FFFFFF;
      transform: rotate(45deg);
    }
    .info-card .place-name {
      padding-right: 26px;
      font-size: 15px;
      line-height: 20px;
      font-weight: 700;
      color: #1A1A1A;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .info-card .place-addr {
      margin-top: 2px;
      font-size: 13px;
      line-height: 18px;
      color: #4B5563;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .info-card .place-link {
      position: relative;
      z-index: 1;
      display: flex;
      align-items: center;
      height: 44px;
      margin-bottom: -10px;
      font-size: 14px;
      font-weight: 700;
      color: #1344FF;
      text-decoration: none;
    }
    .info-card .info-close {
      position: absolute;
      top: 0;
      right: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 44px;
      height: 44px;
      border: 0;
      background: transparent;
    }

    .me-dot {
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: ${'#1344FF'};
      border: 3px solid ${'#FFFFFF'};
      box-shadow: 0 0 0 4px rgba(19, 68, 255, 0.22);
    }

  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var __pending = { places: ${initialPlacesRef.current}, segments: null, padding: null };
    window.__setPlaces = function(places) { __pending.places = places; };
    window.__setSegments = function(segments) { __pending.segments = segments; };
    window.__setPadding = function(top, bottom) {
      __pending.padding = { top: top, bottom: bottom };
    };
    // 장소 이름·주소는 사용자가 쓰거나 함께 편집하는 사람이 넣은 글이라 HTML로
    // 그대로 붙이면 스크립트가 실행될 수 있다. 글자로만 보이게 바꾼다.
    window.__escapeHtml = function(value) {
      return String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    };
    // 링크는 http(s)만 연다. javascript: 같은 주소는 버린다.
    window.__safeUrl = function(value) {
      var url = String(value == null ? '' : value).trim();
      return /^https?:\\/\\//i.test(url) ? url : '';
    };
  </script>
  <script src="https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_APP_KEY}&libraries=services&autoload=false"></script>
  <script>
    window.__post = function(message) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify(message));
      }
    };
    if (!window.kakao || !window.kakao.maps) window.__post({ type: 'failed' });
    kakao.maps.load(function() {
      var container = document.getElementById('map');
      var options = {
        center: new kakao.maps.LatLng(36.5, 127.8),
        level: 13
      };
      var map = new kakao.maps.Map(container, options);

      var markerOverlays = [];
      var clickMarkers = [];
      var openInfo = null;
      var segmentLines = [];
      var padding = null;

      function clearPlaceOverlays() {
        markerOverlays.forEach(function(o) { o.setMap(null); });
        markerOverlays = [];
        clickMarkers.forEach(function(m) { m.setMap(null); });
        clickMarkers = [];
        closePlaceInfo();
      }

      function closePlaceInfo() {
        if (openInfo) openInfo.setMap(null);
        openInfo = null;
      }

      // 위쪽 막대나 화면 끝에 가리면 다 보일 만큼만 지도를 옮긴다.
      function showWholeInfo(position, card) {
        var point = map.getProjection().containerPointFromCoords(position);
        var half = card.offsetWidth / 2 + 12;
        var minTop = padding ? padding.top - 17 : 12;
        var moveX = Math.max(0, half - point.x) ||
          Math.min(0, container.clientWidth - half - point.x);
        var moveY = Math.max(0, minTop + card.offsetHeight - point.y);
        if (moveX || moveY) map.panBy(-moveX, -moveY);
      }

      window.__setPlaces = function(places) {
        clearPlaceOverlays();
        places = places || [];

        if (places.length === 0) {
          window.__fitPlaces = null;
          return;
        }

        var bounds = new kakao.maps.LatLngBounds();

        places.forEach(function(place) {
          var position = new kakao.maps.LatLng(place.lat, place.lng);
          bounds.extend(position);

          var markerContent = document.createElement('button');
          markerContent.className = 'marker-wrap';
          markerContent.type = 'button';
          markerContent.setAttribute('aria-label', place.order + '번 장소 ' + place.name);
          markerContent.innerHTML = '<span class="marker-pill"><span class="marker-number"></span><span class="marker-name"></span></span>';
          markerContent.querySelector('.marker-number').textContent = place.order;
          markerContent.querySelector('.marker-name').textContent = place.name;
          var customOverlay = new kakao.maps.CustomOverlay({
            position: position,
            content: markerContent,
            xAnchor: 0.5,
            yAnchor: 0.5,
            zIndex: 10
          });
          customOverlay.setMap(map);
          markerOverlays.push(customOverlay);

          var safePlaceUrl = window.__safeUrl(place.placeUrl);
          var infoContent = document.createElement('div');
          infoContent.className = 'info-wrap';
          infoContent.innerHTML =
            '<div class="info-card">' +
              '<div class="place-name">' + window.__escapeHtml(place.name) + '</div>' +
              '<div class="place-addr">' + window.__escapeHtml(place.address) + '</div>' +
              (safePlaceUrl
                ? '<a class="place-link" href="' + window.__escapeHtml(safePlaceUrl) + '" target="_blank">장소 정보</a>'
                : '') +
              '<button type="button" class="info-close" aria-label="닫기">' +
                '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4B5563" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
              '</button>' +
            '</div>';
          infoContent.querySelector('.info-close').addEventListener('click', closePlaceInfo);

          // 이름표보다 위에 그려 다른 장소의 이름표에 가리지 않게 한다.
          var infoOverlay = new kakao.maps.CustomOverlay({
            position: position,
            content: infoContent,
            xAnchor: 0.5,
            yAnchor: 1,
            zIndex: 20,
            clickable: true
          });

          var marker = new kakao.maps.Marker({
            position: position,
            map: map,
            title: place.order + '번 장소 ' + place.name
          });
          // 만들 때 준 0은 무시되어 핀이 그대로 보이므로 따로 숨긴다.
          marker.setOpacity(0);
          clickMarkers.push(marker);

          var openPlaceInfo = function() {
            closePlaceInfo();
            infoOverlay.setMap(map);
            openInfo = infoOverlay;
            showWholeInfo(position, infoContent);
          };
          markerContent.addEventListener('click', openPlaceInfo);
          kakao.maps.event.addListener(marker, 'click', openPlaceInfo);
        });

        window.__fitPlaces = function() {
          var top = padding ? padding.top : 32;
          var bottom = padding ? padding.bottom : 32;
          // 시트를 크게 올려 지도가 거의 안 보이면 맞출 자리가 없으므로 그대로 둔다.
          if (container.clientHeight - top - bottom < 80) return;
          if (places.length > 1) {
            // 이름표가 동그라미 오른쪽으로 뻗어서 오른쪽을 더 비운다.
            map.setBounds(bounds, top, 140, bottom, 40);
            // 아주 멀리 떨어진 장소는 지도가 여백을 어긋나게 계산해 화면 밖으로 밀린다.
            // 정해진 배율에서 보이는 자리 가운데로 다시 맞춘다.
            var projection = map.getProjection();
            var sw = projection.containerPointFromCoords(bounds.getSouthWest());
            var ne = projection.containerPointFromCoords(bounds.getNorthEast());
            var centerX = (sw.x + ne.x) / 2 - (container.clientWidth - 140 + 40) / 2;
            var centerY = (sw.y + ne.y) / 2 - (container.clientHeight - bottom + top) / 2;
            // 가장 멀리 봐도 다 안 들어가면 위쪽 막대에 가리지 않게 위부터 맞춘다.
            if (sw.y - ne.y > container.clientHeight - top - bottom) centerY = ne.y - top;
            if (Math.abs(centerX) > 8 || Math.abs(centerY) > 8) {
              map.setCenter(projection.coordsFromContainerPoint(new kakao.maps.Point(
                container.clientWidth / 2 + centerX,
                container.clientHeight / 2 + centerY
              )));
            }
          } else {
            map.setLevel(3);
            map.setCenter(new kakao.maps.LatLng(places[0].lat, places[0].lng));
            map.panBy(0, (bottom - top) / 2);
          }
        };
        window.__fitPlaces();
      };

      window.__setPadding = function(top, bottom) {
        padding = { top: top, bottom: bottom };
        if (window.__fitPlaces) window.__fitPlaces();
      };

      window.__setSegments = function(segments) {
        segmentLines.forEach(function(line) { line.setMap(null); });
        segmentLines = (segments || []).map(function(segment) {
          var line = new kakao.maps.Polyline({
            path: segment.path.map(function(p) {
              return new kakao.maps.LatLng(p.lat, p.lng);
            }),
            strokeWeight: 5,
            strokeColor: "${ROUTE_COLOR}",
            strokeOpacity: 1,
            strokeStyle: segment.dashed ? 'dot' : 'solid'
          });
          line.setMap(map);
          return line;
        });
      };

      var __meOverlay = null;
      function __postLocate(ok) {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(
            JSON.stringify({ type: 'locate', ok: ok })
          );
        }
      }

      window.__setCurrentLocation = function(latitude, longitude) {
          var here = new kakao.maps.LatLng(latitude, longitude);
          if (__meOverlay) {
            __meOverlay.setPosition(here);
          } else {
            var dot = document.createElement('div');
            dot.className = 'me-dot';
            __meOverlay = new kakao.maps.CustomOverlay({
              position: here,
              content: dot,
              zIndex: 9,
            });
            __meOverlay.setMap(map);
          }
          map.panTo(here);
          map.setLevel(3);
          __postLocate(true);
      };

      window.addEventListener('resize', function() {
        map.relayout();
        if (window.__fitPlaces) window.__fitPlaces();
      });

      if (__pending.padding) {
        window.__setPadding(__pending.padding.top, __pending.padding.bottom);
      }
      if (__pending.places) window.__setPlaces(__pending.places);
      if (__pending.segments) window.__setSegments(__pending.segments);
      __pending = { places: null, segments: null, padding: null };
      window.__post({ type: 'ready' });

      // 장소에 맞춘 자리의 지도 조각까지 받은 뒤에 보여 준다. 늦으면 그냥 보여 준다.
      var isDrawn = false;
      function reportDrawn() {
        if (isDrawn) return;
        isDrawn = true;
        window.__post({ type: 'drawn' });
      }
      kakao.maps.event.addListener(map, 'tilesloaded', reportDrawn);
      setTimeout(reportDrawn, 4000);
    });
  </script>
</body>
</html>`;
    // 화면이 떠 있는 동안에는 다시 만들지 않고, 지도를 새로 열 때만 만든다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadCount]);

  if (!hasKakaoAppKey) {
    return (
      <View style={[mapStyles.container, style]}>
        <View style={mapStyles.emptyContainer}>
          <MapPin size={32} color="#D1D5DB" strokeWidth={1.5} />
          <Text style={mapStyles.emptyText}>지도를 불러올 수 없어요</Text>
          <Text style={mapStyles.emptyHint}>
            카카오 지도 키가 설정되지 않았어요.
          </Text>
        </View>
      </View>
    );
  }

  if (validPlaces.length === 0 && !keepMapWhenEmpty) {
    return (
      <View style={[mapStyles.container, style]}>
        <View style={mapStyles.emptyContainer}>
          <MapPin size={32} color="#D1D5DB" strokeWidth={1.5} />
          <Text style={mapStyles.emptyText}>표시할 장소가 없어요</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[mapStyles.container, style]}>
      <WebView
        key={loadCount}
        ref={webViewRef}
        source={{ html }}
        style={mapStyles.webview}
        accessibilityLabel="장소를 표시한 지도"
        javaScriptEnabled={true}
        domStorageEnabled={true}
        originWhitelist={['*']}
        scrollEnabled={false}
        bounces={false}
        mixedContentMode="always"
        allowsInlineMediaPlayback={true}
        onMessage={handleMessage}
        onLoadStart={handleLoadStart}
        onLoadEnd={handleLoadEnd}
      />
      <Animated.View
        // 안내 글도 겹쳐 뜬 막대와 시트를 피해 보이는 자리 가운데에 둔다.
        style={[
          mapStyles.cover,
          { paddingTop, paddingBottom },
          coverStyle,
        ]}
        pointerEvents={cover === 'shown' ? 'none' : 'auto'}
        importantForAccessibility={
          cover === 'loading' ? 'auto' : 'no-hide-descendants'
        }
      >
        {cover === 'loading' && (
          <Text style={mapStyles.coverText}>지도를 불러오고 있어요</Text>
        )}
      </Animated.View>
    </View>
  );
}

export default forwardRef<KakaoMapViewHandle, KakaoMapViewProps>(KakaoMapView);

const mapStyles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: 12,
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  cover: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E9ECEF',
  },
  coverText: {
    fontSize: 14,
    color: '#4B5563',
    fontFamily: 'Pretendard-Medium',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8F9FA',
    gap: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#646B78',
    fontFamily: 'Pretendard-Medium',
  },
  emptyHint: {
    fontSize: 12,
    color: '#B0B6BF',
    fontFamily: 'Pretendard-Medium',
    textAlign: 'center',
    paddingHorizontal: 16,
  },
});
