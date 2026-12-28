import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import WifiOff from 'lucide-react-native/dist/esm/icons/wifi-off';
import { normalize } from '../../../../utils/normalize';
import { FIXED_SLOT_TEXT_SCALE } from '../../../../utils/textScale';
import { WEATHER_BAND_HEIGHT } from './editorConstants';

/** 연결이 끊긴 동안 날씨 띠 자리에 뜬다. 높이가 같아 시간표가 밀리지 않는다. */
export default function OfflineBand() {
  return (
    <View style={styles.slot}>
      <View style={styles.band} accessibilityLiveRegion="polite">
        <WifiOff size={normalize(18)} color="#FFFFFF" strokeWidth={2} />
        <Text
          style={styles.text}
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
        >
          연결이 끊겼어요. 바꾼 내용은 연결되면 저장돼요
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
  text: {
    flex: 1,
    fontFamily: 'Pretendard-SemiBold',
    fontSize: normalize(13),
    color: '#FFFFFF',
  },
});
