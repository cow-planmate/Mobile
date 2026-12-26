import { EDITOR_COACHMARK_STEPS } from '../coachmarkSteps';

describe('일정 편집 코치마크 스텝', () => {
  it('한 버튼을 두 번 짚지 않는다', () => {
    const targets = EDITOR_COACHMARK_STEPS.map(step => step.target);
    expect(new Set(targets).size).toBe(targets.length);
  });

  it('말풍선 문구가 두 줄을 넘기지 않는다', () => {
    // 길어지면 읽지 않고 닫는다. 폭 300에 13pt면 한 줄에 스물다섯 자쯤 들어간다.
    EDITOR_COACHMARK_STEPS.forEach(step => {
      expect(step.title.length).toBeGreaterThan(0);
      expect(step.title.length).toBeLessThanOrEqual(12);
      expect(step.body.length).toBeGreaterThan(0);
      expect(step.body.length).toBeLessThanOrEqual(50);
    });
  });

  it('손으로 익혀야 하는 다섯 가지만 일정을 짜는 순서로 짚는다', () => {
    expect(EDITOR_COACHMARK_STEPS.map(step => step.target)).toEqual([
      'placeSheet',
      'timelineBlock',
      'blockActions',
      'undo',
      'tutorial',
    ]);
    expect(EDITOR_COACHMARK_STEPS[EDITOR_COACHMARK_STEPS.length - 1].body).toBe(
      '아래 시트 오른쪽 위의 물음표 버튼에서 언제든 다시 볼 수 있어요.',
    );
  });

  it('손짓은 끌어야 하는 두 곳에만 붙인다', () => {
    const demoed = EDITOR_COACHMARK_STEPS.filter(step => step.demo).map(
      step => step.target,
    );

    // 나머지는 한 번 누르면 되는 단추라 보여 줄 손짓이 없다.
    expect(demoed).toEqual(['placeSheet', 'timelineBlock']);
  });

  it('눌러서 얻을 것이 없는 둘만 막는다', () => {
    const blocked = EDITOR_COACHMARK_STEPS.filter(
      step => step.interactive === false,
    ).map(step => step.target);

    // 되돌리기는 진짜로 직전 작업을 무른다.
    // 사용법 단추는 지금 보고 있는 것을 다시 여는 것뿐이다.
    // 수정·삭제는 삭제 버튼이 비활성화되어 시간·장소 정보를 눌러볼 수 있다.
    expect(blocked).toEqual(['undo', 'tutorial']);
  });

  it('해보기를 권하는 단계는 담기와 시간 조절 둘뿐이다', () => {
    const asked = EDITOR_COACHMARK_STEPS.filter(step => step.practice);

    // 손으로 익히는 동작은 이 둘이다 - 나머지는 눌러 보면 끝나는 단추라
    // 권할 것이 없다.
    expect(asked.map(step => step.target)).toEqual([
      'placeSheet',
      'timelineBlock',
    ]);
    expect(asked.map(step => step.practice)).toEqual([
      'placeAdded',
      'timeChanged',
    ]);
    // 권해 놓고 눌러 보지도 못하게 해두면 권유가 아니다.
    asked.forEach(step => expect(step.interactive).not.toBe(false));
  });

  it('장소를 놓을 시간표도 함께 밝힌다', () => {
    const lit = EDITOR_COACHMARK_STEPS.filter(step => step.lightAlso);

    // 끌어다 놓는 단계뿐이다. 놓을 곳이 어두우면 어디에 놓으라는 것인지
    // 알 수 없다.
    expect(lit.map(step => step.target)).toEqual(['placeSheet']);
    expect(lit[0].lightAlso).toBe('timeline');
  });

  it('시간 늘리는 예시는 아래로 보여 준다', () => {
    const step = EDITOR_COACHMARK_STEPS.find(
      one => one.target === 'timelineBlock',
    );

    // 하루가 9시에서 시작해 첫 블록이 맨 위에 놓인다. 위로 늘리면 늘어나는
    // 자리가 날씨 띠 뒤로 숨는다.
    expect(step?.demo?.kind).toBe('grow');
    expect(step?.demo?.dy).toBeGreaterThan(0);
    expect(step?.demo?.fromY).toBe(1);
  });

  it('손짓 거리는 눈금과 밝힌 시간표에서 정하고, 픽셀은 대비책일 뿐이다', () => {
    const grow = EDITOR_COACHMARK_STEPS.find(one => one.demo?.kind === 'grow');
    const carry = EDITOR_COACHMARK_STEPS.find(
      one => one.demo?.kind === 'carry',
    );

    // 눈금 높이를 곱해 정하므로 '30분쯤'이 화면 치수가 바뀌어도 30분쯤으로 남는다.
    expect(grow?.demo?.growMinutes).toBe(30);
    // 놓이는 자리는 밝힌 시간표 안의 비율이고, 시간표를 밝히는 단계에만 쓴다.
    expect(carry?.demo?.landAt).toBeGreaterThan(0);
    expect(carry?.demo?.landAt).toBeLessThan(1);
    expect(carry?.lightAlso).toBe('timeline');
  });

  it('테두리 없는 아이콘은 누르는 자리 그대로 동그랗게 짚는다', () => {
    const undo = EDITOR_COACHMARK_STEPS.find(step => step.target === 'undo');

    // 아이콘보다 넓은 누르는 자리에 여백을 더하면 원이 아이콘보다 훨씬 커진다.
    expect(undo?.padding).toBe(0);
    expect(undo?.shape).toBe('circle');
  });
});
