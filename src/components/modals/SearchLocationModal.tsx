import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
} from 'react-native';
import { Spinner } from '../common/LoadingSpinner';
import axios from 'axios';
import Search from 'lucide-react-native/dist/esm/icons/search';

import PopupModal from './PopupModal';
import { styles, COLORS } from './SearchLocationModal.styles';
import { DESTINATIONS_28, REGION_GROUPS } from '../../constants/regions';
import { isRegionMatch } from '../../utils/regionMatcher';
import { resolveApiUrl } from '../../utils/apiUrl';
import { normalize } from '../../utils/normalize';

interface DestinationDto {
  destinationId: number;
  destinationName: string;
}

interface TravelVO {
  travelId: number;
  travelName: string;
  region?: string;
  travelCategoryId?: number;
  travelCategoryName?: string;
  travelImg?: string;
}

type Props = {
  visible: boolean;
  onClose: () => void;
  onSelect: (location: string, id?: number) => void;
  currentValue?: string;
  onDone?: () => void;
};

const toTravelVO = (item: any): TravelVO => {
  const dId = item.destinationId ?? item.travelId ?? -1;
  const dName = item.destinationName ?? item.travelName ?? '';
  const fallbackObj = DESTINATIONS_28.find(d => isRegionMatch(d.name, dName));
  return {
    travelId: dId,
    travelName: dName,
    region: fallbackObj?.region || '기타',
    travelCategoryId: item.travelCategoryId ?? 0,
    travelCategoryName: item.travelCategoryName ?? '',
    travelImg: item.travelImg,
  };
};

const FALLBACK_DESTINATIONS: TravelVO[] = DESTINATIONS_28.map(d => ({
  travelId: d.id,
  travelName: d.name,
  region: d.region,
}));

/** 이름을 한국어 가나다 순으로 놓는다. 받은 배열은 건드리지 않는다. */
export const sortDestinations = (list: TravelVO[]): TravelVO[] =>
  [...list].sort((a, b) => a.travelName.localeCompare(b.travelName, 'ko'));

const fetchDestinations = async (signal?: AbortSignal): Promise<TravelVO[]> => {
  try {
    const response = await axios.get(resolveApiUrl('/api/destination'), { signal });

    const rawList: DestinationDto[] = response.data.destinations || [];

    const serverData = rawList.map(toTravelVO);

    return sortDestinations(serverData.length > 0 ? serverData : FALLBACK_DESTINATIONS);
  } catch (error) {
    if (axios.isCancel(error)) throw error;
    console.error('Failed to fetch destinations:', error);
    return sortDestinations(FALLBACK_DESTINATIONS);
  }
};

const useDestinations = (enabled: boolean) =>
  useQuery({
    queryKey: ['destinations'],
    queryFn: ({ signal }) => fetchDestinations(signal),
    enabled,
    staleTime: 1000 * 60 * 60,
    gcTime: 1000 * 60 * 60,
  });

export default function SearchLocationModal({
  visible,
  onClose,
  onSelect,
  currentValue,
  onDone,
}: Props) {
  const [selectedDestination, setSelectedDestination] = useState<TravelVO | null>(null);
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState(REGION_GROUPS[0]);

  const { data, isLoading } = useDestinations(visible);
  const destinations = data ?? [];

  // 고른 지역 안에서 이름에 검색어가 들어 있는 곳만 보여준다.
  const keyword = query.trim();
  const filtered = destinations.filter(
    d =>
      (region === REGION_GROUPS[0] || d.region === region) &&
      d.travelName.includes(keyword),
  );

  useEffect(() => {
    if (visible) {
      setSelectedDestination(null);
      setQuery('');
      setRegion(REGION_GROUPS[0]);
    }
  }, [visible]);

  useEffect(() => {
    if (!visible || !currentValue || !data) return;
    const initialMatch = data.find(d => isRegionMatch(d.travelName, currentValue));
    if (initialMatch) {
      setSelectedDestination(initialMatch);
    }
  }, [visible, currentValue, data]);

  // 탭이 곧 선택이다. 팝업은 열린 채로 두어 뒤쪽 명소 사진이 바뀌는 것을 바로 보여준다.
  const handleDestinationSelect = (item: TravelVO) => {
    setSelectedDestination(item);
    onSelect(item.travelName, item.travelId);
  };

  // 아무것도 고르지 않고 닫으면 다음 단계로 넘기지 않는다.
  const handleDone = () => {
    if (selectedDestination) onDone?.();
  };

  return (
    <PopupModal
      visible={visible}
      title="여행지 선택"
      onClose={onClose}
      onDone={handleDone}
      doneAction="next"
      doneDisabled={!selectedDestination}
      size="fixed"
    >
      {isLoading ? (
        <View style={styles.inlineLoaderContainer}>
          <Spinner color={COLORS.primary} />
          <Text style={styles.loaderText}>불러오는 중...</Text>
        </View>
      ) : (
        <>
          <View style={styles.searchBox}>
            <Search
              size={normalize(16)}
              color={COLORS.placeholder}
              strokeWidth={2}
            />
            <TextInput
              style={styles.searchInput}
              value={query}
              onChangeText={setQuery}
              placeholder="여행지를 검색해 보세요"
              placeholderTextColor={COLORS.placeholder}
              returnKeyType="search"
              autoCorrect={false}
              accessibilityLabel="여행지 검색"
            />
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={styles.chipScroll}
            contentContainerStyle={styles.chipRow}
          >
            {REGION_GROUPS.map(group => {
              const isActive = region === group;
              return (
                <TouchableOpacity
                  key={group}
                  style={[styles.chip, isActive && styles.chipActive]}
                  onPress={() => setRegion(group)}
                  activeOpacity={0.7}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isActive }}
                >
                  <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                    {group}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          {filtered.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.loaderText}>검색 결과가 없어요</Text>
            </View>
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.gridScroll}
            >
              <View style={styles.grid}>
                {filtered.map(item => {
                  const isSelected = selectedDestination?.travelId === item.travelId;
                  return (
                    <TouchableOpacity
                      key={item.travelId > 0 ? item.travelId : item.travelName}
                      style={styles.gridCell}
                      onPress={() => handleDestinationSelect(item)}
                      activeOpacity={0.7}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                    >
                      <View style={[styles.cell, isSelected && styles.cellSelected]}>
                        <Text
                          style={[
                            styles.cellText,
                            isSelected && styles.cellTextSelected,
                          ]}
                          numberOfLines={1}
                        >
                          {item.travelName}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          )}
        </>
      )}
    </PopupModal>
  );
}
