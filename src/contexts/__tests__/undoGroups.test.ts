import { createUndoGroups } from '../undoGroups';

describe('createUndoGroups', () => {
  it('잇달아 보낸 변경은 한 번에 되돌리고 다시 실행한다', () => {
    const groups = createUndoGroups();
    groups.sent(1000);
    groups.sent(1001);
    groups.sent(1002);
    groups.sent(5000);

    expect(groups.takeUndo()).toBe(1);
    expect(groups.takeUndo()).toBe(3);
    expect(groups.takeRedo()).toBe(3);
    expect(groups.takeUndo()).toBe(3);
  });

  it('AI 제안 반영은 앞뒤 변경과 섞지 않고 하나로 센다', () => {
    const groups = createUndoGroups();
    groups.sent(1000);
    groups.sent(1001);
    groups.serverEdited();
    groups.sent(1002);

    expect(groups.takeUndo()).toBe(1);
    expect(groups.takeUndo()).toBe(1);
    expect(groups.takeUndo()).toBe(2);
  });

  it('새로 바꾸면 다시 실행할 것이 없어진다', () => {
    const groups = createUndoGroups();
    groups.sent(1000);
    groups.sent(1001);
    groups.takeUndo();
    groups.sent(5000);

    expect(groups.takeRedo()).toBe(1);
  });

  it('세어 둔 것이 없거나 접속이 끊겼으면 하나만 보낸다', () => {
    const groups = createUndoGroups();
    expect(groups.takeUndo()).toBe(1);

    groups.sent(1000);
    groups.sent(1001);
    groups.reset();
    expect(groups.takeUndo()).toBe(1);
  });
});
