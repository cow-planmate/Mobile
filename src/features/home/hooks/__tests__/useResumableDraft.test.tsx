import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { useResumableDraft, type ResumableDraft } from '../useResumableDraft';

const mockShowAlert = jest.fn();
jest.mock('../../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert }),
}));

const mockLoad = jest.fn<Promise<unknown>, []>();
const mockListener: { current: ((draft: unknown) => void) | null } = {
  current: null,
};
const mockClear = jest.fn(() => Promise.resolve());
jest.mock('../../../itinerary', () => ({
  ...jest.requireActual('../../../itinerary'),
  loadGuestDraft: () => mockLoad(),
  subscribeGuestDraft: (listener: (draft: unknown) => void) => {
    mockListener.current = listener;
    return () => {
      mockListener.current = null;
    };
  },
  clearGuestDraft: () => mockClear(),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

const draftWith = (placeCount: number) => ({
  version: 1,
  planName: '제주 여행',
  destination: '제주도',
  destinationId: 3,
  adults: 2,
  children: 1,
  days: [
    {
      date: '2026-12-01',
      places: Array.from({ length: placeCount }, (_, i) => ({
        id: `temp_${i}`,
        name: `장소${i}`,
      })),
    },
    { date: '2026-12-03', places: [] },
  ],
  updatedAt: 1,
});

const navigate = jest.fn();
let result: ResumableDraft | null = null;
const Probe = () => {
  result = useResumableDraft({ navigate } as any);
  return null;
};

const mount = async () => {
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(<Probe />);
  });
  return tree;
};

describe('useResumableDraft', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('장소가 담긴 임시 일정만 이어 할 수 있다', async () => {
    mockLoad.mockResolvedValue(draftWith(2));
    const tree = await mount();
    expect(result).toMatchObject({ destination: '제주도', placeCount: 2 });
    act(() => tree.unmount());

    for (const empty of [draftWith(0), null]) {
      mockLoad.mockResolvedValue(empty);
      const next = await mount();
      expect(result).toBeNull();
      act(() => next.unmount());
    }
  });

  it('편집 화면이 저장하거나 지우면 바로 따라 바뀐다', async () => {
    mockLoad.mockResolvedValue(null);
    const tree = await mount();
    act(() => mockListener.current?.(draftWith(3)));
    expect(result?.placeCount).toBe(3);
    act(() => mockListener.current?.(null));
    expect(result).toBeNull();
    act(() => tree.unmount());
  });

  it('버리기는 한 번 확인한 뒤에 지운다', async () => {
    mockLoad.mockResolvedValue(draftWith(1));
    const tree = await mount();
    act(() => result!.onDiscard());
    expect(mockClear).not.toHaveBeenCalled();

    const alert = mockShowAlert.mock.calls[0][0];
    expect(alert.title).toBe('작성하던 일정을 버릴까요?');
    expect(alert.message).toBe('담아 둔 1곳도 함께 사라져요.');
    await act(async () => alert.buttons[1].onPress());
    expect(mockClear).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });

  it('이어서 만들기를 누르면 임시 일정으로 편집 화면을 연다', async () => {
    mockLoad.mockResolvedValue(draftWith(1));
    const tree = await mount();
    act(() => result!.onResume());
    expect(navigate).toHaveBeenCalledWith(
      'ItineraryEditor',
      expect.objectContaining({
        isDraft: true,
        destination: '제주도',
        travelId: 3,
        adults: 2,
        children: 1,
      }),
    );
    const params = navigate.mock.calls[0][1];
    expect(new Date(params.startDate).getDate()).toBe(1);
    expect(new Date(params.endDate).getDate()).toBe(3);
    act(() => tree.unmount());
  });
});
