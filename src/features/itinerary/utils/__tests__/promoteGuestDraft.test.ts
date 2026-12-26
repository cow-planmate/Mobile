import { promoteGuestDraft } from '../promoteGuestDraft';
import { toFullPlanPayload } from '../guestDraft';

const mockLoad = jest.fn<Promise<any>, []>();
const mockClear = jest.fn(() => Promise.resolve());

jest.mock('../guestDraft', () => ({
  ...jest.requireActual('../guestDraft'),
  loadGuestDraft: () => mockLoad(),
  clearGuestDraft: () => mockClear(),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

const draft = {
  version: 1,
  planName: '제주 가족 여행',
  destination: '제주도',
  destinationId: 3,
  adults: 2,
  children: 1,
  days: [
    {
      date: '2026-12-01',
      startTime: '09:00:00',
      endTime: '20:00:00',
      places: [
        {
          id: 'temp_1',
          name: '성산일출봉',
          type: '관광지',
          categoryId: 0,
          startTime: '10:00',
          endTime: '12:00',
          address: '',
          imageUrl: '',
          latitude: 33.4,
          longitude: 126.9,
        },
      ],
    },
  ],
  updatedAt: 1,
};

describe('promoteGuestDraft', () => {
  const createPlan = jest.fn();
  const renamePlan = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockLoad.mockResolvedValue(draft);
    createPlan.mockResolvedValue({ planId: 'server-9' });
    renamePlan.mockResolvedValue(undefined);
  });

  it('보관함의 일정을 서버 형식으로 저장하고 번호를 돌려준 뒤 임시 일정을 지운다', async () => {
    await expect(promoteGuestDraft({ createPlan, renamePlan })).resolves.toBe(
      'server-9',
    );

    expect(createPlan).toHaveBeenCalledWith(toFullPlanPayload(draft as any));
    expect(mockClear).toHaveBeenCalledTimes(1);
    expect(createPlan.mock.invocationCallOrder[0]).toBeLessThan(
      mockClear.mock.invocationCallOrder[0],
    );
  });

  it('이름이 여행지와 다르면 이름을 서버에 반영한다', async () => {
    await promoteGuestDraft({ createPlan, renamePlan });
    expect(renamePlan).toHaveBeenCalledWith('server-9', '제주 가족 여행');
  });

  it('이름을 바꾸지 않았으면 이름 요청을 보내지 않는다', async () => {
    mockLoad.mockResolvedValue({ ...draft, planName: '제주도' });
    await promoteGuestDraft({ createPlan, renamePlan });
    expect(renamePlan).not.toHaveBeenCalled();
  });

  it('이름 반영에 실패해도 저장은 성공으로 본다', async () => {
    renamePlan.mockRejectedValue(new Error('400'));
    await expect(promoteGuestDraft({ createPlan, renamePlan })).resolves.toBe(
      'server-9',
    );
    expect(mockClear).toHaveBeenCalledTimes(1);
  });

  it('서버 저장이 실패하면 거절하고 임시 일정을 지우지 않는다', async () => {
    createPlan.mockRejectedValue(new Error('503'));
    await expect(promoteGuestDraft({ createPlan, renamePlan })).rejects.toThrow(
      '503',
    );
    expect(mockClear).not.toHaveBeenCalled();
  });

  it('응답에 일정 번호가 없으면 실패로 보고 임시 일정을 지우지 않는다', async () => {
    createPlan.mockResolvedValue({});
    await expect(
      promoteGuestDraft({ createPlan, renamePlan }),
    ).rejects.toThrow();
    expect(mockClear).not.toHaveBeenCalled();
  });

  it('보관함이 비어 있으면 서버를 부르지 않고 거절한다', async () => {
    mockLoad.mockResolvedValue(null);
    await expect(
      promoteGuestDraft({ createPlan, renamePlan }),
    ).rejects.toThrow();
    expect(createPlan).not.toHaveBeenCalled();
  });

  it('저장한 뒤 기기에서 지우지 못해도 만든 일정으로 이어 간다', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    mockClear.mockRejectedValueOnce(new Error('저장소 오류'));
    await expect(promoteGuestDraft({ createPlan, renamePlan })).resolves.toBe(
      'server-9',
    );
    expect(createPlan).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});
