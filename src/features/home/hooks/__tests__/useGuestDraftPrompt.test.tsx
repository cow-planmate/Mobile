import React from 'react';
import renderer, { act } from 'react-test-renderer';
import {
  resetGuestDraftPromptSession,
  useGuestDraftPrompt,
} from '../useGuestDraftPrompt';

const mockShowAlert = jest.fn();
jest.mock('../../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert }),
}));

const mockLoad = jest.fn<Promise<unknown>, []>();
const mockClear = jest.fn(() => Promise.resolve());
jest.mock('../../../itinerary', () => ({
  ...jest.requireActual('../../../itinerary'),
  loadGuestDraft: () => mockLoad(),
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
const Probe = () => {
  useGuestDraftPrompt({ navigate } as any);
  return null;
};

const mount = async () => {
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(<Probe />);
  });
  return tree;
};

describe('useGuestDraftPrompt', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetGuestDraftPromptSession();
  });

  it('장소가 담긴 임시 일정이 있으면 이어 할지 묻는다', async () => {
    mockLoad.mockResolvedValue(draftWith(2));
    const tree = await mount();

    expect(mockShowAlert).toHaveBeenCalledTimes(1);
    const alert = mockShowAlert.mock.calls[0][0];
    expect(alert.title).toBe('작성하던 일정이 있어요');
    expect(alert.message).toBe('제주도에서 갈 2곳을 담아 뒀어요.');
    expect(alert.buttons.map((b: { text: string }) => b.text)).toEqual([
      '버리기',
      '이어서 만들기',
    ]);
    act(() => tree.unmount());
  });

  it('앱을 켠 뒤 두 번째로 열려도 다시 묻지 않는다', async () => {
    mockLoad.mockResolvedValue(draftWith(1));
    const first = await mount();
    act(() => first.unmount());
    const second = await mount();
    expect(mockShowAlert).toHaveBeenCalledTimes(1);
    act(() => second.unmount());
  });

  it('장소가 없는 임시 일정이나 임시 일정이 없으면 묻지 않는다', async () => {
    mockLoad.mockResolvedValue(draftWith(0));
    const tree = await mount();
    expect(mockShowAlert).not.toHaveBeenCalled();
    act(() => tree.unmount());

    resetGuestDraftPromptSession();
    mockLoad.mockResolvedValue(null);
    const second = await mount();
    expect(mockShowAlert).not.toHaveBeenCalled();
    act(() => second.unmount());
  });

  it('버리기를 누르면 임시 일정을 지운다', async () => {
    mockLoad.mockResolvedValue(draftWith(1));
    const tree = await mount();
    const alert = mockShowAlert.mock.calls[0][0];

    await act(async () => {
      await alert.buttons[0].onPress();
    });
    expect(mockClear).toHaveBeenCalledTimes(1);
    expect(navigate).not.toHaveBeenCalled();
    act(() => tree.unmount());
  });

  it('이어서 만들기를 누르면 임시 일정으로 편집 화면을 연다', async () => {
    mockLoad.mockResolvedValue(draftWith(1));
    const tree = await mount();
    const alert = mockShowAlert.mock.calls[0][0];

    act(() => alert.buttons[1].onPress());
    expect(mockClear).not.toHaveBeenCalled();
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
