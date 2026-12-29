import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import type { BridgeState, EditorBridge } from '@10play/tentap-editor';
import type { LucideIcon } from 'lucide-react-native';
import Bold from 'lucide-react-native/dist/esm/icons/bold';
import ImagePlus from 'lucide-react-native/dist/esm/icons/image-plus';
import Italic from 'lucide-react-native/dist/esm/icons/italic';
import Link from 'lucide-react-native/dist/esm/icons/link';
import List from 'lucide-react-native/dist/esm/icons/list';
import ListChecks from 'lucide-react-native/dist/esm/icons/list-checks';
import ListOrdered from 'lucide-react-native/dist/esm/icons/list-ordered';
import Redo2 from 'lucide-react-native/dist/esm/icons/redo-2';
import TextQuote from 'lucide-react-native/dist/esm/icons/text-quote';
import Underline from 'lucide-react-native/dist/esm/icons/underline';
import Undo2 from 'lucide-react-native/dist/esm/icons/undo-2';
import { normalize } from '../../../utils/normalize';

export interface FeedEditorToolbarProps {
  editor: EditorBridge;
  editorState: BridgeState;
  uploadingImages: boolean;
  onPickImages: () => void;
  onOpenLink: () => void;
}

interface Tool {
  label: string;
  /** 그림 대신 글자로 보여 주는 도구는 문자열을 준다. */
  face: LucideIcon | string;
  enabled: boolean;
  active?: boolean;
  onPress: () => void;
}

/**
 * 본문을 쓰는 동안 키보드 바로 위에 붙는 서식 줄.
 *
 * 본문 위에 두면 글자를 골랐을 때 휴대폰의 복사·붙여넣기 메뉴가 덮어 누를 수 없다.
 * 단추는 서버 블록으로 되돌릴 수 있는 것만 둔다. 여기 없는 서식을 열어 두면
 * 저장할 때 조용히 사라진다.
 */
export default function FeedEditorToolbar({
  editor,
  editorState: state,
  uploadingImages,
  onPickImages,
  onOpenLink,
}: FeedEditorToolbarProps) {
  const groups: Tool[][] = [
    [
      {
        label: '굵게',
        face: Bold,
        enabled: state.canToggleBold,
        active: state.isBoldActive,
        onPress: () => editor.toggleBold(),
      },
      {
        label: '기울임',
        face: Italic,
        enabled: state.canToggleItalic,
        active: state.isItalicActive,
        onPress: () => editor.toggleItalic(),
      },
      {
        label: '밑줄',
        face: Underline,
        enabled: state.canToggleUnderline,
        active: state.isUnderlineActive,
        onPress: () => editor.toggleUnderline(),
      },
      {
        label: '글머리 목록',
        face: List,
        enabled: state.canToggleBulletList,
        active: state.isBulletListActive,
        onPress: () => editor.toggleBulletList(),
      },
      {
        // 편집기에 글자를 새로 끼워 넣는 길이 없어 고른 글자나 이미 걸린 링크에서만 누를 수 있다.
        label: '링크',
        face: Link,
        enabled: state.canSetLink || state.isLinkActive,
        active: state.isLinkActive,
        onPress: onOpenLink,
      },
    ],
    [
      {
        label: '되돌리기',
        face: Undo2,
        enabled: state.canUndo,
        onPress: () => editor.undo(),
      },
      {
        label: '다시 실행',
        face: Redo2,
        enabled: state.canRedo,
        onPress: () => editor.redo(),
      },
    ],
    [
      {
        label: '큰 제목',
        face: 'H1',
        enabled: state.canToggleHeading,
        active: state.headingLevel === 1,
        onPress: () => editor.toggleHeading(1),
      },
      {
        label: '작은 제목',
        face: 'H2',
        enabled: state.canToggleHeading,
        active: state.headingLevel === 2,
        onPress: () => editor.toggleHeading(2),
      },
      {
        label: '번호 목록',
        face: ListOrdered,
        enabled: state.canToggleOrderedList,
        active: state.isOrderedListActive,
        onPress: () => editor.toggleOrderedList(),
      },
      {
        label: '할 일 목록',
        face: ListChecks,
        enabled: state.canToggleTaskList,
        active: state.isTaskListActive,
        onPress: () => editor.toggleTaskList(),
      },
      {
        label: '인용',
        face: TextQuote,
        enabled: state.canToggleBlockquote,
        active: state.isBlockquoteActive,
        onPress: () => editor.toggleBlockquote(),
      },
    ],
  ];

  return (
    <View style={styles.bar} accessibilityLabel="본문 서식">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
        contentContainerStyle={styles.row}
      >
        <TouchableOpacity
          style={styles.photo}
          onPress={onPickImages}
          disabled={uploadingImages}
          accessibilityRole="button"
          accessibilityLabel="사진 삽입"
          accessibilityState={{ disabled: uploadingImages }}
        >
          <ImagePlus size={normalize(18)} color="#4B5563" />
          <Text style={styles.photoText}>
            {uploadingImages ? '불러오는 중' : '사진'}
          </Text>
        </TouchableOpacity>
        {groups.map(tools => (
          <React.Fragment key={tools[0].label}>
            <View style={styles.divider} />
            {tools.map(tool => (
              <ToolButton key={tool.label} {...tool} />
            ))}
          </React.Fragment>
        ))}
      </ScrollView>
    </View>
  );
}

function ToolButton({
  label,
  face: Face,
  enabled,
  active = false,
  onPress,
}: Tool) {
  const color = active ? '#1344FF' : enabled ? '#1A1A1A' : '#B8BFC9';
  return (
    <TouchableOpacity
      style={[styles.tool, active && styles.toolActive]}
      onPress={onPress}
      disabled={!enabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !enabled, selected: active }}
    >
      {typeof Face === 'string' ? (
        <Text style={[styles.toolText, { color }]}>{Face}</Text>
      ) : (
        <Face size={normalize(18)} color={color} strokeWidth={2} />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: normalize(52),
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  row: {
    alignItems: 'center',
    paddingHorizontal: normalize(6),
  },
  photo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
    height: normalize(44),
    paddingHorizontal: normalize(10),
  },
  photoText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-SemiBold',
    color: '#1A1A1A',
  },
  divider: {
    width: 1,
    height: normalize(20),
    marginHorizontal: normalize(4),
    backgroundColor: '#E5E7EB',
  },
  tool: {
    width: normalize(44),
    height: normalize(44),
    borderRadius: normalize(10),
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolActive: { backgroundColor: '#EFF6FF' },
  toolText: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-SemiBold',
  },
});
