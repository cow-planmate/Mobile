import React, { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FAIL_WHEN_OFFLINE } from '../../api/queryOptions';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Keyboard,
  useWindowDimensions,
} from 'react-native';
import { Bone, EmptyState, Skeleton } from '../ui';
import axios from 'axios';
import Check from 'lucide-react-native/dist/esm/icons/check';
import CircleX from 'lucide-react-native/dist/esm/icons/circle-x';
import Search from 'lucide-react-native/dist/esm/icons/search';

import PopupModal from './PopupModal';
import { styles, COLORS } from './SearchLocationModal.styles';
import { useKeyboardVisible } from '../../hooks/useKeyboardVisible';
import { getRegionBase, isRegionMatch } from '../../utils/regionMatcher';
import { resolveApiUrl } from '../../utils/apiUrl';
import { normalize } from '../../utils/normalize';
import { keepWords } from '../../utils/keepWords';
import { useTextScale } from '../../utils/textScale';

/** 백엔드 여행지 트리의 한 칸. 시·도 아래에 시·군이 붙는다. */
export interface DestinationNode {
  id: number;
  name: string;
  children: DestinationNode[];
}

type Props = {
  visible: boolean;
  onClose: () => void;
  /** sido는 고른 곳이 속한 시·도 이름이다. 시·도를 직접 골랐으면 그 이름과 같다. */
  onSelect: (location: string, id?: number, sido?: string) => void;
  currentValue?: string;
  onDone?: () => void;
  /** 'next'는 다음 창이 이어질 때 "다음", 'last'는 여기서 끝날 때 "완료". */
  doneAction?: 'next' | 'last';
};

/** 자리 표시로 깔 시·도 칸 수(4열 × 4줄) */
const SKELETON_CELLS = 16;

const fetchDestinationTree = async (
  signal?: AbortSignal,
): Promise<DestinationNode[]> => {
  const response = await axios.get(resolveApiUrl('/api/destination/tree'), {
    signal,
  });
  const sidos = response.data?.sidos;
  if (!Array.isArray(sidos)) throw new Error('여행지 목록 형식이 달라요');
  return sidos.map((sido: any) => ({
    id: sido.destinationId,
    name: sido.destinationName,
    children: (Array.isArray(sido.children) ? sido.children : []).map(
      (child: any) => ({
        id: child.destinationId,
        name: child.destinationName,
        children: [],
      }),
    ),
  }));
};

const useDestinationTree = (enabled: boolean) =>
  useQuery({
    ...FAIL_WHEN_OFFLINE,
    queryKey: ['destinations', 'tree'],
    queryFn: ({ signal }) => fetchDestinationTree(signal),
    enabled,
    staleTime: 1000 * 60 * 60,
    gcTime: 1000 * 60 * 60,
  });

const Tile = ({
  label,
  selected,
  wide = false,
  onPress,
}: {
  label: string;
  selected: boolean;
  wide?: boolean;
  onPress: () => void;
}) => (
  <TouchableOpacity
    style={[
      wide ? styles.gridCellWide : styles.gridCell,
      useTextScale() > 1 &&
        (wide ? styles.gridCellWideLargeText : styles.gridCellLargeText),
    ]}
    onPress={onPress}
    activeOpacity={0.7}
    accessibilityRole="button"
    accessibilityState={{ selected }}
  >
    <View style={[styles.cell, selected && styles.cellSelected]}>
      {selected && (
        <Check size={normalize(14)} color={COLORS.white} strokeWidth={3} />
      )}
      <Text
        style={[styles.cellText, selected && styles.cellTextSelected]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  </TouchableOpacity>
);

export default function SearchLocationModal({
  visible,
  onClose,
  onSelect,
  currentValue,
  onDone,
  doneAction = 'next',
}: Props) {
  const [selectedSido, setSelectedSido] = useState<DestinationNode | null>(
    null,
  );
  const [selected, setSelected] = useState<DestinationNode | null>(null);
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const isLargeText = useTextScale() > 1;
  // 작은 화면에서는 자판이 뜨면 검색 결과가 한 줄도 다 안 보인다. 글을 쓰는 동안만
  // 아래 버튼을 접고, 결과를 고르면 자판을 내려 버튼이 다시 나오게 한다.
  const { height: winHeight } = useWindowDimensions();
  const isTyping = useKeyboardVisible();
  const isFooterFolded = isTyping && winHeight < normalize(700);

  const { data, isLoading, isError, refetch } = useDestinationTree(visible);
  const sidos = useMemo(() => data ?? [], [data]);

  const keyword = query.trim();

  // 검색은 시·도와 시·군 모두에서 이름을 본다. 이름이 겹치는 곳은 소속 시·도를 함께 보인다.
  const results = useMemo(() => {
    if (!keyword) return [];
    const find = (matches: (name: string) => boolean) => {
      const hits: { node: DestinationNode; parent?: DestinationNode }[] = [];
      sidos.forEach(sido => {
        if (matches(sido.name)) hits.push({ node: sido });
      });
      sidos.forEach(sido => {
        sido.children.forEach(child => {
          if (matches(child.name)) hits.push({ node: child, parent: sido });
        });
      });
      return hits;
    };
    const exact = find(name => name.includes(keyword));
    if (exact.length > 0) return exact;
    // 목록에는 '수원'처럼 짧은 이름만 있다. '수원시', '부산광역시'로 적어도 찾는다.
    const base = getRegionBase(keyword);
    return find(name => name.replace(/\s+/g, '').includes(base));
  }, [keyword, sidos]);

  useEffect(() => {
    if (visible) {
      setSelectedSido(null);
      setSelected(null);
      setQuery('');
    }
  }, [visible]);

  // 이미 고른 여행지가 있으면 그 시·도와 지역을 미리 선택해 둔다.
  useEffect(() => {
    if (!visible || !currentValue || sidos.length === 0) return;
    // 이름이 똑같은 곳을 먼저 찾는다. '경기 광주'는 비슷한 이름으로 찾으면 '경기'가 먼저 걸린다.
    const matchers = [
      (name: string) => name === currentValue,
      (name: string) => isRegionMatch(name, currentValue),
    ];
    for (const matches of matchers) {
      for (const sido of sidos) {
        const node = [sido, ...sido.children].find(({ name }) => matches(name));
        if (node) {
          setSelectedSido(sido);
          setSelected(node);
          return;
        }
      }
    }
  }, [visible, currentValue, sidos]);

  // 탭이 곧 선택이다. 팝업은 열린 채로 두어 뒤쪽 명소 사진이 바뀌는 것을 바로 보여준다.
  const choose = (node: DestinationNode, sido: DestinationNode) => {
    setSelectedSido(sido);
    setSelected(node);
    onSelect(node.name, node.id, sido.name);
    if (isFooterFolded) Keyboard.dismiss();
  };

  // 아무것도 고르지 않고 닫으면 다음 단계로 넘기지 않는다.
  const handleDone = () => {
    if (selected) onDone?.();
  };

  const renderBody = () => {
    if (isLoading) {
      return (
        <Skeleton label="여행지를 불러오는 중" delayMs={0}>
          <View style={styles.boneSearch}>
            <Bone width="100%" height={44} radius={12} />
          </View>
          <View style={[styles.divider, { marginTop: normalize(16) }]} />
          <Bone width={40} height={14} style={styles.boneLabel} />
          <View style={styles.grid}>
            {Array.from({ length: SKELETON_CELLS }, (_, index) => (
              <View
                key={index}
                style={[
                  styles.gridCell,
                  isLargeText && styles.gridCellLargeText,
                ]}
              >
                <Bone width="100%" height={44} radius={12} />
              </View>
            ))}
          </View>
        </Skeleton>
      );
    }
    if (isError && !data) {
      return (
        <EmptyState
          plain
          title="여행지를 불러오지 못했어요"
          description="인터넷 연결을 확인하고 다시 시도해 주세요."
          actionLabel="다시 시도"
          onAction={() => refetch()}
          style={styles.centerBox}
        />
      );
    }
    return (
      <>
        <View
          style={[
            styles.searchBox,
            (focused || query) && styles.searchBoxActive,
          ]}
        >
          <Search
            size={normalize(16)}
            color={COLORS.placeholder}
            strokeWidth={2}
          />
          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="여행지를 검색해 보세요"
            placeholderTextColor={COLORS.placeholder}
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel="여행지 검색"
          />
          {query.length > 0 && (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => setQuery('')}
              accessibilityRole="button"
              accessibilityLabel="검색어 지우기"
            >
              <CircleX
                size={normalize(18)}
                color={COLORS.placeholder}
                strokeWidth={2}
              />
            </TouchableOpacity>
          )}
        </View>
        <View style={[styles.divider, { marginTop: normalize(16) }]} />

        {keyword ? (
          results.length === 0 ? (
            <EmptyState
              plain
              title={keepWords(`‘${keyword}’에 맞는 여행지가 없어요`)}
              description={keepWords(
                '다른 이름으로 검색하거나 시·도에서 직접 골라 보세요.',
              )}
              style={styles.centerBox}
            />
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.scrollContent}
            >
              <Text style={styles.sectionLabel}>
                검색 결과{' '}
                <Text
                  style={styles.sectionLabelCount}
                >{`${results.length}곳`}</Text>
              </Text>
              {results.map(({ node, parent }, index) => {
                const isSelected = selected?.id === node.id;
                return (
                  <TouchableOpacity
                    key={node.id}
                    style={[
                      styles.resultRow,
                      index === results.length - 1 && styles.resultRowLast,
                    ]}
                    onPress={() => choose(node, parent ?? node)}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                  >
                    <Text>
                      <Text
                        style={[
                          styles.resultName,
                          isSelected && styles.resultNameSelected,
                        ]}
                      >
                        {node.name}
                      </Text>
                      {parent && (
                        <Text style={styles.resultParent}>{parent.name}</Text>
                      )}
                    </Text>
                    {isSelected && (
                      <Check
                        size={normalize(18)}
                        color={COLORS.text}
                        strokeWidth={3}
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollContent}
          >
            <Text style={styles.sectionLabel}>시·도</Text>
            <View style={styles.grid}>
              {sidos.map(sido => (
                <Tile
                  key={sido.id}
                  label={sido.name}
                  selected={selectedSido?.id === sido.id}
                  onPress={() => choose(sido, sido)}
                />
              ))}
            </View>
            {selectedSido && (
              <>
                <View style={styles.sectionGap} />
                <View style={styles.divider} />
                <View style={styles.sectionGap} />
                <Text style={styles.sectionLabel}>세부 지역</Text>
                <View style={styles.grid}>
                  <Tile
                    label={`${selectedSido.name} 전체`}
                    selected={selected?.id === selectedSido.id}
                    wide
                    onPress={() => choose(selectedSido, selectedSido)}
                  />
                  {selectedSido.children.map(child => (
                    <Tile
                      key={child.id}
                      label={child.name}
                      selected={selected?.id === child.id}
                      onPress={() => choose(child, selectedSido)}
                    />
                  ))}
                </View>
              </>
            )}
          </ScrollView>
        )}
      </>
    );
  };

  return (
    <PopupModal
      visible={visible}
      accessibilityLabel="여행지 선택"
      onClose={onClose}
      onDone={handleDone}
      doneAction={doneAction}
      doneDisabled={!selected}
      footerDivider
      // 버튼만 빼고 구분선과 아래 여백은 남긴다.
      footer={isFooterFolded ? <View /> : undefined}
      avoidKeyboard
      size="fixed"
    >
      {renderBody()}
    </PopupModal>
  );
}
