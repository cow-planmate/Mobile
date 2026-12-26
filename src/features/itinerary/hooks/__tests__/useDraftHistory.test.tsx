import React, { useState } from 'react';
import renderer, { act } from 'react-test-renderer';
import type { Day } from '../../contexts/ItineraryContext';
import { useDraftHistory } from '../useDraftHistory';

const version = (name: string) => [{ places: [{ name }] }] as unknown as Day[];

let days: Day[];
let setDays: (days: Day[]) => void;
let history: ReturnType<typeof useDraftHistory>;
const Probe = ({ enabled }: { enabled: boolean }) => {
  [days, setDays] = useState<Day[]>([]);
  history = useDraftHistory(enabled, days, setDays);
  return null;
};

it('임시 일정을 되돌리고 다시 실행하며, 불러오기 전으로는 돌아가지 않는다', () => {
  const [a, b, c, d] = ['a', 'b', 'c', 'd'].map(version);
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(<Probe enabled={false} />);
  });
  act(() => {
    setDays(a);
    tree.update(<Probe enabled />);
  });
  act(() => history.undo());
  expect(days).toBe(a);

  act(() => setDays(b));
  act(() => setDays(c));
  act(() => history.undo());
  expect(days).toBe(b);
  act(() => history.undo());
  expect(days).toBe(a);
  act(() => history.redo());
  expect(days).toBe(b);

  // 되돌린 뒤 새로 고치면 앞서 되돌린 것은 다시 실행하지 않는다.
  act(() => setDays(d));
  act(() => history.redo());
  expect(days).toBe(d);
  act(() => history.undo());
  expect(days).toBe(b);
  act(() => tree.unmount());
});
