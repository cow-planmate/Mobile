import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import WeatherIcon from './WeatherIcon';
import { SimpleWeatherInfo, WeatherDataSource } from '../../../../api/trips';
import LinearGradient from 'react-native-linear-gradient';
import { WEATHER_BAND_HEIGHT } from '../editor/editorConstants';
import { normalize } from '../../../../utils/normalize';

interface WeatherHeaderProps {
  dayNumber: number;
  weather: SimpleWeatherInfo;
  /** band: 일정 편집 화면의 불투명한 고정 띠. 일차는 위 탭에 있어 적지 않는다. */
  appearance?: 'default' | 'overlay' | 'band' | 'card';
}

const DATA_SOURCE_LABELS: Record<WeatherDataSource, string | null> = {
  FORECAST: null,
  LAST_YEAR_ACTUAL: '작년 같은 기간 기록',
  SEASONAL_AVERAGE: '계절 평균 추정',
};

// 일정 편집의 한 줄 띠는 자리가 좁아서 짧게 쓴다. 예보는 문구가 없다.
const BAND_SOURCE_LABELS: Record<WeatherDataSource, string | null> = {
  FORECAST: null,
  LAST_YEAR_ACTUAL: '작년 기록',
  SEASONAL_AVERAGE: '계절 평균',
};

export default function WeatherHeader({
  dayNumber,
  weather,
  appearance = 'default',
}: WeatherHeaderProps) {
  const isOverlay = appearance === 'overlay';
  const dataSourceLabel = weather.dataSource
    ? DATA_SOURCE_LABELS[weather.dataSource]
    : null;

  if (appearance === 'band') {
    const bandSource = weather.dataSource
      ? BAND_SOURCE_LABELS[weather.dataSource]
      : null;
    const tempMin = Math.round(weather.tempMin);
    const tempMax = Math.round(weather.tempMax);
    return (
      <View style={bandStyles.band}>
        <View style={bandStyles.bandIcon}>
          <WeatherIcon description={weather.description} size={normalize(42)} />
        </View>
        <Text style={bandStyles.bandDescription} numberOfLines={1}>
          {weather.description}
        </Text>
        {/* 최저·최고 글자를 붙여 어느 쪽이 낮은지 알린다. 색은 쓰지 않는다. */}
        <View
          style={bandStyles.bandTemps}
          accessible
          accessibilityLabel={`최저 ${tempMin}도, 최고 ${tempMax}도`}
        >
          <Text style={bandStyles.bandTempLabel}>최저</Text>
          <Text style={bandStyles.bandTemp}>{tempMin}°</Text>
          <Text style={[bandStyles.bandTempLabel, bandStyles.bandTempGap]}>
            최고
          </Text>
          <Text style={bandStyles.bandTemp}>{tempMax}°</Text>
        </View>
        <View style={bandStyles.bandSpacer} />
        {bandSource && (
          <Text style={bandStyles.bandSource} numberOfLines={1}>
            {bandSource}
          </Text>
        )}
      </View>
    );
  }

  if (appearance === 'card') {
    const isCard = true;
    return (
      <View style={[bandStyles.band, isCard && bandStyles.card]}>
        <View style={bandStyles.tempBlock}>
          <Text style={bandStyles.tempLabel}>최고</Text>
          <Text style={[bandStyles.temp, isCard && bandStyles.tempCard]}>
            {Math.round(weather.tempMax)}°
          </Text>
        </View>
        <View style={bandStyles.text}>
          <View style={bandStyles.titleRow}>
            <Text
              style={[bandStyles.description, isCard && bandStyles.descCard]}
              numberOfLines={1}
            >
              {weather.description}
            </Text>
            {dataSourceLabel && (
              <Text style={bandStyles.source} numberOfLines={1}>
                {dataSourceLabel}
              </Text>
            )}
          </View>
          <Text
            style={[bandStyles.detail, isCard && bandStyles.detailCard]}
            numberOfLines={1}
          >
            최저 {Math.round(weather.tempMin)}° · 체감{' '}
            {Math.round(weather.feelsLike ?? weather.tempMax)}°
          </Text>
        </View>
        <WeatherIcon
          description={weather.description}
          size={normalize(isCard ? 32 : 40)}
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, isOverlay && styles.containerOverlay]}>
      <LinearGradient
        colors={[
          'rgba(255, 255, 255, 0)',
          isOverlay ? 'rgba(255, 255, 255, 0.72)' : 'rgba(255, 255, 255, 0.9)',
          isOverlay ? 'rgba(255, 255, 255, 0.96)' : 'rgba(255, 255, 255, 1)',
        ]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.vignette}
      />
      <View style={styles.content}>
        <View style={styles.leftSection}>
          <View style={styles.iconContainer}>
            <WeatherIcon description={weather.description} size={normalize(56)} />
          </View>
          <View style={styles.leftText}>
            <Text style={styles.dayLabel}>{dayNumber}일차</Text>
            <Text
              style={styles.descriptionText}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {weather.description}
            </Text>
            {dataSourceLabel && (
              <Text style={styles.dataSourceText} numberOfLines={1}>
                {dataSourceLabel}
              </Text>
            )}
          </View>
        </View>
        <View style={styles.rightSection}>
          <View style={styles.tempBlock}>
            <Text style={styles.tempLabel}>최저</Text>
            <Text style={[styles.tempValue, { color: '#1344FF' }]}>
              {Math.round(weather.tempMin)}°C
            </Text>
          </View>
          <View style={styles.tempBlock}>
            <Text style={styles.tempLabel}>최고</Text>
            <Text style={[styles.tempValue, { color: '#DC2626' }]}>
              {Math.round(weather.tempMax)}°C
            </Text>
          </View>
          <View style={styles.tempBlock}>
            <Text style={styles.tempLabel}>체감</Text>
            <Text style={[styles.tempValue, { color: '#1A1A1A' }]}>
              {Math.round(weather.feelsLike ?? weather.tempMax)}°C
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const colors = {
  primary: '#1344FF',
  primaryPressed: '#0D34CC',
  primaryTint: '#F0F4FF',
  primarySurface: '#EFF6FF',
  sub: '#E8EDFF',
  background: '#FFFFFF',
  surface: '#F8F9FA',
  pageGround: '#F1F3F5',
  white: '#FFFFFF',
  text: '#1A1A1A',
  textSecondary: '#666666',
  textMuted: '#6B7280',
  textTertiary: '#6B7280',
  textLabel: '#4B5563',
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  borderStrong: '#D1D5DB',
  disabled: '#E5E7EB',
  danger: '#DC2626',
};

const fontFamily = {
  regular: 'Pretendard-Regular',
  medium: 'Pretendard-Medium',
  semibold: 'Pretendard-SemiBold',
  bold: 'Pretendard-Bold',
};

const fontSize = {
  xxs: 10,
  xs: 12,
  s: 14,
  m: 16,
  ml: 18,
  l: 20,
  xl: 24,
  xxl: 32,
};

const spacing = {
  xs: 4,
  s: 8,
  m: 16,
  l: 24,
  xl: 32,
  xxl: 40,
};

const bandStyles = StyleSheet.create({
  band: {
    height: WEATHER_BAND_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
    paddingHorizontal: spacing.m,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  // 일정 보기: 선 대신 연한 회색 면으로 구분하는 날씨 칸.
  card: {
    height: undefined,
    marginHorizontal: normalize(16),
    marginBottom: normalize(8),
    paddingVertical: normalize(12),
    paddingHorizontal: normalize(14),
    gap: normalize(14),
    borderRadius: normalize(14),
    borderBottomWidth: 0,
    backgroundColor: '#F8F9FA',
  },
  // 일정 편집 한 줄 띠. 아이콘은 크게 그리고 여백을 음수로 줘서 줄 높이를 넘지 않게 한다.
  bandIcon: {
    marginVertical: normalize(-8),
    marginLeft: normalize(-8),
    marginRight: normalize(-6),
  },
  bandDescription: {
    flexShrink: 1,
    fontFamily: fontFamily.bold,
    fontSize: fontSize.m - 1,
    color: colors.text,
  },
  bandTemps: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginLeft: spacing.s,
  },
  bandTempLabel: {
    marginRight: spacing.xs,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.xs + 1,
    color: colors.textLabel,
  },
  bandTempGap: {
    marginLeft: spacing.s + spacing.xs,
  },
  bandTemp: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.m - 1,
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  bandSpacer: { flex: 1 },
  bandSource: {
    fontFamily: fontFamily.regular,
    fontSize: fontSize.xs + 1,
    color: colors.textLabel,
  },
  tempCard: { fontSize: normalize(26), lineHeight: normalize(30) },
  descCard: { fontSize: normalize(15) },
  detailCard: { fontSize: normalize(13), color: '#6B7280', marginTop: normalize(2) },
  tempBlock: {
    alignItems: 'flex-start',
  },
  // 큰 숫자가 어느 기온인지 알린다. 열람 화면이 쓰는 말과 같다.
  tempLabel: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.xxs,
    color: colors.textMuted,
    marginBottom: normalize(-2),
  },
  temp: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.xl,
    color: colors.text,
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.s,
  },
  description: {
    flexShrink: 1,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.s,
    color: colors.text,
  },
  source: {
    flexShrink: 1,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  detail: {
    fontFamily: fontFamily.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
});

const styles = StyleSheet.create({
  container: {
    marginHorizontal: normalize(16),
    marginTop: normalize(8),
    marginBottom: normalize(6),
    paddingHorizontal: normalize(12),
    paddingVertical: normalize(8),
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: normalize(12),
    position: 'relative',
    overflow: 'hidden',
  },
  containerOverlay: {
    backgroundColor: 'rgba(255, 255, 255, 0.82)',
    borderColor: 'rgba(229, 231, 235, 0.95)',
  },
  vignette: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    flex: 1,
  },
  iconContainer: {
    width: normalize(52),
    height: normalize(42),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: normalize(10),
    overflow: 'visible',
  },
  leftText: {
    justifyContent: 'center',
    flexShrink: 1,
    flex: 1,
  },
  dayLabel: {
    fontSize: normalize(12),
    color: '#666666',
    marginBottom: 0,
  },
  descriptionText: {
    fontSize: normalize(18),
    fontWeight: '700',
    color: '#1A1A1A',
  },
  dataSourceText: {
    fontSize: normalize(12),
    color: '#666666',
    marginTop: 1,
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(12),
  },
  tempBlock: {
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  tempLabel: {
    fontSize: normalize(12),
    color: '#666666',
    marginBottom: normalize(4),
  },
  tempValue: {
    fontSize: normalize(16),
    fontWeight: '700',
  },
});
