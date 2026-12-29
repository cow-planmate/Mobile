import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import WifiOff from 'lucide-react-native/dist/esm/icons/wifi-off';
import { Spinner } from '../../../../components/common/LoadingSpinner';
import { normalize } from '../../../../utils/normalize';
import { FIXED_SLOT_TEXT_SCALE } from '../../../../utils/textScale';
import type { ConnectionNotice } from '../../hooks/useConnectionNotice';
import { WEATHER_BAND_HEIGHT } from './editorConstants';

/** 연결이 이어지지 않은 동안 날씨 띠 자리에 뜬다. 높이가 같아 시간표가 밀리지 않는다. */
export default function OfflineBand({
  notice,
}: {
  notice: NonNullable<ConnectionNotice>;
}) {
  const isConnecting = notice === 'connecting';
  return (
    <View style={styles.slot}>
      <View
        style={[styles.band, isConnecting && styles.bandConnecting]}
        accessibilityLiveRegion="polite"
      >
        {isConnecting ? (
          <Spinner color="#374151" trackColor="#B8BFC9" />
        ) : (
          <WifiOff size={normalize(18)} color="#FFFFFF" strokeWidth={2} />
        )}
        <Text
          style={[styles.text, isConnecting && styles.textConnecting]}
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
        >
          {isConnecting ? '연결하고 있어요.' : '연결이 끊겼어요.'} 바꾼 내용은
          연결되면 저장돼요
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: {
    height: WEATHER_BAND_HEIGHT,
    paddingTop: 6,
    backgroundColor: '#FFFFFF',
  },
  band: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    backgroundColor: '#374151',
  },
  bandConnecting: { backgroundColor: '#E5E7EB' },
  text: {
    flex: 1,
    fontFamily: 'Pretendard-SemiBold',
    fontSize: normalize(13),
    color: '#FFFFFF',
  },
  textConnecting: { color: '#374151' },
});
