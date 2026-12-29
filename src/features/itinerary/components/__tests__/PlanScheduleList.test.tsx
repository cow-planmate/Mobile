import React from 'react';
import renderer, { act } from 'react-test-renderer';
import PlanScheduleList from '../PlanScheduleList';
import { Place } from '../TimelineItem';

const place = (over: Partial<Place> = {}): Place => ({
  id: over.id ?? '1',
  name: over.name ?? '석봉도자기미술관',
  type: over.type ?? '관광지',
  startTime: over.startTime ?? '09:00',
  endTime: over.endTime ?? '10:00',
  address: over.address ?? '강원특별자치도 속초시 엑스포로 156',
  imageUrl: over.imageUrl ?? '',
  latitude: 38.19,
  longitude: 128.58,
  ...over,
});

const collect = (node: any, out: string[]) => {
  if (typeof node === 'string') {
    out.push(node);
    return;
  }
  if (Array.isArray(node)) {
    node.forEach(child => collect(child, out));
    return;
  }
  if (node?.children) collect(node.children, out);
};

const textOf = (element: React.ReactElement) => {
  let tree: renderer.ReactTestRenderer | undefined;
  act(() => {
    tree = renderer.create(element);
  });
  const out: string[] = [];
  collect(tree!.toJSON(), out);
  // 낱말이 갈라지지 않게 끼운 보이지 않는 표시는 빼고 비교한다.
  return out.join('').replace(/\u2060/g, '').replace(/\s+/g, ' ').trim();
};

describe('PlanScheduleList', () => {
  it('시각과 장소를 차례로 보여준다', () => {
    const text = textOf(
      <PlanScheduleList
        places={[
          place({ id: '1', name: '울산바위', startTime: '09:00', endTime: '10:30' }),
          place({ id: '2', name: '속초등대', startTime: '11:00', endTime: '12:00' }),
        ]}
      />,
    );
    expect(text).toContain('09:00');
    expect(text).toContain('~ 10:30');
    expect(text).toContain('울산바위');
    expect(text).toContain('속초등대');
  });

  it('메모가 있으면 함께 보여준다', () => {
    expect(
      textOf(<PlanScheduleList places={[place({ memo: '  표 예매함  ' })]} />),
    ).toContain('표 예매함');
  });

  it('장소가 있으면 네이버 지도 단추를 함께 보여준다', () => {
    expect(textOf(<PlanScheduleList places={[place()]} />)).toContain('지도');
  });

  it('다음 일정이 바로 이어지면 끝 시간을 적지 않는다', () => {
    const text = textOf(
      <PlanScheduleList
        places={[
          place({ id: '1', startTime: '09:00', endTime: '10:00' }),
          place({ id: '2', startTime: '10:00', endTime: '11:00' }),
        ]}
      />,
    );
    expect(text).not.toContain('~ 10:00');
    expect(text).toContain('~ 11:00');
  });

  it('일정 사이가 비면 얼마나 비는지 알린다', () => {
    const text = textOf(
      <PlanScheduleList
        places={[
          place({ id: '1', startTime: '09:00', endTime: '10:00' }),
          place({ id: '2', startTime: '11:30', endTime: '12:30' }),
        ]}
      />,
    );
    expect(text).toContain('1시간 30분 비어 있어요');
    expect(text).toContain('~ 10:00');
  });

  it('목록 끝에 하루 끝을 표시한다', () => {
    expect(textOf(<PlanScheduleList places={[place()]} />)).toContain(
      '하루 끝',
    );
  });

  it('갈래 이름을 장소 위에 적는다', () => {
    const text = textOf(
      <PlanScheduleList places={[place({ type: '숙소', categoryId: 1 })]} />,
    );
    expect(text).toContain('숙소');
  });

  it('일정이 없는 날은 안내만 남긴다', () => {
    const text = textOf(<PlanScheduleList places={[]} />);
    expect(text).toContain('이 날에는 아직 일정이 없어요');
    expect(text).not.toMatch(/\d+곳/);
    expect(text).not.toContain('장소 넣기');
    expect(
      textOf(<PlanScheduleList places={[]} onAddPlace={jest.fn()} />),
    ).toContain('장소 넣기');
  });
});
