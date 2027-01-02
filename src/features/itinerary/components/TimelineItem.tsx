import React, { useState } from 'react';
import Ellipsis from 'lucide-react-native/dist/esm/icons/ellipsis';
import Info from 'lucide-react-native/dist/esm/icons/info';
import MapIcon from 'lucide-react-native/dist/esm/icons/map';
import PenLine from 'lucide-react-native/dist/esm/icons/pen-line';
import Trash2 from 'lucide-react-native/dist/esm/icons/trash-2';
import { View, Text } from 'react-native';
import Touch from '../../../components/ui/Touch';

import { styles, CATEGORY_COLORS } from './TimelineItem.styles';
import BlockActionSheet, { type BlockAction } from './BlockActionSheet';
import { timeToMinutes } from '../../../utils/timeUtils';
import { useCoachmarkTarget } from '../coachmark/CoachmarkContext';
import { buildNaverMapUrl } from '../../../utils/naverMapLink';
import { openExternalUrl } from '../../../utils/externalLink';
import { FIXED_SLOT_TEXT_SCALE } from '../../../utils/textScale';
import { normalize } from '../../../utils/normalize';

const IS_COMPACT_VIEW_THRESHOLD_MINUTES = 30;

export type Place = {
  id: string;
  placeRefId?: string;
  name: string;
  type: '관광지' | '숙소' | '식당' | '직접 추가' | '검색' | '기타';
  categoryId?: number;
  startTime: string;
  endTime: string;
  address: string;
  rating?: number;
  imageUrl: string;
  latitude: number;
  longitude: number;
  memo?: string;
  place_url?: string;
  contentTypeId?: string;
  copyrightDivCd?: string;

  category?: string;
};

type TimelineItemProps = {
  item: Place;
  onDelete?: () => void;
  /** 장소 메모 및 시간 수정 모달을 여는 핸들러 */
  onEditPlace?: () => void;
  /** 어떤 곳인지 보는 길. 열쇠를 모르는 장소(직접 추가)에는 주지 않는다. */
  onShowDetail?: () => void;
  /** 지도 열기 핸들러 (지정하지 않으면 기본 네이버 지도 검색 URL 사용) */
  onOpenMap?: () => void;
  onPress?: () => void;
  style?: object;
  isReadOnly?: boolean;
  /** 첫 진입 안내가 수정·삭제를 짚을 블록 하나에만 켠다. */
  isTourAnchor?: boolean;
  /** 안내 투어가 실제로 실행 중인지 여부. 안내 중에만 앵커 블록의 삭제가 제한된다. */
  isTourRunning?: boolean;
  /** 늘리거나 옮기는 동안 보일 시간. 있으면 파란 테두리와 파란 시간으로 알린다. */
  resizeTime?: { startTime: string; endTime: string } | null;
  /** 다른 블록에 밀려 바뀔 시간. 테두리 없이 파란 시간으로만 알린다. */
  pushedTime?: { startTime: string; endTime: string } | null;
  /** 다른 장소를 놓는 중. 회색으로 가라앉히고 메뉴를 감춘다. */
  isMuted?: boolean;
};

/** 카드와 완성 화면이 같은 기준으로 갈래를 정하도록 한곳에 둔다. */
export const resolveCategoryId = (
  item: Partial<Pick<Place, 'categoryId' | 'category' | 'type'>>,
): number => {
  if (
    typeof item.categoryId === 'number' &&
    [0, 1, 2, 3, 4].includes(item.categoryId)
  ) {
    return item.categoryId;
  }
  const catStr = String(item.category || '');
  const typeStr = String(item.type || '');

  if (typeStr === '관광지' || catStr === 'ATTRACTION') return 0;
  if (typeStr === '숙소' || catStr === 'ACCOMMODATION') return 1;
  if (typeStr === '식당' || catStr === 'RESTAURANT') return 2;
  if (typeStr === '직접 추가' || catStr === 'FREE') return 3;
  if (typeStr === '검색' || catStr === 'SEARCH') return 4;
  return 4;
};

export const CATEGORY_NAMES: { [key: number]: string } = {
  0: '관광지',
  1: '숙소',
  2: '식당',
  3: '직접 추가',
  4: '검색',
};

const TimelineItem = React.memo(function TimelineItem({
  item,
  onDelete,
  onEditPlace,
  onShowDetail,
  onOpenMap,
  style,
  isReadOnly = false,
  isTourAnchor = false,
  isTourRunning = false,
  resizeTime = null,
  pushedTime = null,
  isMuted = false,
}: TimelineItemProps) {
  const isDeleteDisabled = isTourAnchor && isTourRunning;
  const actionsTarget = useCoachmarkTarget(
    'blockActions',
    isTourAnchor && !isReadOnly,
  );
  const liveTime = resizeTime ?? pushedTime;
  const { startTime, endTime } = liveTime ?? item;
  const durationMinutes = timeToMinutes(endTime) - timeToMinutes(startTime);
  const isCompact = durationMinutes < IS_COMPACT_VIEW_THRESHOLD_MINUTES;

  const categoryId = resolveCategoryId(item);
  const categoryName = CATEGORY_NAMES[categoryId] || item.type || '기타';
  // 갈래 색은 이름표에만 쓴다. 이름표 글자가 있어서 색만으로 알리지 않는다.
  const badgeColors =
    CATEGORY_COLORS[categoryId as keyof typeof CATEGORY_COLORS];
  const badgeStyle = { backgroundColor: badgeColors.badgeBg };
  const badgeTextStyle = { color: badgeColors.badgeText };

  const [isMenuOpen, setMenuOpen] = useState(false);

  const handleOpenMap = () => {
    if (onOpenMap) {
      onOpenMap();
      return;
    }
    const mapUrl =
      item.place_url && /^https:\/\/map\.naver\.com\//i.test(item.place_url)
        ? item.place_url
        : buildNaverMapUrl({ name: item.name, address: item.address });
    if (mapUrl) {
      openExternalUrl(mapUrl);
    }
  };

  // 메뉴를 닫은 뒤에 동작을 부른다. 열려 있는 창 위에서 다른 창이 뜨지 않게 한다.
  const runAfterClose = (action?: () => void) => () => {
    setMenuOpen(false);
    action?.();
  };

  const timeRange = `${startTime.slice(0, 5)} ~ ${endTime.slice(0, 5)}`;
  // 직접 추가한 장소(갈래 3)는 관광 정보가 없어 열어도 보여 줄 것이 없다.
  const isCustomPlace = categoryId === 3;
  const canShowDetail = !!onShowDetail && !isCustomPlace;
  const actions: BlockAction[] = [
    // 볼 정보가 없는 장소도 줄을 남겨 창 크기와 나머지 줄의 자리를 같게 둔다.
    {
      key: 'detail',
      label: '장소 정보 보기',
      accessibilityLabel: '장소 정보 보기',
      icon: Info,
      opens: 'inside',
      description: canShowDetail
        ? '사진, 소개, 이용 시간'
        : isCustomPlace
        ? '직접 추가한 장소는 정보가 없어요'
        : '볼 수 있는 정보가 없어요',
      onPress: runAfterClose(onShowDetail),
      disabled: !canShowDetail,
    },
    {
      key: 'map',
      label: '지도에서 보기',
      accessibilityLabel: '지도에서 보기',
      icon: MapIcon,
      opens: 'outside',
      description: '네이버 지도로 열어요',
      onPress: runAfterClose(handleOpenMap),
    },
    {
      key: 'edit',
      label: '시간·메모 수정',
      accessibilityLabel: '시간·메모 수정',
      icon: PenLine,
      opens: 'inside',
      description: `${timeRange} · ${
        item.memo?.trim() ? '메모 있음' : '메모 없음'
      }`,
      onPress: runAfterClose(onEditPlace),
    },
    {
      key: 'delete',
      label: '일정에서 삭제',
      accessibilityLabel: '일정에서 삭제',
      icon: Trash2,
      description: '되돌리기로 다시 넣을 수 있어요',
      onPress: runAfterClose(onDelete),
      destructive: true,
      disabled: isDeleteDisabled,
    },
  ];

  return (
    <View style={[styles.cardContainer, style]}>
      <View
        style={[
          styles.card,
          isCompact && styles.cardCompact,
          isMuted && styles.cardMuted,
          resizeTime && styles.cardResizing,
          resizeTime && isCompact && styles.cardResizingCompact,
        ]}
      >
        {/* 카드를 누르면 바로 수정 창이 열린다. 길게 누르면 끌어 옮긴다. */}
        <Touch
          style={[
            styles.head,
            resizeTime && styles.headResizing,
            isCompact && styles.headCompact,
          ]}
          onPress={isReadOnly ? undefined : onEditPlace}
          disabled={isReadOnly}
          accessibilityRole={isReadOnly ? undefined : 'button'}
          accessibilityLabel={
            isReadOnly ? undefined : `${item.name} 수정, ${timeRange}`
          }
        >
          <View style={styles.infoContainer}>
            {isCompact ? (
              <View style={styles.compactRow}>
                <Text
                  style={[styles.nameTextCompact, isMuted && styles.textMuted]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
                >
                  {item.name}
                </Text>
                {/* 한 줄이라 둘 다 넣을 자리가 없다. 시간을 바꾸는 동안은 시간을 보여 준다. */}
                {liveTime ? (
                  <Text
                    style={[
                      styles.metaText,
                      styles.metaTextCompact,
                      styles.metaTextResizing,
                    ]}
                    numberOfLines={1}
                    maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
                  >
                    {timeRange}
                  </Text>
                ) : (
                  <View style={[styles.badge, styles.badgeCompact, badgeStyle]}>
                    <Text
                      style={[styles.badgeText, badgeTextStyle]}
                      maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
                    >
                      {categoryName}
                    </Text>
                  </View>
                )}
              </View>
            ) : (
              <>
                {/* 시안: 갈래는 색이 아니라 글자 이름표로 알린다. */}
                <View style={styles.metaRow}>
                  <View style={[styles.badge, badgeStyle]}>
                    <Text style={[styles.badgeText, badgeTextStyle]}>
                      {categoryName}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.metaText,
                      isMuted && styles.textMuted,
                      liveTime && styles.metaTextResizing,
                    ]}
                    numberOfLines={1}
                  >
                    {timeRange}
                  </Text>
                </View>
                <Text
                  style={[styles.nameText, isMuted && styles.textMuted]}
                  numberOfLines={1}
                >
                  {item.name}
                </Text>
                {!!item.memo?.trim() && (
                  <Text style={styles.memoText} numberOfLines={2}>
                    {item.memo.trim()}
                  </Text>
                )}
              </>
            )}
          </View>
        </Touch>

        {!isReadOnly && !isMuted && (
          <View
            ref={actionsTarget}
            style={[
              styles.actionContainer,
              resizeTime && styles.actionResizing,
              isCompact && styles.actionCompact,
            ]}
            testID="timeline-item-actions"
          >
            <Touch
              style={styles.moreButton}
              onPress={() => setMenuOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={`${item.name} 메뉴 열기`}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Ellipsis size={normalize(20)} color={'#646B78'} />
            </Touch>
          </View>
        )}
      </View>

      {!isReadOnly && (
        <BlockActionSheet
          visible={isMenuOpen}
          title={item.name}
          subtitle={`${categoryName} · ${timeRange}`}
          imageUri={item.imageUrl}
          actions={actions}
          onClose={() => setMenuOpen(false)}
        />
      )}
    </View>
  );
});

export default TimelineItem;
