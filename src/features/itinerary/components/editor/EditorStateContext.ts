import React, { createContext } from 'react';
import { View } from 'react-native';
import type { PlaceDetailTarget } from '../PlaceDetailSheet';
import type { ConnectionNotice } from '../../hooks/useConnectionNotice';

export const EditorStateContext = createContext<{
  timelineScrollRef: any;
  selectedDay: any;
  handleDeletePlace: any;
  handleUpdatePlaceTimes: any;
  onOpenDetail: any;
  /** 블록의 ⓘ. 시간표는 화면 깊숙이 있어 맥락으로 내려보낸다. */
  onShowPlaceDetail?: (target: PlaceDetailTarget) => void;
  weatherMap: any;
  /** 연결이 이어지지 않은 채라 날씨 띠 자리에 안내를 띄운다. */
  connectionNotice: ConnectionNotice;
  handleAddPlace: any;
  planId: any;
  destination: any;
  travelId?: any;
  onUndo: any;
  onRedo?: () => void;
  pendingPlace: any;
  previewStartTime: any;
  previewEndTime: any;
  onCancelPlacement?: () => void;
  /** 시간까지 정해진 장소를 바로 담는다. */
  onPlaceAt?: (place: any, startTime: string, endTime: string) => void;
  isDragging: boolean;
  /** 아래에서 기다리던 장소 카드를 끄는 중인가. 이때는 안내 띠와 시간표를 그대로 둔다. */
  isCardDragging: boolean;
  gridRef: React.RefObject<View | null>;
  onTimelineScrollY: (offsetY: number) => void;
  requestAutoScroll: (pointY: number) => number;
  getTimelineScrollY: () => number;
  sheetInset: number;
  onItemDragStart?: () => void;
  onItemDragEnd?: () => void;
} | null>(null);
