import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import Plus from 'lucide-react-native/dist/esm/icons/plus';
import Search from 'lucide-react-native/dist/esm/icons/search';
import { useTextScale } from '../../../../utils/textScale';
import { PLACE_TABS, type PlaceTab } from '../PlaceRecommendationList';
import {
  styles,
  COLORS,
  TAB_FILL,
} from '../../screens/ItineraryEditorScreen.styles';

/** 둥근 칩은 갈래를 고르는 것, 테두리 단추는 직접 넣거나 찾는 동작이다. */
const ACTION_TABS: readonly PlaceTab[] = ['직접 추가', '검색'];

/** 시트 손잡이의 갈래 줄. 접힌 채로도 눌러 그 목록을 열 수 있어야 한다. */
const SheetCategoryRow = React.memo(function SheetCategoryRow({
  selected,
  onSelect,
}: {
  selected: PlaceTab;
  onSelect: (tab: PlaceTab) => void;
}) {
  // 글자를 키우면 한 줄에 다 들어가도록 그림과 여백을 줄인다.
  const isLargeText = useTextScale() > 1;
  const categories = PLACE_TABS.filter(tab => !ACTION_TABS.includes(tab));
  const actions = PLACE_TABS.filter(tab => ACTION_TABS.includes(tab));

  return (
    <View style={styles.sheetCats}>
      {categories.map(tab => {
        const isOn = tab === selected;
        return (
          <TouchableOpacity
            key={tab}
            style={[
              styles.sheetCat,
              isLargeText && styles.sheetCatLargeText,
              isOn && { backgroundColor: TAB_FILL[tab] ?? COLORS.primary },
            ]}
            onPress={() => onSelect(tab)}
            activeOpacity={0.8}
            accessibilityRole="tab"
            accessibilityState={{ selected: isOn }}
          >
            <Text style={[styles.sheetCatText, isOn && styles.sheetCatTextOn]}>
              {tab}
            </Text>
          </TouchableOpacity>
        );
      })}
      <View style={styles.sheetCatsSpacer} />
      {actions.map(tab => {
        const isOn = tab === selected;
        const color = isOn ? COLORS.white : COLORS.text;
        const Icon = tab === '검색' ? Search : Plus;
        return (
          <TouchableOpacity
            key={tab}
            style={[
              styles.sheetAct,
              isLargeText && styles.sheetActLargeText,
              isOn && { backgroundColor: TAB_FILL[tab] ?? COLORS.primary },
              isOn && styles.sheetActOn,
            ]}
            onPress={() => onSelect(tab)}
            activeOpacity={0.8}
            accessibilityRole="tab"
            accessibilityState={{ selected: isOn }}
          >
            {!isLargeText && (
              <Icon size={15} color={color} strokeWidth={2.2} />
            )}
            <Text style={[styles.sheetActText, isOn && styles.sheetCatTextOn]}>
              {tab}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
});

export default SheetCategoryRow;
