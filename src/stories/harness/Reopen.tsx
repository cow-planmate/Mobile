import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

/** 창을 닫아도 다시 열 수 있게 버튼을 함께 둔 틀. */
export default function Reopen({
  children,
}: {
  children: (visible: boolean, close: () => void) => React.ReactNode;
}) {
  const [visible, setVisible] = useState(true);
  return (
    <View style={styles.center}>
      <Pressable
        onPress={() => setVisible(true)}
        accessibilityRole="button"
        style={styles.reopen}
      >
        <Text>창 다시 열기</Text>
      </Pressable>
      {children(visible, () => setVisible(false))}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  reopen: { padding: 16 },
});
