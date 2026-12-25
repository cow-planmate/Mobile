/**
 * 일정 편집 화면에 처음 들어온 사람에게 버튼을 하나씩 짚어 주는 순서.
 *
 * 화면을 위에서 아래로 훑지 않고 일정을 실제로 짜는 순서를 따른다 - 정보를 보고,
 * 날짜를 고르고, 장소를 담고, 시간을 맞추고, 사람을 부르고, 맨 끝에 완성한다.
 * 위치 순서로 훑으면 버튼 이름만 나열될 뿐 무엇부터 해야 하는지가 남지 않는다.
 *
 * 이 화면에만 넣는다. 홈은 칸마다 '여행지를 선택해 주세요'처럼 안내가 이미 적혀
 * 있고 탭에는 글자 라벨이 붙어 있으며, 여행기의 가져오기는 상세 화면 맨 아래
 * 전체 폭 파란 버튼이라 짚어 줄 것이 없다.
 */

export type CoachmarkTargetId =
  | 'planInfo'
  | 'dayTabs'
  | 'dayPeriod'
  | 'placeSheet'
  | 'timelineBlock'
  | 'complete'
  | 'blockActions'
  | 'undo'
  | 'redo'
  | 'checklist'
  | 'participants'
  | 'invite'
  | 'map'
  | 'timeline'
  | 'tutorial';

/**
 * 구멍의 모서리를 어떻게 깎을지. 동그란 아이콘 버튼은 반지름을 반으로 줘야
 * 사각 테두리가 원 밖으로 삐져나오지 않는다.
 */
export type CoachmarkShape = 'circle' | 'rounded';

/**
 * 그 단계에서 직접 해보기를 권하는 일.
 *
 * - placeAdded: 시간표에 장소를 하나 담는다.
 * - timeChanged: 이미 담긴 장소의 시간을 바꾼다.
 *
 * 손짓만 보고 지나가면 남는 것이 없어 한 번 해보기를 권한다. 다만 길을 막지는
 * 않는다 - 막아 두면 하고 싶지 않은 사람이 안내에 갇힌다. 해내면 그 자리에서
 * 바로 넘어가고, 그냥 넘기면 시간 조절은 예시 블록으로 대신 보여 준다.
 */
export type CoachmarkPractice = 'placeAdded' | 'timeChanged';

/** 아직 해보지 않았을 때 말풍선에 적어 두는 권유. */
export const COACHMARK_PRACTICE_HINT: Record<CoachmarkPractice, string> = {
  placeAdded: '장소를 하나 담아 보세요. 담으면 바로 넘어가요.',
  timeChanged: '시간을 한 번 바꿔 보세요. 바꾸면 바로 넘어가요.',
};

/**
 * 짚어 준 자리 위에서 보여 줄 손짓.
 *
 * '끌어올리면'이라고 적어 두기만 하면 어디를 잡아 어느 쪽으로 끄는지가
 * 남지 않는다. 잡는 자리와 끌려가는 거리만 정해 두면 안내가 대신 해 보인다.
 */
export interface CoachmarkDemo {
  /**
   * 무엇까지 보여 줄지.
   *
   * - point: 손가락만 움직인다.
   * - carry: 카드를 들고 가서 놓이는 자리까지 보여 준다.
   * - grow: 끈 만큼 그 자리가 옅게 늘어나는 것까지 보여 준다.
   */
  kind: 'point' | 'carry' | 'grow';
  /** 손가락이 닿는 자리. 짚은 자리 안에서의 비율(0이 왼쪽·위, 1이 오른쪽·아래). */
  fromX: number;
  fromY: number;
  /**
   * 거기서 끌려가는 거리(px). 아래 두 값으로 계산할 수 없을 때만 쓰는 대비책이다.
   * 화면 치수에 매인 숫자라 가능하면 growMinutes·landAt으로 정한다.
   */
  dx: number;
  dy: number;
  /**
   * grow에서 몇 분 늘어나는지. 시간표 눈금 높이를 곱해 거리를 정하므로
   * 눈금이 바뀌어도 '30분쯤'이 30분쯤으로 남는다.
   */
  growMinutes?: number;
  /**
   * carry에서 놓일 자리. 함께 밝힌 시간표(lightAlso) 안에서 위에서부터의 비율이다.
   * 놓이는 블록은 진짜 한 시간짜리 블록과 같은 크기로 그려진다.
   */
  landAt?: number;
}

export interface CoachmarkStep {
  target: CoachmarkTargetId;
  title: string;
  /** 두 줄을 넘기지 않는다. 길어지면 읽지 않고 닫는다. */
  body: string;
  shape: CoachmarkShape;
  /** 구멍을 대상보다 얼마나 넉넉히 뚫을지(px). */
  padding?: number;
  /** 말로만으로는 손짓이 안 그려지는 두 단계에 붙인다. */
  demo?: CoachmarkDemo;
  /**
   * 말풍선을 짚은 것 옆이 아니라 화면 반대쪽 끝에 둔다.
   *
   * 손짓이 짚은 것 밖으로 멀리 나가는 단계에서, 말풍선이 그 길 위에 앉아
   * 카드가 뒤로 사라져 버리는 것을 막는다.
   */
  tipAway?: boolean;
  /**
   * 자리가 있으면 말풍선을 짚은 것 위에 둔다.
   *
   * 손짓이 아래로 뻗는 단계에서 말풍선이 바로 밑에 붙으면 늘어나는 자리를
   * 그대로 덮는다. 보여 주려던 것을 말풍선이 가리면 손짓이 없는 것과 같다.
   */
  tipAbove?: boolean;
  /**
   * 본문 아래에 따로 붙이는 한마디. 모르면 손해 보는 것만 적는다.
   *
   * 본문에 이어 붙이면 세 줄이 되어 읽히지 않는다. 자리를 나누고 옅은 바탕을
   * 깔아 '읽고 넘어가는 줄'로 보이게 한다.
   */
  note?: string;
  /**
   * 안내 중에 이 버튼을 실제로 눌러 볼 수 있는지. 기본은 눌러 볼 수 있다 -
   * 직접 한 번 해보고 다음 단계로 넘어가는 것이 안내의 목적이다.
   *
   * false로 막는 것은 눌러서 얻을 것이 없는 셋뿐이다. 일정 완성은 저장하고
   * 화면을 떠나 이어서 볼 안내가 없어지고, 되돌리기는 진짜로 직전 작업을
   * 무른다. 사용법 단추는 안내 중에는 눌리지 않는다 - 지금 보고 있는 것이 그 안내다.
   */
  interactive?: boolean;
  /**
   * 그 단계에서 해보기를 권하는 일. 해내면 잠깐 두었다가 알아서 넘어간다 -
   * 한 번 더 누르게 하면 방금 한 것이 무엇이었는지 흐려진다.
   */
  practice?: CoachmarkPractice;
  /**
   * 짚은 것 말고 함께 밝혀 둘 자리.
   *
   * 장소를 담는 것은 패널에서 시간표로 끌어다 놓는 동작인데, 놓을 자리가
   * 어두우면 어디에 놓으라는 것인지 감이 오지 않는다. 가는 곳도 같이 밝힌다.
   * 밝히기만 할 뿐 '여기를 눌렀는가'는 여전히 짚은 것 하나로만 따진다.
   */
  lightAlso?: CoachmarkTargetId;
}

export const EDITOR_COACHMARK_STEPS: readonly CoachmarkStep[] = [
  {
    target: 'planInfo',
    title: '일정 정보',
    body: '여행지·기간·인원 같은 기본 정보를 보고 바꿔요.',
    shape: 'circle',
    // 작은 (i) 아이콘 둘레의 누르는 자리가 아이콘보다 훨씬 넓다. 그대로 두르면
    // 원이 옆의 일정 이름을 걸친다 - 아이콘에 맞춰 안으로 줄인다.
    padding: -8,
  },
  {
    target: 'dayTabs',
    title: '며칠차 고르기',
    body: '탭을 옮기면 아래 시간표가 그 날짜로 바뀌어요.',
    shape: 'rounded',
  },
  {
    target: 'dayPeriod',
    title: '여행 기간 바꾸기',
    body: '여행 날짜를 늘리거나 줄여요. 일차가 함께 늘고 줄어듭니다.',
    shape: 'circle',
    // 테두리 없는 아이콘이라 누르는 자리가 곧 구멍이다. 도구 줄 맨 왼쪽에 있어
    // 여백을 더하면 원이 화면 왼쪽 끝에서 잘린다.
    padding: 0,
  },
  {
    target: 'placeSheet',
    title: '장소 담기',
    body: '갈래를 고르고 장소를 꾹 눌러 시간표에 놓아요. 손잡이를 끌면 목록이 넓어져요.',
    shape: 'rounded',
    padding: 0,
    // 장소 한 줄을 꾹 눌러 시간표에 놓는 데까지. 말풍선은 위로 치워 둔다 -
    // 패널과 시간표 사이에 앉아 있으면 들고 가는 카드가 그 뒤로 사라진다.
    // 놓이는 자리는 밝혀 둔 시간표 안에서 비율로 정한다(landAt). 새 장소는
    // 보통 마지막 블록 뒤 빈 시간에 놓이므로 아래쪽으로 잡아, 이미 담긴 블록과
    // 겹쳐 그려지지 않게 한다.
    demo: {
      kind: 'carry',
      fromX: 0.35,
      fromY: 0.45,
      dx: 0,
      dy: -330,
      landAt: 0.7,
    },
    tipAway: true,
    practice: 'placeAdded',
    lightAlso: 'timeline',
  },
  {
    target: 'timelineBlock',
    title: '시간 조절',
    body: '위아래 회색 손잡이를 끌면 머무는 시간이 늘고, 블록째 끌면 시간대가 옮겨져요.',
    shape: 'rounded',
    // 아래쪽 손잡이를 잡고 아래로. 하루는 9시에서 시작하고 첫 블록이 그
    // 근처에 놓이니, 위로 늘리면 늘어나는 자리가 날씨 띠 뒤로 숨는다.
    // 거리는 30분에 눈금 높이를 곱해 정한다(dy는 대비책).
    demo: {
      kind: 'grow',
      fromX: 0.5,
      fromY: 1,
      dx: 0,
      dy: 110,
      growMinutes: 30,
    },
    tipAbove: true,
    practice: 'timeChanged',
  },
  {
    target: 'blockActions',
    title: '고치기와 삭제',
    body: '오른쪽 점 세 개를 누르면 수정, 장소 정보, 지도, 삭제가 열려요.',
    shape: 'rounded',
  },
  {
    target: 'undo',
    title: '되돌리기',
    body: '방금 한 동작을 한 단계씩 취소해요. 잘못 옮겼을 때 바로 되돌립니다.',
    shape: 'circle',
    // 되돌리기·다시 실행은 한 알약 안에 있다. 여백을 두면 원이 알약 밖으로 나간다.
    padding: 0,
    interactive: false,
  },
  {
    target: 'redo',
    title: '다시 실행',
    body: '되돌린 동작을 다시 적용해요. 취소한 내용을 복구할 수 있어요.',
    shape: 'circle',
    padding: 0,
    interactive: false,
  },
  // 도구 아이콘 넷은 테두리가 없어 누르는 자리가 곧 구멍이다. 여백을 더하면
  // 원이 아이콘보다 훨씬 커 보인다.
  {
    target: 'checklist',
    title: '체크리스트',
    body: '챙길 짐과 할 일을 적어두는 곳이에요. 같이 가는 사람도 함께 봅니다.',
    shape: 'circle',
    padding: 0,
  },
  {
    target: 'participants',
    title: '참여자',
    body: '함께 편집하는 사람 목록이에요. 파란 숫자는 지금 참여 중인 인원입니다.',
    shape: 'circle',
    padding: 0,
  },
  {
    target: 'invite',
    title: '친구 초대',
    body: '링크로 친구를 불러요. 초대받은 사람은 같이 고칠 수 있습니다.',
    shape: 'circle',
    padding: 0,
  },
  {
    target: 'map',
    title: '동선 보기',
    body: '담은 장소를 지도 위에 순서대로 펼쳐요. 동선이 꼬였는지 여기서 확인해요.',
    shape: 'circle',
    padding: 0,
  },
  {
    target: 'complete',
    title: '일정 완성',
    body: '다 짰으면 눌러서 완성해요. 완성한 뒤에도 다시 열 수 있어요.',
    note: '누르지 않고 나가도 괜찮아요. 고친 내용은 그때그때 저장됩니다.',
    // 완료는 양 끝이 둥근 글자 버튼이라 버튼 모양대로 짚는다.
    shape: 'rounded',
    padding: 0,
    interactive: false,
  },
  // 웹 CreateTutorial의 마지막 단계를 그대로 옮긴다. 다시 보는 길을 글로만
  // 적어 두면 어느 단추인지 찾아야 한다 - 그 단추를 짚으면서 말한다.
  {
    target: 'tutorial',
    title: '이제 직접 만들어보세요',
    body: '아래 시트 오른쪽 위의 물음표 버튼에서 언제든 다시 볼 수 있어요.',
    shape: 'circle',
    // 화면 오른쪽 끝에 붙어 있어 여백을 더하면 원이 화면 밖으로 잘린다.
    padding: 0,
    interactive: false,
  },
];
