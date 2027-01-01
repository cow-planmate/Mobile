import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Touch from '../../../components/ui/Touch';
import {
  PlaceholderBridge,
  RichText,
  TenTapStartKit,
  useBridgeState,
  useEditorBridge,
  useEditorContent,
} from '@10play/tentap-editor';
import { launchImageLibrary } from 'react-native-image-picker';
import ImagePlus from 'lucide-react-native/dist/esm/icons/image-plus';
import { useKeyboardVisible } from '../../../hooks/useKeyboardVisible';
import { normalize } from '../../../utils/normalize';
import { getBackendErrorMessage } from '../../../utils/errorHandler';
import { uploadCommunityImage } from '../services/communityApi';
import { MAX_BODY_IMAGES, uploadBodyImages } from '../utils/bodyImages';
import FeedLinkSheet from './FeedLinkSheet';
import type { FeedEditorToolbarProps } from './FeedEditorToolbar';

interface Props {
  initialHtml: string;
  editable: boolean;
  placeholder: string;
  onChangeHtml: (html: string) => void;
  /** 본문에 넣으려고 서버에 올린 사진 하나마다 불린다. 안 쓰이게 된 사진을 지울 때 쓴다. */
  onImageUploaded: (url: string) => void;
  /** 본문 칸 제목. 오른쪽에 사진 단추가 붙는다. */
  heading: React.ReactNode;
  /** 본문을 쓰는 동안 화면 아래에 띄울 서식 줄의 내용. 쓰지 않을 때는 null. */
  onToolbarChange: (toolbar: FeedEditorToolbarProps | null) => void;
}

// 첫 문단의 위쪽 여백이 칸 안쪽 여백에 더해지면, 누를 때 본문이 그만큼 밀려 올라간다.
const FIRST_LINE_CSS = `${PlaceholderBridge.extendCSS ?? ''}
  .ProseMirror > :first-child { margin-top: 0; }
`;

/**
 * 여행기 본문 편집기.
 *
 * 누른 서식이 기호가 아니라 결과로 바로 보여야 해서 tentap(WebView TipTap)을 쓴다.
 * 서버는 BlockNote 블록으로 저장하므로 바깥에서 richText.ts로 HTML을 옮긴다.
 * 서식 줄은 키보드 바로 위에 붙어야 해서 여기서 그리지 않고 화면에 넘긴다.
 */
export default function FeedEditor({
  initialHtml,
  editable,
  placeholder,
  onChangeHtml,
  onImageUploaded,
  heading,
  onToolbarChange,
}: Props) {
  /**
   * setPlaceholder는 WebView가 뜬 뒤에야 먹어서 그전까지 기본 문구가 보인다.
   * 확장 설정으로 넘기면 본문이 실리기 전에 박히므로 처음부터 우리 문구가 나온다.
   * 같은 이름이 뒤에 오면 앞 설정을 덮어쓴다(RichText/utils.js).
   */
  const bridgeExtensions = useMemo(
    () => [
      ...TenTapStartKit,
      PlaceholderBridge.configureExtension({ placeholder }).configureCSS(
        FIRST_LINE_CSS,
      ),
    ],
    [placeholder],
  );

  const editor = useEditorBridge({
    avoidIosKeyboard: true,
    // 본문이 늘어나는 만큼 WebView도 늘어나야 바깥 스크롤 하나로 읽힌다.
    dynamicHeight: true,
    editable,
    initialContent: initialHtml,
    bridgeExtensions,
  });
  const html = useEditorContent(editor, { type: 'html' });
  const editorState = useBridgeState(editor);
  const isKeyboardVisible = useKeyboardVisible();
  const isWriting = editable && isKeyboardVisible && editorState.isFocused;
  const [linkSheet, setLinkSheet] = useState({
    visible: false,
    url: '',
    active: false,
  });
  const closeLink = () => setLinkSheet(prev => ({ ...prev, visible: false }));


  useEffect(() => {
    if (typeof html === 'string') onChangeHtml(html);
  }, [html, onChangeHtml]);

  const [uploadingImages, setUploadingImages] = useState(false);
  const [imageError, setImageError] = useState('');
  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const pickImages = async () => {
    if (uploadingImages) return;
    setImageError('');
    try {
      const picked = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: MAX_BODY_IMAGES,
      });
      if (picked.didCancel) return;
      if (picked.errorCode) {
        throw new Error(picked.errorMessage || '이미지를 선택하지 못했어요.');
      }
      const assets = picked.assets ?? [];
      if (assets.length === 0 || !isMountedRef.current) return;

      setUploadingImages(true);
      const { urls, error } = await uploadBodyImages(
        assets,
        uploadCommunityImage,
      );
      // 올라간 사진은 화면을 떠났더라도 장부에 알려야 서버에서 지울 수 있다.
      urls.forEach(url => onImageUploaded(url));
      if (!isMountedRef.current) return;
      urls.forEach(url => editor.setImage(url));
      if (error) setImageError(error);
    } catch (e) {
      if (isMountedRef.current) setImageError(getBackendErrorMessage(e));
    } finally {
      if (isMountedRef.current) setUploadingImages(false);
    }
  };

  // 서식 줄이 늘 최신 함수를 부르게 하면서, 줄을 다시 넘기는 일은 상태가 바뀔 때만 한다.
  const pickImagesRef = useRef(pickImages);
  pickImagesRef.current = pickImages;
  const handlePickImages = useCallback(() => pickImagesRef.current(), []);

  useEffect(() => {
    onToolbarChange(
      isWriting
        ? {
            editor,
            editorState,
            uploadingImages,
            onPickImages: handlePickImages,
            onOpenLink: () => {
              // 본문의 키보드가 뒤늦게 닫히면 창의 키보드까지 내려가서 먼저 닫는다.
              editor.blur();
              setLinkSheet({
                visible: true,
                url: editorState.activeLink ?? '',
                active: editorState.isLinkActive,
              });
            },
          }
        : null,
    );
  }, [
    isWriting,
    editor,
    editorState,
    uploadingImages,
    handlePickImages,
    onToolbarChange,
  ]);
  useEffect(() => () => onToolbarChange(null), [onToolbarChange]);

  return (
    <View>
      <View style={styles.headingRow}>
        {heading}
        {!isWriting && (
          <Touch
            onPress={handlePickImages}
            disabled={!editable || uploadingImages}
            style={[
              styles.photoButton,
              (!editable || uploadingImages) && styles.photoButtonDisabled,
            ]}
            accessibilityRole="button"
            accessibilityLabel="사진 삽입"
            accessibilityState={{ disabled: !editable || uploadingImages }}
          >
            <ImagePlus size={normalize(16)} color="#4B5563" />
            <Text style={styles.photoButtonText}>
              {uploadingImages ? '불러오는 중' : '사진'}
            </Text>
          </Touch>
        )}
      </View>
      {!!imageError && (
        <Text style={styles.imageError} accessibilityRole="alert">
          {imageError}
        </Text>
      )}
      <View
        style={[styles.surface, isWriting && styles.surfaceFocused]}
        accessibilityLabel="여행기 본문 편집기"
      >
        <RichText editor={editor} />
      </View>
      <FeedLinkSheet
        visible={linkSheet.visible}
        initialUrl={linkSheet.url}
        onApply={url => {
          editor.setLink(url);
          closeLink();
        }}
        onRemove={
          linkSheet.active
            ? () => {
                editor.setLink('');
                closeLink();
              }
            : undefined
        }
        onClose={closeLink}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  headingRow: {
    minHeight: normalize(44),
    marginBottom: normalize(8),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  photoButton: {
    height: normalize(44),
    paddingHorizontal: normalize(12),
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
  },
  photoButtonDisabled: {
    opacity: 0.4,
  },
  photoButtonText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-SemiBold',
    color: '#1A1A1A',
  },
  imageError: {
    paddingHorizontal: normalize(4),
    paddingBottom: normalize(6),
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Medium',
    color: '#CF2020',
  },
  surface: {
    // 글자가 테두리에 붙지 않게 다른 입력칸과 같은 좌우 여백을 두고 위아래도 띄운다.
    paddingHorizontal: normalize(12),
    paddingVertical: normalize(14),
    minHeight: normalize(220),
    borderRadius: normalize(12),
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
  },
  surfaceFocused: { borderColor: '#1344FF' },
});
