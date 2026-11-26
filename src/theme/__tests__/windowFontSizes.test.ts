import fs from 'fs';
import path from 'path';

const root = path.resolve(__dirname, '../..');
const FILES = [
  'components/modals/ShareModal.tsx',
  'features/itinerary/components/ScheduleEditModal.tsx',
  'features/itinerary/components/PlaceEditModal.tsx',
  'features/itinerary/components/checklist/ChecklistSheet.styles.ts',
];

describe('일정 창 글자 크기', () => {
  it.each(FILES)('%s는 tokens.fontSize 단계만 쓴다', file => {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    const literal = source.match(/fontSize:\s*normalize\(\s*[0-9.]+\s*\)/g);
    expect(literal).toBeNull();
  });
});
