import { hasWebOnlyContent } from '../webOnlyContent';
import { textToBlocks } from '../blocks';

const paragraph = (content: unknown, props = {}) => ({
  id: 'a',
  type: 'paragraph',
  props: {
    textColor: 'default',
    backgroundColor: 'default',
    textAlignment: 'left',
    ...props,
  },
  content,
  children: [],
});
const text = (value: string, styles = {}) => ({
  type: 'text',
  text: value,
  styles,
});

describe('hasWebOnlyContent', () => {
  it('앱에서 쓴 글은 다시 고칠 수 있다', () => {
    const contentText = '# 제목\n본문 **굵게**\n\n- 하나\n> 인용';
    expect(
      hasWebOnlyContent({ content: textToBlocks(contentText), contentText }),
    ).toBe(false);
  });

  it('웹에서 글자만 쓴 글도 고칠 수 있다', () => {
    expect(
      hasWebOnlyContent({
        content: [paragraph([text('첫 줄')]), paragraph([])],
        contentText: '첫 줄',
      }),
    ).toBe(false);
  });

  it('본문이 블록이 아니면 글자만 있는 글로 본다', () => {
    expect(hasWebOnlyContent({ content: null, contentText: '글' })).toBe(false);
  });

  it.each([
    ['사진', [{ type: 'image', props: { url: 'a.jpg' }, children: [] }]],
    ['굵은 글씨', [paragraph([text('글', { bold: true })])]],
    ['글자 색', [paragraph([text('글', { textColor: 'red' })])]],
    ['가운데 정렬', [paragraph([text('글')], { textAlignment: 'center' })]],
    [
      '링크',
      [paragraph([{ type: 'link', href: 'https://a.b', content: [text('글')] }])],
    ],
    ['목록', [{ type: 'bulletListItem', content: [text('글')], children: [] }]],
    [
      '들여 쓴 줄',
      [{ ...paragraph([text('글')]), children: [paragraph([text('안')])] }],
    ],
  ])('%s이(가) 있으면 앱에서 고칠 수 없다', (_name, content) => {
    expect(hasWebOnlyContent({ content, contentText: '글' })).toBe(true);
  });
});
