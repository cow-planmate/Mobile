import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, {
  Circle,
  Line,
  Path,
  Polygon,
  G,
  SvgProps,
} from 'react-native-svg';
import type { StyleProp, ViewStyle } from 'react-native';

const AnimatedG = Animated.createAnimatedComponent(G) as React.ComponentType<
  React.ComponentProps<typeof G> & { style?: StyleProp<ViewStyle> }
>;

// 끝없이 돌리면 화면을 가만히 둬도 계속 다시 그려 배터리를 많이 쓴다. 처음 6초쯤만 움직인다.
const PLAY_MS = 6000;

/** loopMs짜리 움직임을 PLAY_MS만큼 반복한 뒤, rest에 적은 온전히 보이는 값에 멈춘다. */
const playThenRest = (
  animation: Animated.CompositeAnimation,
  loopMs: number,
  rest: [Animated.Value, number][],
) => {
  // timing 하나만 loop에 넣으면 네이티브가 통째로 반복해 끝났다는 콜백이 오지 않는다. sequence로 감싼다.
  const loop = Animated.loop(Animated.sequence([animation]), {
    iterations: Math.ceil(PLAY_MS / loopMs),
  });
  loop.start(({ finished }) => {
    if (finished) rest.forEach(([value, to]) => value.setValue(to));
  });
  return () => loop.stop();
};

// 애니메이션 줄이기를 켠 휴대폰에서는 반복을 시작하지 않고, 각 그림이 온전히 보이는 값에 멈춰 둔다.
const SunRays = ({ stroke = '#ffa500' }: { stroke?: string }) => {
  const reduceMotion = useReducedMotion();
  const rotation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) return;
    return playThenRest(
      Animated.timing(rotation, {
        toValue: 1,
        duration: 8000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
      8000,
      [[rotation, 0]],
    );
  }, [reduceMotion, rotation]);

  const spin = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const angles = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <AnimatedG style={{ transform: [{ rotate: spin }] }}>
      {angles.map(a => (
        <Line
          key={a}
          x1={0}
          y1={9}
          x2={0}
          y2={12}
          stroke={stroke}
          strokeWidth={2}
          strokeLinecap="round"
          rotation={a}
          origin="0,0"
        />
      ))}
      <Circle r={5} fill={stroke} stroke={stroke} strokeWidth={2} />
    </AnimatedG>
  );
};

const CLOUD_D =
  'M47.7,35.4c0-4.6-3.7-8.2-8.2-8.2c-1,0-1.9,0.2-2.8,0.5c-0.3-3.4-3.1-6.2-6.6-6.2c-3.7,0-6.7,3-6.7,6.7c0,0.8,0.2,1.6,0.4,2.3c-0.3-0.1-0.7-0.1-1-0.1c-3.7,0-6.7,3-6.7,6.7c0,3.6,2.9,6.6,6.5,6.7l17.2,0C44.2,43.3,47.7,39.8,47.7,35.4z';

const Cloud = ({
  fill = '#57A0EE',
  tx = -20,
  ty = -11,
  scaleVal = 1,
  animated = true,
}: {
  fill?: string;
  tx?: number;
  ty?: number;
  scaleVal?: number;
  animated?: boolean;
}) => {
  const reduceMotion = useReducedMotion();
  const drift = useRef(new Animated.Value(reduceMotion ? 0.5 : 0)).current;

  useEffect(() => {
    if (!animated || reduceMotion) return;
    return playThenRest(
      Animated.sequence([
        Animated.timing(drift, {
          toValue: 1,
          duration: 3000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(drift, {
          toValue: 0,
          duration: 3000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
      6000,
      [[drift, 0]],
    );
  }, [animated, drift, reduceMotion]);

  const translateX = drift.interpolate({
    inputRange: [0, 1],
    outputRange: [tx - 2, tx + 2],
  });

  return (
    <AnimatedG
      style={{
        transform: [{ translateX }, { scale: scaleVal }, { translateY: ty }],
      }}
    >
      <Path
        d={CLOUD_D}
        fill={fill}
        stroke="#fff"
        strokeLinejoin="round"
        strokeWidth={1.2}
      />
    </AnimatedG>
  );
};

const RainLines = ({
  count = 3,
  stroke = '#91C0F8',
}: {
  count?: number;
  stroke?: string;
}) => {
  const reduceMotion = useReducedMotion();
  const rainAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) return;
    return playThenRest(
      Animated.timing(rainAnim, {
        toValue: 1,
        duration: 600,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
      600,
      [[rainAnim, 0.4]],
    );
  }, [rainAnim, reduceMotion]);

  const translateY = rainAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 8],
  });

  const opacity = rainAnim.interpolate({
    inputRange: [0, 0.8, 1],
    outputRange: [1, 1, 0],
  });

  const offsets = count === 2 ? [-3, 3] : [-4, 0, 4];
  return (
    <G translate="10,35" rotation={10} origin="0,0">
      {offsets.map((ox, i) => (
        <AnimatedG
          key={i}
          style={{ transform: [{ translateY }, { translateX: ox }], opacity }}
        >
          <Line
            x1={0}
            y1={0}
            x2={0}
            y2={8}
            stroke={stroke}
            strokeWidth={2}
            strokeLinecap="round"
            strokeDasharray="4,4"
          />
        </AnimatedG>
      ))}
    </G>
  );
};

const SnowFlake = ({ cx, cy }: { cx: number; cy: number }) => {
  const reduceMotion = useReducedMotion();
  const rotation = useRef(new Animated.Value(0)).current;
  const fall = useRef(new Animated.Value(reduceMotion ? 0.5 : 0)).current;

  useEffect(() => {
    if (reduceMotion) return;
    return playThenRest(
      Animated.parallel([
        Animated.timing(rotation, {
          toValue: 1,
          duration: 3000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(fall, {
          toValue: 1,
          duration: 2000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ]),
      3000,
      [
        [rotation, 0],
        [fall, 0.5],
      ],
    );
  }, [rotation, fall, reduceMotion]);

  const spin = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const translateY = fall.interpolate({
    inputRange: [0, 1],
    outputRange: [-5, 5],
  });

  const opacity = fall.interpolate({
    inputRange: [0, 0.8, 1],
    outputRange: [1, 1, 0],
  });

  const angles = [0, 45, 90, 135];
  return (
    <AnimatedG
      style={{
        transform: [
          { translateX: cx },
          // 숫자에 애니메이션 값을 + 로 더하면 문자열이 되어 렌더가 깨진다. Animated.add로 더한다.
          { translateY: Animated.add(translateY, cy) as any },
          { rotate: spin },
        ],
        opacity,
      }}
    >
      {angles.map(a => (
        <Line
          key={a}
          x1={0}
          y1={-2.5}
          x2={0}
          y2={2.5}
          stroke="#57A0EE"
          strokeWidth={a === 0 ? 1.2 : 1}
          strokeLinecap="round"
          rotation={a}
          origin="0,0"
        />
      ))}
    </AnimatedG>
  );
};

const Lightning = ({ tx = 4, ty = 28 }: { tx?: number; ty?: number }) => {
  const reduceMotion = useReducedMotion();
  const flash = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) return;
    return playThenRest(
      Animated.sequence([
        Animated.timing(flash, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(flash, {
          toValue: 0,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(flash, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(flash, {
          toValue: 0,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.delay(2000),
      ]),
      2400,
      [[flash, 1]],
    );
  }, [flash, reduceMotion]);

  return (
    <AnimatedG
      style={{
        transform: [{ translateX: tx }, { translateY: ty }, { scale: 1.2 }],
        opacity: flash,
      }}
    >
      <Polygon
        points="11.1,6.9 14.3,-2.9 20.5,-2.9 16.4,4.3 20.3,4.3 11.5,14.6 14.9,6.9"
        fill="#ffa500"
        stroke="#fff"
        strokeWidth={0.8}
      />
    </AnimatedG>
  );
};

const ClearDay = (props: SvgProps) => (
  <Svg viewBox="0 0 50 50" {...props}>
    <G translate="25,25">
      <SunRays />
    </G>
  </Svg>
);

const CloudyDay1 = (props: SvgProps) => (
  <Svg viewBox="0 0 64 64" {...props}>
    <G translate="20,10">
      <G translate="0,16">
        <SunRays />
      </G>
      <Cloud fill="#C6DEFF" tx={-20} ty={-11} />
    </G>
  </Svg>
);

const CloudyDay2 = (props: SvgProps) => (
  <Svg viewBox="0 0 64 64" {...props}>
    <G translate="20,10">
      <G translate="0,16">
        <SunRays />
      </G>
      <Cloud fill="#91C0F8" tx={-20} ty={-11} />
    </G>
  </Svg>
);

const CloudyOriginal = (props: SvgProps) => (
  <Svg viewBox="0 0 64 64" {...props}>
    <G translate="20,10">
      <Cloud fill="#91C0F8" tx={-10} ty={-8} scaleVal={0.6} />
      <Cloud fill="#57A0EE" tx={-20} ty={-11} />
    </G>
  </Svg>
);

const Fog = (props: SvgProps) => (
  <Svg viewBox="0 0 56 48" {...props}>
    <G translate="6,18">
      {[
        { y: 0, x1: 1, x2: 37, da: '3,5,17,5,7' },
        { y: 5, x1: 9, x2: 33, da: '11,7,15' },
        { y: 10, x1: 5, x2: 40, da: '11,7,3,5,9' },
        { y: 15, x1: 7, x2: 42, da: '13,5,9,5,3' },
      ].map((l, i) => (
        <Line
          key={i}
          x1={l.x1}
          y1={l.y}
          x2={l.x2}
          y2={l.y}
          stroke="#c6deff"
          strokeWidth={2}
          strokeLinecap="round"
          strokeDasharray={l.da}
        />
      ))}
    </G>
  </Svg>
);

const Rainy5 = (props: SvgProps) => (
  <Svg viewBox="0 0 64 64" {...props}>
    <G translate="20,10">
      <Cloud />
      <RainLines count={2} />
    </G>
  </Svg>
);

const Rainy6 = (props: SvgProps) => (
  <Svg viewBox="0 0 64 64" {...props}>
    <G translate="20,10">
      <Cloud />
      <RainLines count={3} />
    </G>
  </Svg>
);

const Snowy6 = (props: SvgProps) => (
  <Svg viewBox="0 0 64 64" {...props}>
    <G translate="20,10">
      <Cloud />
      <SnowFlake cx={3} cy={37} />
      <SnowFlake cx={11} cy={37} />
      <SnowFlake cx={20} cy={37} />
    </G>
  </Svg>
);

const Sonagi = (props: SvgProps) => (
  <Svg viewBox="0 0 56 56" {...props}>
    <G translate="16,2">
      <Cloud fill="#91C0F8" tx={-10} ty={-6} scaleVal={0.6} />
      <Cloud fill="#57A0EE" tx={-20} ty={-11} />
      <RainLines count={3} />
      <Lightning tx={-1} ty={28} />
    </G>
  </Svg>
);

const Thunderstorms = (props: SvgProps) => (
  <Svg viewBox="0 0 56 48" {...props}>
    <G translate="16,-2">
      <Cloud fill="#91C0F8" tx={-10} ty={-6} scaleVal={0.6} />
      <Cloud fill="#57A0EE" tx={-20} ty={-11} />
      <Lightning tx={-4} ty={28} />
    </G>
  </Svg>
);

const WEATHER_MAP: Record<string, React.FC<SvgProps>> = {
  맑음: ClearDay,
  '대체로 맑음': CloudyDay1,
  '구름 조금': CloudyDay2,
  흐림: CloudyOriginal,
  안개: Fog,
  이슬비: Rainy5,
  비: Rainy6,
  눈: Snowy6,
  소나기: Sonagi,
  뇌우: Thunderstorms,
};

// 강수 키워드를 하늘 상태 키워드보다 먼저 검사한다 — "흐리고 비"처럼 둘 다
// 포함된 설명이 '흐'에 먼저 걸려 흐림 아이콘으로 잘못 표시되는 것을 막는다.
const KEYWORD_MAP: [string, React.FC<SvgProps>][] = [
  ['뇌우', Thunderstorms],
  ['번개', Thunderstorms],
  ['소나기', Sonagi],
  ['이슬비', Rainy5],
  ['눈', Snowy6],
  ['비', Rainy6],
  ['안개', Fog],
  ['맑', ClearDay],
  ['흐', CloudyOriginal],
  ['구름', CloudyDay2],
];

function getIcon(description: string): React.FC<SvgProps> {
  const exact = WEATHER_MAP[description];
  if (exact) return exact;
  for (const [kw, comp] of KEYWORD_MAP) {
    if (description.includes(kw)) return comp;
  }
  return CloudyOriginal;
}

interface WeatherIconProps {
  description: string;
  size?: number;
}

export default function WeatherIcon({
  description,
  size = 28,
}: WeatherIconProps) {
  const Icon = getIcon(description);
  return <Icon width={size} height={size} />;
}
