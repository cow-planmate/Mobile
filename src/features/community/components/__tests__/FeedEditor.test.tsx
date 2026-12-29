import React from 'react';
import renderer, { act } from 'react-test-renderer';
import FeedEditor from '../FeedEditor';
import FeedEditorToolbar from '../FeedEditorToolbar';

let mockEditorState: any = {};
let mockKeyboardVisible = true;
const mockEditor = {
  blur: () => mockBlur(),
  setLink: (...args: unknown[]) => mockSetLink(...args),
  setImage: (...args: unknown[]) => mockSetImage(...args),
};
const onToolbarChange = jest.fn();
const mockBlur = jest.fn();
const mockSetLink = jest.fn();
const mockSetImage = jest.fn();
const mockLaunchImageLibrary = jest.fn();
const mockUploadImage = jest.fn();
const mockLinkSheet = jest.fn((_props: any) => null);

jest.mock('@10play/tentap-editor', () => ({
  TenTapStartKit: [],
  PlaceholderBridge: {
    configureExtension: jest.fn(() => ({ configureCSS: jest.fn() })),
  },
  RichText: () => null,
  useBridgeState: () => mockEditorState,
  useEditorBridge: () => mockEditor,
  useEditorContent: () => undefined,
}));

jest.mock('../../../../hooks/useKeyboardVisible', () => ({
  useKeyboardVisible: () => mockKeyboardVisible,
}));
jest.mock('../FeedLinkSheet', () => (props: any) => mockLinkSheet(props));
jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: (...args: unknown[]) => mockLaunchImageLibrary(...args),
}));
jest.mock('../../services/communityApi', () => ({
  uploadCommunityImage: (...args: unknown[]) => mockUploadImage(...args),
}));

const lastToolbar = () => onToolbarChange.mock.lastCall![0];
const lastLinkSheet = () =>
  mockLinkSheet.mock.calls[mockLinkSheet.mock.calls.length - 1][0];

describe('FeedEditor', () => {
  beforeEach(() => {
    onToolbarChange.mockClear();
    mockEditorState = { isFocused: true };
    mockKeyboardVisible = true;
    mockSetLink.mockClear();
    mockLinkSheet.mockClear();
    mockSetImage.mockClear();
    mockLaunchImageLibrary.mockReset();
    mockUploadImage.mockReset();
  });

  const renderEditor = (onImageUploaded = jest.fn()) => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <FeedEditor
          initialHtml=""
          editable
          placeholder="여행기를 적어 주세요"
          onChangeHtml={jest.fn()}
          onImageUploaded={onImageUploaded}
          heading={null}
          onToolbarChange={onToolbarChange}
        />,
      );
    });
    return { tree, onImageUploaded };
  };
  const photoButtons = (tree: renderer.ReactTestRenderer) =>
    tree.root.findAllByProps({ accessibilityLabel: '사진 삽입' });

  it('본문을 쓰는 동안에만 서식 줄을 넘기고 제목 옆 사진 단추는 감춘다', () => {
    const { tree } = renderEditor();
    expect(lastToolbar()).not.toBeNull();
    expect(photoButtons(tree)).toHaveLength(0);
    act(() => tree.unmount());
    expect(lastToolbar()).toBeNull();
  });

  it('제목 등 다른 칸을 쓰거나 키보드가 없으면 서식 줄을 띄우지 않는다', () => {
    mockEditorState = { isFocused: false };
    let { tree } = renderEditor();
    expect(lastToolbar()).toBeNull();
    expect(photoButtons(tree).length).toBeGreaterThan(0);
    act(() => tree.unmount());

    mockEditorState = { isFocused: true };
    mockKeyboardVisible = false;
    ({ tree } = renderEditor());
    expect(lastToolbar()).toBeNull();
    act(() => tree.unmount());
  });

  describe('서식 줄', () => {
    const renderToolbar = (state: object, editor: object = {}) => {
      let tree!: renderer.ReactTestRenderer;
      act(() => {
        tree = renderer.create(
          <FeedEditorToolbar
            editor={editor as any}
            editorState={state as any}
            uploadingImages={false}
            onPickImages={jest.fn()}
            onOpenLink={jest.fn()}
          />,
        );
      });
      return (label: string) =>
        tree.root.findAllByProps({ accessibilityLabel: label })[0].props;
    };

    it('글자를 고르지 않았고 링크 위도 아니면 링크를 누를 수 없다', () => {
      const disabled = (state: object) =>
        renderToolbar(state)('링크').accessibilityState.disabled;
      expect(disabled({ canSetLink: false, isLinkActive: false })).toBe(true);
      expect(disabled({ canSetLink: true, isLinkActive: false })).toBe(false);
      expect(disabled({ canSetLink: false, isLinkActive: true })).toBe(false);
    });

    it('켜진 서식을 알리고 누르면 그 서식을 바꾼다', () => {
      const toggleHeading = jest.fn();
      const get = renderToolbar(
        { canToggleHeading: true, headingLevel: 2 },
        { toggleHeading },
      );
      expect(get('작은 제목').accessibilityState.selected).toBe(true);
      expect(get('큰 제목').accessibilityState.selected).toBe(false);
      act(() => get('큰 제목').onPress());
      expect(toggleHeading).toHaveBeenCalledWith(1);
    });
  });

  describe('링크', () => {
    beforeEach(() => mockBlur.mockClear());

    it('창을 열면서 본문의 키보드를 닫는다', () => {
      mockEditorState = { isFocused: true, canSetLink: true };
      const { tree } = renderEditor();
      act(() => lastToolbar().onOpenLink());
      expect(mockBlur).toHaveBeenCalledTimes(1);
      expect(lastLinkSheet().visible).toBe(true);
      act(() => tree.unmount());
    });

    it('눌러서 연 창에서 주소를 적용하면 선택한 글자에 링크를 건다', () => {
      mockEditorState = { isFocused: true, canSetLink: true };
      const { tree } = renderEditor();
      expect(lastLinkSheet().visible).toBe(false);

      act(() => lastToolbar().onOpenLink());
      expect(lastLinkSheet().visible).toBe(true);
      expect(lastLinkSheet().initialUrl).toBe('');
      expect(lastLinkSheet().onRemove).toBeUndefined();

      act(() => lastLinkSheet().onApply('https://planmate.site'));
      expect(mockSetLink).toHaveBeenCalledWith('https://planmate.site');
      expect(lastLinkSheet().visible).toBe(false);
      act(() => tree.unmount());
    });

    it('이미 링크가 걸린 글자는 현재 주소를 보여 주고 지울 수 있다', () => {
      mockEditorState = {
        isFocused: true,
        isLinkActive: true,
        activeLink: 'https://old.com',
      };
      const { tree } = renderEditor();

      act(() => lastToolbar().onOpenLink());
      expect(lastLinkSheet().initialUrl).toBe('https://old.com');

      act(() => lastLinkSheet().onRemove());
      expect(mockSetLink).toHaveBeenCalledWith('');
      expect(lastLinkSheet().visible).toBe(false);
      act(() => tree.unmount());
    });
  });
  describe('본문 사진', () => {
    const photo = (name: string, overrides: object = {}) => ({
      uri: `file:///${name}`,
      type: 'image/jpeg',
      fileName: name,
      fileSize: 1000,
      ...overrides,
    });
    beforeEach(() => {
      mockKeyboardVisible = false;
    });
    const photoButton = (tree: renderer.ReactTestRenderer) =>
      tree.root.findByProps({ accessibilityLabel: '사진 삽입' });
    const press = async (tree: renderer.ReactTestRenderer) => {
      await act(async () => {
        await photoButton(tree).props.onPress();
      });
    };

    it('고른 사진을 올리고 고른 순서대로 본문에 넣는다', async () => {
      mockLaunchImageLibrary.mockResolvedValue({
        assets: [photo('a.jpg'), photo('b.jpg')],
      });
      mockUploadImage.mockImplementation(
        async (file: { name: string }) => `https://cdn/${file.name}`,
      );
      const { tree, onImageUploaded } = renderEditor();

      await press(tree);

      expect(mockSetImage.mock.calls).toEqual([
        ['https://cdn/a.jpg'],
        ['https://cdn/b.jpg'],
      ]);
      expect(onImageUploaded.mock.calls).toEqual([
        ['https://cdn/a.jpg'],
        ['https://cdn/b.jpg'],
      ]);
      act(() => tree.unmount());
    });

    it('선택을 취소하면 아무것도 올리지 않는다', async () => {
      mockLaunchImageLibrary.mockResolvedValue({ didCancel: true });
      const { tree } = renderEditor();

      await press(tree);

      expect(mockUploadImage).not.toHaveBeenCalled();
      expect(mockSetImage).not.toHaveBeenCalled();
      act(() => tree.unmount());
    });

    it('맞지 않는 사진이면 올리지 않고 이유를 보여 준다', async () => {
      mockLaunchImageLibrary.mockResolvedValue({
        assets: [photo('a.bmp', { type: 'image/bmp' })],
      });
      const { tree } = renderEditor();

      await press(tree);

      expect(mockUploadImage).not.toHaveBeenCalled();
      expect(JSON.stringify(tree.toJSON())).toContain('JPG, PNG, GIF, WebP');
      act(() => tree.unmount());
    });

    it('올리는 동안은 불러오는 중으로 바뀌고 다시 누를 수 없다', async () => {
      let finish!: (url: string) => void;
      mockLaunchImageLibrary.mockResolvedValue({ assets: [photo('a.jpg')] });
      mockUploadImage.mockReturnValue(
        new Promise<string>(resolve => {
          finish = resolve;
        }),
      );
      const { tree } = renderEditor();

      let first!: Promise<void>;
      await act(async () => {
        first = photoButton(tree).props.onPress();
      });
      expect(JSON.stringify(tree.toJSON())).toContain('불러오는 중');
      expect(photoButton(tree).props.disabled).toBe(true);

      await act(async () => {
        await photoButton(tree).props.onPress();
      });
      expect(mockLaunchImageLibrary).toHaveBeenCalledTimes(1);

      await act(async () => {
        finish('https://cdn/a.jpg');
        await first;
      });
      expect(JSON.stringify(tree.toJSON())).not.toContain('불러오는 중');
      expect(mockSetImage).toHaveBeenCalledWith('https://cdn/a.jpg');
      act(() => tree.unmount());
    });

    it('올리는 사이 화면을 떠나도 올라간 사진은 장부에 알린다', async () => {
      let finish!: (url: string) => void;
      mockLaunchImageLibrary.mockResolvedValue({ assets: [photo('a.jpg')] });
      mockUploadImage.mockReturnValue(
        new Promise<string>(resolve => {
          finish = resolve;
        }),
      );
      const { tree, onImageUploaded } = renderEditor();

      let pending!: Promise<void>;
      await act(async () => {
        pending = photoButton(tree).props.onPress();
      });
      act(() => tree.unmount());
      await act(async () => {
        finish('https://cdn/late.jpg');
        await pending;
      });

      expect(onImageUploaded).toHaveBeenCalledWith('https://cdn/late.jpg');
      expect(mockSetImage).not.toHaveBeenCalled();
    });
  });
});
