import React, { forwardRef, useRef, useState } from 'react';
import {
  ScrollView,
  ScrollViewProps,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { normalize } from '../../utils/normalize';

type Props = ScrollViewProps & {
  /** 바깥 틀의 스타일. 창 모서리와의 여백은 여기에 준다. */
  frameStyle?: StyleProp<ViewStyle>;
  /** 바로 아래에 늘 보이는 구분선이 따로 있으면 켠다. 선이 두 겹으로 그려지지 않는다. */
  hideBottomEdge?: boolean;
};

/**
 * 시트 안에서 쓰는 스크롤 영역.
 *
 * 시트는 모든 면에 여백을 두므로, 내용이 그 여백에 걸려 잘리는 쪽에만 구분선을
 * 긋는다. 위는 스크롤해 올렸을 때, 아래는 더 볼 내용이 남았을 때다.
 */
const EdgeScrollView = forwardRef<ScrollView, Props>(function EdgeScrollView(
  {
    frameStyle,
    hideBottomEdge = false,
    onScroll,
    onLayout,
    onContentSizeChange,
    ...props
  },
  ref,
) {
  const size = useRef({ offset: 0, view: 0, content: 0 });
  const [edges, setEdges] = useState({ top: false, bottom: false });

  const update = (next: Partial<typeof size.current>) => {
    size.current = { ...size.current, ...next };
    const { offset, view, content } = size.current;
    const top = offset > 1;
    const bottom = view > 0 && content - view - offset > 1;
    setEdges(prev =>
      prev.top === top && prev.bottom === bottom ? prev : { top, bottom },
    );
  };

  return (
    <View style={[styles.frame, frameStyle]}>
      <ScrollView
        ref={ref}
        scrollEventThrottle={16}
        {...props}
        onScroll={event => {
          update({ offset: event.nativeEvent.contentOffset.y });
          onScroll?.(event);
        }}
        onLayout={event => {
          update({ view: event.nativeEvent.layout.height });
          onLayout?.(event);
        }}
        onContentSizeChange={(width, height) => {
          update({ content: height });
          onContentSizeChange?.(width, height);
        }}
      />
      {edges.top && (
        <View
          testID="scroll-edge-top"
          pointerEvents="none"
          style={[styles.edge, styles.top]}
        />
      )}
      {edges.bottom && !hideBottomEdge && (
        <View
          testID="scroll-edge-bottom"
          pointerEvents="none"
          style={[styles.edge, styles.bottom]}
        />
      )}
    </View>
  );
});

export default EdgeScrollView;

const styles = StyleSheet.create({
  frame: { flexShrink: 1 },
  edge: {
    position: 'absolute',
    left: normalize(16),
    right: normalize(16),
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  top: { top: 0 },
  bottom: { bottom: 0 },
});
