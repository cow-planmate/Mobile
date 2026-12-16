import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Check from 'lucide-react-native/dist/esm/icons/check';
import Circle from 'lucide-react-native/dist/esm/icons/circle';
import { AUTH_A, FONTS } from '../authTokens';
import { sf, sp } from '../../../utils/normalize';

/** 비밀번호 조건 한 줄. 채우면 파란 체크, 아니면 회색 동그라미. */
const AuthRule = React.memo(
  ({ met, label }: { met: boolean; label: string }) => {
    const color = met ? AUTH_A.primary : AUTH_A.textMuted;
    return (
      <View style={styles.row}>
        {met ? (
          <Check size={sf(14)} color={color} strokeWidth={2.6} />
        ) : (
          <Circle size={sf(14)} color={color} strokeWidth={2} />
        )}
        <Text
          style={[
            styles.text,
            { color, fontFamily: met ? FONTS.semibold : FONTS.medium },
          ]}
        >
          {label}
        </Text>
      </View>
    );
  },
);

export default AuthRule;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: sf(6) },
  text: { fontSize: sp(13) },
});
