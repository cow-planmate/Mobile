import { BlockInlineContent, ContentBlock } from '../types';
import { asBlocks, inlineToText, textToBlocks } from './blocks';

const isPlainProp = ([key, value]: [string, unknown]) =>
  !['textColor', 'backgroundColor', 'textAlignment'].includes(key) ||
  value === undefined ||
  value === 'default' ||
  (key === 'textAlignment' && value === 'left');

const activeStyles = (styles: BlockInlineContent['styles']) =>
  Object.entries(styles ?? {})
    .filter(([, value]) => !!value && value !== 'default')
    .map(([key]) => key)
    .sort();

/** 글자만으로는 되살릴 수 없는 것(사진, 목록, 굵은 글씨, 링크 등)을 차례대로 적는다. */
const formattingOf = (blocks: ContentBlock[], depth = 0): string[] =>
  blocks.flatMap(block => {
    const found: string[] = [];
    const type = block?.type ?? 'paragraph';
    const text = inlineToText(block?.content);

    if (type !== 'paragraph') {
      found.push(`${type}:${block.props?.level ?? ''}:${text}`);
    }
    if (depth > 0) found.push(`nested:${text}`);
    if (!Object.entries(block?.props ?? {}).every(isPlainProp)) {
      found.push(`color:${text}`);
    }
    if (Array.isArray(block?.content)) {
      block.content.forEach(item => {
        if (item?.type === 'link') found.push(`link:${item.href ?? ''}`);
        const styles = activeStyles(item?.styles);
        if (styles.length > 0) found.push(`${styles.join()}:${item.text}`);
      });
    }
    return Array.isArray(block?.children)
      ? [...found, ...formattingOf(block.children, depth + 1)]
      : found;
  });

/**
 * 앱에서 고쳐 저장하면 사라지는 사진이나 서식이 있는 글인지.
 *
 * 앱은 글자만 불러와 본문을 새로 만든다. 그렇게 만든 본문과 서식이 다르면
 * 앱에서 고칠 수 없는 글로 본다. 앱에서 쓴 글은 다시 만들어도 같다.
 */
export const hasWebOnlyContent = (post: {
  content: unknown;
  contentText?: string;
}): boolean => {
  const blocks = asBlocks(post.content);
  if (!blocks) return false;
  const rebuilt = textToBlocks((post.contentText ?? '').trim());
  return (
    JSON.stringify(formattingOf(blocks)) !==
    JSON.stringify(formattingOf(rebuilt))
  );
};
