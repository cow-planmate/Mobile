/** 이 시간 안에 잇달아 보낸 변경은 한 번의 동작으로 본다. 사람이 두 번 누르기에는 짧은 시간이다. */
const SAME_ACTION_MS = 100;

/**
 * 서버는 받은 메시지마다 되돌리기 기록을 하나씩 남긴다. 장소를 놓으며 앞뒤 장소가 밀리면
 * 메시지가 여러 개 나가므로, 동작마다 몇 개를 보냈는지 세어 두었다가 그만큼 함께 되돌린다.
 */
export function createUndoGroups() {
  let undo: number[] = [];
  let redo: number[] = [];
  let lastSentAt = -Infinity;

  const move = (from: number[], to: number[]) => {
    lastSentAt = -Infinity;
    const count = from.pop();
    // 세어 둔 것이 없으면 하나만 보낸다. 서버에도 기록이 없으면 아무 일도 일어나지 않는다.
    if (count === undefined) return 1;
    to.push(count);
    return count;
  };

  return {
    /** 변경을 하나 보냈다. */
    sent(now = Date.now()) {
      if (now - lastSentAt < SAME_ACTION_MS) undo[undo.length - 1] += 1;
      else undo.push(1);
      lastSentAt = now;
      redo = [];
    },
    /** 서버가 대신 바꾸고 기록을 하나 남겼다(AI 제안 반영). */
    serverEdited() {
      undo.push(1);
      redo = [];
      lastSentAt = -Infinity;
    },
    takeUndo: () => move(undo, redo),
    takeRedo: () => move(redo, undo),
    /** 서버의 기록은 접속마다 따로라 끊기면 함께 비운다. */
    reset() {
      undo = [];
      redo = [];
      lastSentAt = -Infinity;
    },
  };
}
