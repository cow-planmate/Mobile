import React from 'react';
import renderer, { act } from 'react-test-renderer';
import {
  Image,
  Keyboard,
  StyleSheet,
  Text,
  TouchableOpacity,
} from 'react-native';
import ChatbotWindow from '../ChatbotWindow';
import { applyChatbotPlan, askChatbot } from '../../../../../api/chatbot';

jest.mock('../../../../../api/chatbot', () => {
  const actual = jest.requireActual('../../../../../api/chatbot');
  return {
    ...actual,
    askChatbot: jest.fn(),
    applyChatbotPlan: jest.fn(),
  };
});

let mockKeyboardResize: (screenY: number) => void = () => {};
jest.mock('../../../../../utils/keyboardResize', () => ({
  addKeyboardResizeListener: (listener: (screenY: number) => void) => {
    mockKeyboardResize = listener;
    return { remove: () => {} };
  },
}));

const mockAsk = askChatbot as jest.Mock;
const mockApply = applyChatbotPlan as jest.Mock;

const texts = (tree: renderer.ReactTestRenderer): string[] =>
  tree.root
    .findAllByType(Text)
    .flatMap(node => {
      const children = node.props.children;
      return Array.isArray(children) ? children : [children];
    })
    .filter(child => typeof child === 'string' || typeof child === 'number')
    .map(String);

/** 입력창에 적어 보낸다. 권하는 말 단추는 첫 마디에만 뜨므로 두 번째부터는 이 길이다. */
const sendTyped = async (tree: renderer.ReactTestRenderer, text: string) => {
  await act(async () => {
    tree.root
      .findByProps({ accessibilityLabel: 'AI 도우미에게 보낼 말' })
      .props.onChangeText(text);
  });
  await act(async () => {
    await tree.root
      .findAllByType(TouchableOpacity)
      .find(node => node.props.accessibilityLabel === '메시지 보내기')!
      .props.onPress();
  });
};

const pressLabel = async (tree: renderer.ReactTestRenderer, label: string) => {
  await act(async () => {
    await tree.root
      .findAllByType(TouchableOpacity)
      .find(node => node.props.accessibilityLabel === label)!
      .props.onPress();
  });
};

const render = (planId: string | null = 'plan-1') => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <ChatbotWindow visible planId={planId} onClose={() => {}} />,
    );
  });
  return tree;
};

const samplePlan = {
  planFrame: { planName: '제주 2박 3일' },
  timetables: [{ date: '2026-09-20' }],
  placeBlocks: [
    {
      blockId: 1,
      date: '2026-09-20',
      blockStartTime: '09:00:00',
      blockEndTime: '10:30:00',
      placeName: '성산일출봉',
    },
  ],
};

describe('AI 여행 도우미', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAsk.mockResolvedValue({ userMessage: '이렇게 바꿔볼까요?' });
    mockApply.mockResolvedValue({});
  });

  it('일정을 저장하기 전에는 쓸 수 없다고 알린다', () => {
    const tree = render(null);

    expect(texts(tree)).toContain('저장된 일정에서 사용할 수 있어요');
    // 보낼 곳이 없으므로 입력도 막는다.
    expect(mockAsk).not.toHaveBeenCalled();
    act(() => tree.unmount());
  });

  it('자판에 덮인 만큼만 창 바닥을 올리고 자판이 내려가면 되돌린다', () => {
    const listeners: Record<string, (event?: unknown) => void> = {};
    const spy = jest
      .spyOn(Keyboard, 'addListener')
      .mockImplementation((name, listener) => {
        listeners[name] = listener as (event?: unknown) => void;
        return { remove: jest.fn() } as never;
      });
    const tree = render();
    const windowNodes = () =>
      tree.root.findAll(node => node.props.testID === 'chatbot-window');
    const bottom = () =>
      StyleSheet.flatten(windowNodes()[0].props.style).bottom as number;
    const resting = bottom();
    const fire = (kind: 'Show' | 'Hide', screenY = 0) => {
      const name = Object.keys(listeners).find(key => key.endsWith(kind))!;
      act(() => listeners[name]({ endCoordinates: { screenY } }));
    };
    // 창 바닥은 화면 위에서 700에 있고, 올린 만큼 위로 간다. 자판과는 평소
    // 바닥 여백만큼 띄운다.
    windowNodes()
      .filter(node => jest.isMockFunction(node.instance?.measureInWindow))
      .forEach(node => {
        node.instance.measureInWindow = jest.fn(
          (callback: (...values: number[]) => void) =>
            callback(0, 200, 360, 500 - (bottom() - resting)),
        );
      });

    fire('Show', 520);
    expect(bottom()).toBe(resting + 180 + resting);
    // 자판 높이만 바뀌어 다시 불려도 겹쳐 올리지 않는다.
    fire('Show', 480);
    expect(bottom()).toBe(resting + 220 + resting);
    // 이모지 자판처럼 열린 채 높이만 바뀌어도 바닥이 따라간다.
    act(() => mockKeyboardResize(400));
    expect(bottom()).toBe(resting + 300 + resting);
    act(() => mockKeyboardResize(520));
    expect(bottom()).toBe(resting + 180 + resting);
    // 닫힌 뒤에 늦게 온 알림으로 다시 올라가지 않는다.
    fire('Hide');
    act(() => mockKeyboardResize(400));
    expect(bottom()).toBe(resting);
    // 화면이 함께 줄어 덮인 것이 없으면 그대로 둔다.
    fire('Show', 700);
    expect(bottom()).toBe(resting);

    act(() => tree.unmount());
    spy.mockRestore();
  });

  it('말을 적는 동안에는 권하는 말을 숨기고 지우면 다시 보인다', () => {
    const tree = render();
    const type = (text: string) =>
      act(() =>
        tree.root
          .findByProps({ accessibilityLabel: 'AI 도우미에게 보낼 말' })
          .props.onChangeText(text),
      );

    type('점심은');
    expect(texts(tree)).not.toContain('근처 맛집을 몇 곳 추천해 줘');
    type('');
    expect(texts(tree)).toContain('근처 맛집을 몇 곳 추천해 줘');
    act(() => tree.unmount());
  });

  it('권하는 말을 누르면 그대로 보내고 답을 붙인다', async () => {
    const tree = render();

    await pressLabel(tree, '근처 맛집을 몇 곳 추천해 줘');

    expect(mockAsk).toHaveBeenCalledWith(
      'plan-1',
      expect.objectContaining({ message: '근처 맛집을 몇 곳 추천해 줘' }),
      expect.any(AbortSignal),
    );
    const shown = texts(tree);
    expect(shown).toContain('근처 맛집을 몇 곳 추천해 줘');
    expect(shown).toContain('이렇게 바꿔볼까요?');
    act(() => tree.unmount());
  });

  it('제안은 반영을 눌러야 일정에 들어간다', async () => {
    mockAsk.mockResolvedValue({
      userMessage: '이렇게 바꿔볼까요?',
      plan: samplePlan,
    });
    const onApplied = jest.fn();
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ChatbotWindow
          visible
          planId="plan-1"
          onClose={() => {}}
          onApplied={onApplied}
        />,
      );
    });

    await pressLabel(tree, '1일차 동선을 더 짧게 정리해 줘');

    // 받은 것만으로는 아무것도 바뀌지 않는다.
    expect(texts(tree)).toContain('1일차에서 1곳이 바뀌어요');
    expect(mockApply).not.toHaveBeenCalled();

    await pressLabel(tree, '이 일정에 반영');

    expect(mockApply).toHaveBeenCalledWith('plan-1', samplePlan);
    expect(onApplied).toHaveBeenCalledTimes(1);
    expect(texts(tree)).toContain('일정에 반영했어요');
    act(() => tree.unmount());
  });

  it('미리보기에 바뀌는 장소를 하나도 숨기지 않는다', async () => {
    const block = (hour: number, name: string, date: string) => ({
      blockId: `${date}-${hour}`,
      date,
      blockStartTime: `${String(hour).padStart(2, '0')}:00:00`,
      blockEndTime: `${String(hour + 1).padStart(2, '0')}:00:00`,
      placeName: name,
    });
    mockAsk.mockResolvedValue({
      userMessage: '이렇게 바꿔볼까요?',
      plan: {
        planFrame: { planName: '제주 2박 3일' },
        timetables: [{ date: '2026-09-20' }, { date: '2026-09-21' }],
        placeBlocks: [
          block(9, '성산일출봉', '2026-09-20'),
          block(11, '섭지코지', '2026-09-20'),
          block(14, '우도', '2026-09-20'),
          block(17, '흑돼지 거리', '2026-09-20'),
          block(9, '한라산', '2026-09-21'),
        ],
      },
    });
    const tree = render();

    await pressLabel(tree, '1일차 동선을 더 짧게 정리해 줘');

    const shown = texts(tree);
    // 앞의 셋만 보여 주면 미리보기가 아니다.
    ['성산일출봉', '섭지코지', '우도', '흑돼지 거리', '한라산'].forEach(name =>
      expect(shown).toContain(name),
    );
    expect(shown.some(text => text.startsWith('외 '))).toBe(false);
    // 이틀치가 섞이면 같은 시각이 두 번 나온다 - 며칠차인지 앞에 단다.
    expect(shown).toContain('9.20(일)');
    expect(shown).toContain('9.21(월)');
    expect(shown).toContain('2일에 걸쳐 5곳이 바뀌어요');
    act(() => tree.unmount());
  });

  it('하루만 바뀌면 제목에 일차를 적는다', async () => {
    mockAsk.mockResolvedValue({
      userMessage: '이렇게 바꿔볼까요?',
      plan: {
        planFrame: { planName: '서울 하루 여행' },
        timetables: [{ date: '2026-09-20' }],
        placeBlocks: [
          {
            blockId: 1,
            date: '2026-09-20',
            blockStartTime: '10:00:00',
            blockEndTime: '11:00:00',
            placeName: '북촌 한옥마을',
          },
        ],
      },
    });
    const tree = render();

    await pressLabel(tree, '1일차 동선을 더 짧게 정리해 줘');

    expect(texts(tree)).toContain('1일차에서 1곳이 바뀌어요');
    act(() => tree.unmount());
  });

  it('미리보기 일정 카드는 장소 상세를 여는 정보 버튼을 제공한다', async () => {
    const onShowPlace = jest.fn();
    mockAsk.mockResolvedValue({
      userMessage: '이렇게 바꿔볼까요?',
      plan: {
        planFrame: { planName: '제주 2박 3일' },
        timetables: [{ date: '2026-09-20' }],
        placeBlocks: [
          {
            blockId: 1,
            date: '2026-09-20',
            placeId: '2932888',
            placeName: '전주콩나물해장국',
            placeAddress: '서울특별시 종로구 자하문로 3',
            blockStartTime: '09:00:00',
            blockEndTime: '10:30:00',
          },
        ],
      },
    });
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ChatbotWindow
          visible
          planId="plan-1"
          onClose={() => {}}
          onShowPlace={onShowPlace}
        />,
      );
    });

    await pressLabel(tree, '1일차 동선을 더 짧게 정리해 줘');

    expect(
      tree.root.findAllByProps({ testID: 'chatbot-change' }),
    ).not.toHaveLength(0);
    await pressLabel(tree, '전주콩나물해장국 상세 정보 보기');
    expect(onShowPlace).toHaveBeenCalledWith({
      contentId: '2932888',
      title: '전주콩나물해장국',
      addr1: '서울특별시 종로구 자하문로 3',
    });
    act(() => tree.unmount());
  });

  it('추천 카드에는 주소만 표시하고 영업·방문 정보는 제외한다', async () => {
    mockAsk.mockResolvedValue({
      userMessage: '이런 곳은 어때요?',
      shownPlaces: [
        {
          contentId: '1',
          title: '전주콩나물해장국',
          category: 'RESTAURANT',
          addr1: '서울특별시 종로구 자하문로 3',
          overview:
            '전주콩나물해장국은 따뜻한 뚝배기에 담겨 나오는 콩나물 국밥 전문점이다.',
          firstMenu: '콩나물국밥',
          openTime: '06:00~20:30',
        },
        // 소개가 없으면 갈래별 대표 한 줄로 메운다.
        {
          contentId: '2',
          title: '서촌계단집',
          category: 'RESTAURANT',
          addr1: '서울특별시 종로구 자하문로1길',
          firstMenu: '돼지갈비',
          openTime: '16:00~23:00',
        },
        // 둘 다 없을 때만 주소가 남는다.
        {
          contentId: '3',
          title: '이름만 아는 집',
          category: 'RESTAURANT',
          addr1: '서울특별시 종로구 사직로',
        },
      ],
    });
    const tree = render();

    await pressLabel(tree, '근처 맛집을 몇 곳 추천해 줘');

    const shown = texts(tree);
    // 추천 카드 안에 주소가 항상 표시된다.
    expect(shown).toContain('서울특별시 종로구 자하문로 3');
    expect(shown).toContain('서울특별시 종로구 사직로');
    expect(shown).not.toContain('06:00~20:30');
    expect(shown).not.toContain('16:00~23:00');
    act(() => tree.unmount());
  });

  it('서버가 별표로 강조한 자리는 굵은 글씨로 그린다', async () => {
    mockAsk.mockResolvedValue({
      userMessage: '**봉래면옥**을 첫째 날에 넣어 두었어요.',
    });
    const tree = render();

    await pressLabel(tree, '근처 맛집을 몇 곳 추천해 줘');

    const shown = texts(tree);
    // 별표가 글자로 보이면 안 된다.
    expect(shown.some(text => text.includes('**'))).toBe(false);
    expect(shown).toContain('봉래면옥');

    const strong = tree.root
      .findAllByType(Text)
      .find(node => node.props.children === '봉래면옥')!;
    const style = Array.isArray(strong.props.style)
      ? Object.assign({}, ...strong.props.style)
      : strong.props.style;
    expect(style.fontFamily).toBe('Pretendard-Bold');
    act(() => tree.unmount());
  });

  it('방문 정보가 없어도 빈 상태 문구를 표시하지 않는다', async () => {
    mockAsk.mockResolvedValue({
      userMessage: '이런 곳은 어때요?',
      shownPlaces: [
        {
          contentId: '1',
          title: '모던샤브하우스',
          category: 'RESTAURANT',
          overview: '종로구에 위치한 모던샤브하우스는 육수를 고를 수 있다.',
        },
      ],
    });
    const tree = render();

    await pressLabel(tree, '근처 맛집을 몇 곳 추천해 줘');

    // 소개문은 상세 화면에서 보며, 카드에는 한 줄짜리 빈 상태만 남긴다.
    expect(texts(tree)).not.toContain('방문 정보 없음');
    act(() => tree.unmount());
  });

  it('반영한 제안도 대화에 그대로 남는다', async () => {
    mockAsk.mockResolvedValue({
      userMessage: '이렇게 바꿔볼까요?',
      plan: samplePlan,
    });
    const tree = render();

    await pressLabel(tree, '1일차 동선을 더 짧게 정리해 줘');
    await pressLabel(tree, '이 일정에 반영');

    const shown = texts(tree);
    expect(shown).toContain('일정에 반영했어요');
    expect(shown.join('')).toContain('되돌리기로 취소할 수 있어요.');
    // 이미 반영한 것을 또 반영할 수는 없다.
    expect(
      tree.root
        .findAllByType(TouchableOpacity)
        .some(node => node.props.accessibilityLabel === '이 일정에 반영'),
    ).toBe(false);
    act(() => tree.unmount());
  });

  it('새 제안이 오면 앞의 제안은 무엇에 이어졌는지만 남는다', async () => {
    mockAsk.mockResolvedValue({
      userMessage: '이렇게 바꿔볼까요?',
      plan: samplePlan,
    });
    const tree = render();

    await pressLabel(tree, '1일차 동선을 더 짧게 정리해 줘');
    mockAsk.mockResolvedValue({
      userMessage: '다시 짜봤어요.',
      plan: {
        ...samplePlan,
        placeBlocks: [
          {
            blockId: 2,
            blockStartTime: '13:00:00',
            blockEndTime: '14:00:00',
            placeName: '우도',
          },
        ],
      },
    });
    await sendTyped(tree, '다시 짜 줘');

    const shown = texts(tree);
    // 앞의 제안을 지우지 않는다 - 무엇을 거쳐 여기까지 왔는지가 기록이다.
    expect(shown).toContain('이전 제안');
    expect(shown).not.toContain('성산일출봉');
    expect(shown).toContain('우도');
    // 누를 수 있는 것은 마지막 제안 하나뿐이다.
    expect(
      tree.root
        .findAllByType(TouchableOpacity)
        .filter(node => node.props.accessibilityLabel === '이 일정에 반영'),
    ).toHaveLength(1);
    // 접어 둔 것을 누르면 무엇이었는지 펼친다.
    await pressLabel(tree, '이전 제안, 1일차 1곳');
    expect(texts(tree)).toContain('성산일출봉');
    act(() => tree.unmount());
  });

  it('추천 카드의 정보 버튼으로 그 장소 상세를 연다', async () => {
    const onShowPlace = jest.fn();
    mockAsk.mockResolvedValue({
      userMessage: '이런 곳은 어때요?',
      shownPlaces: [
        {
          contentId: '2932888',
          title: '전주콩나물해장국',
          category: 'RESTAURANT',
          addr1: '서울특별시 종로구 자하문로 3',
        },
      ],
    });
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ChatbotWindow
          visible
          planId="plan-1"
          onClose={() => {}}
          onShowPlace={onShowPlace}
        />,
      );
    });

    await pressLabel(tree, '근처 맛집을 몇 곳 추천해 줘');

    await pressLabel(tree, '전주콩나물해장국 상세 정보 보기');

    expect(onShowPlace).toHaveBeenCalledWith(
      expect.objectContaining({ contentId: '2932888' }),
    );
    act(() => tree.unmount());
  });

  it('열쇠가 없는 장소에는 ⓘ를 세우지 않는다', async () => {
    mockAsk.mockResolvedValue({
      userMessage: '이런 곳은 어때요?',
      shownPlaces: [{ title: '이름만 아는 집', category: 'RESTAURANT' }],
    });
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ChatbotWindow
          visible
          planId="plan-1"
          onClose={() => {}}
          onShowPlace={jest.fn()}
        />,
      );
    });

    await pressLabel(tree, '근처 맛집을 몇 곳 추천해 줘');

    // 눌러도 부를 것이 없는 단추는 세우지 않는다.
    expect(
      tree.root
        .findAllByType(TouchableOpacity)
        .some(node =>
          String(node.props.accessibilityLabel).includes('상세 정보 보기'),
        ),
    ).toBe(false);
    act(() => tree.unmount());
  });

  it('제안 취소는 서버를 부르지 않고 미리보기만 걷는다', async () => {
    mockAsk.mockResolvedValue({ userMessage: '이렇게요', plan: samplePlan });
    const tree = render();

    await pressLabel(tree, '1일차 동선을 더 짧게 정리해 줘');
    await pressLabel(tree, '제안 취소');

    expect(mockApply).not.toHaveBeenCalled();
    // 걷어 내는 것은 단추뿐이다 - 무엇을 받았다 취소했는지는 접어서 남긴다.
    expect(texts(tree)).toContain('취소한 제안');
    expect(texts(tree)).not.toContain('제안 취소');
    act(() => tree.unmount());
  });

  it('실패하면 대화 안에 사람 말로 남긴다', async () => {
    mockAsk.mockRejectedValue({ response: { status: 404 } });
    const tree = render();

    await pressLabel(tree, '근처 맛집을 몇 곳 추천해 줘');

    expect(texts(tree)).toContain(
      'AI 도우미가 아직 연결되지 않았어요. 잠시 뒤에 다시 시도해 주세요.',
    );
    act(() => tree.unmount());
  });

  it('추천 장소 그림을 못 불러오면 빈 칸 대신 대체 그림을 세운다', async () => {
    mockAsk.mockResolvedValue({
      userMessage: '이런 곳은 어때요?',
      shownPlaces: [
        {
          contentId: '1',
          title: '토담순두부',
          category: 'RESTAURANT',
          thumbnailUrl: 'https://example.test/broken.jpg',
        },
      ],
    });
    const tree = render();

    await pressLabel(tree, '근처 맛집을 몇 곳 추천해 줘');
    const thumb = tree.root.findAllByType(Image)[0];
    expect(thumb.props.source).toEqual({
      uri: 'https://example.test/broken.jpg',
    });

    await act(async () => thumb.props.onError());

    // 그림이 사라진 자리에 흰 칸만 남으면 안 된다.
    expect(tree.root.findAllByType(Image)).toHaveLength(0);
    expect(texts(tree)).toContain('토담순두부');
    act(() => tree.unmount());
  });

  it('이름이 나온 줄 바로 아래에 그 장소 카드를 세운다', async () => {
    mockAsk.mockResolvedValue({
      userMessage:
        '속초의 인기 맛집 2곳을 추천해 드립니다:\n' +
        '1. 진솔할머니순두부 (초당순두부, 순두부 전골)\n' +
        '2. 청초수물회 (사골육수 해전물회)\n' +
        '마음에 드는 곳이 있으면 말씀해 주세요!',
      shownPlaces: [
        {
          contentId: '1',
          title: '진솔할머니순두부',
          category: 'RESTAURANT',
          addr1: '속초시 원암동',
        },
        {
          contentId: '2',
          title: '청초수물회',
          category: 'RESTAURANT',
          addr1: '속초시 조양동',
        },
      ],
    });
    const tree = render();

    await pressLabel(tree, '근처 맛집을 몇 곳 추천해 줘');

    const shown = texts(tree);
    // 읊어 준 줄은 그대로 남는다 - 몇 번째로 권한 곳인지가 거기 적혀 있다.
    expect(shown).toContain(
      '속초의 인기 맛집 2곳을 추천해 드립니다:\n1. 진솔할머니순두부 (초당순두부, 순두부 전골)',
    );
    // 그 줄 다음에 그 장소의 카드가 온다.
    const firstLine = shown.findIndex(text =>
      text.includes('1. 진솔할머니순두부'),
    );
    const firstCard = shown.indexOf('속초시 원암동');
    const secondLine = shown.findIndex(text => text.includes('2. 청초수물회'));
    const secondCard = shown.indexOf('속초시 조양동');
    expect(firstLine).toBeGreaterThanOrEqual(0);
    expect(firstCard).toBeGreaterThan(firstLine);
    expect(secondLine).toBeGreaterThan(firstCard);
    expect(secondCard).toBeGreaterThan(secondLine);
    // 마무리 설명은 마지막 카드 뒤에 남는다.
    expect(
      shown.findIndex(text => text.includes('마음에 드는 곳이 있으면')),
    ).toBeGreaterThan(secondCard);
    act(() => tree.unmount());
  });

  it('글에서 이름을 못 찾은 장소도 카드로는 세운다', async () => {
    mockAsk.mockResolvedValue({
      userMessage: '이런 곳은 어때요?',
      shownPlaces: [
        {
          contentId: '9',
          title: '토담순두부',
          category: 'RESTAURANT',
          addr1: '속초시 교동',
        },
      ],
    });
    const tree = render();

    await pressLabel(tree, '근처 맛집을 몇 곳 추천해 줘');

    const shown = texts(tree);
    // 글은 그대로 두고, 카드만 맨 뒤에 붙는다.
    expect(shown).toContain('이런 곳은 어때요?');
    expect(shown.indexOf('토담순두부')).toBeGreaterThan(
      shown.indexOf('이런 곳은 어때요?'),
    );
    act(() => tree.unmount());
  });

  it('빠지는 장소와 바뀌는 시간을 보여 주고 그대로인 곳은 세기만 한다', async () => {
    const place = (id: string, name: string, start: string, end: string) => ({
      id,
      name,
      placeRefId: `p${id}`,
      startTime: start,
      endTime: end,
      type: '관광지' as const,
      address: '',
      imageUrl: '',
      latitude: 0,
      longitude: 0,
    });
    const days = [
      {
        date: new Date(2026, 8, 20),
        dayNumber: 1,
        places: [
          place('1', '성산일출봉', '09:00', '10:00'),
          place('2', '섭지코지', '14:00', '15:00'),
          place('3', '해녀박물관', '16:00', '17:00'),
        ],
      },
    ];
    const block = (id: number, name: string, start: string, end: string) => ({
      blockId: id,
      date: '2026-09-20',
      placeId: `p${id}`,
      placeName: name,
      blockStartTime: start,
      blockEndTime: end,
    });
    mockAsk.mockResolvedValue({
      userMessage: '줄였어요',
      plan: {
        timetables: [{ date: '2026-09-20' }],
        placeBlocks: [
          block(1, '성산일출봉', '09:00:00', '10:00:00'),
          block(2, '섭지코지', '10:15:00', '11:15:00'),
        ],
      },
    });
    const onClose = jest.fn();
    const onShowDay = jest.fn();
    const element = (nextDays: any) => (
      <ChatbotWindow
        visible
        planId="plan-1"
        days={nextDays}
        onClose={onClose}
        onShowDay={onShowDay}
      />
    );
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(element(days));
    });
    await pressLabel(tree, '1일차 동선을 더 짧게 정리해 줘');

    const shown = texts(tree);
    expect(shown).toContain('1일차에서 2곳이 바뀌어요');
    expect(shown).toContain('시간 변경');
    expect(shown).toContain('14:00 ~ 15:00 → ');
    expect(shown).toContain('해녀박물관');
    expect(shown).toContain('빠짐');
    expect(shown).not.toContain('성산일출봉');
    expect(shown.join('')).toContain('나머지 1곳은 그대로예요.');

    // 바뀐 일정이 응답보다 먼저 와도 무엇을 반영하는 중인지 그대로 보인다.
    let finish!: (value: object) => void;
    mockApply.mockReturnValue(new Promise(resolve => (finish = resolve)));
    act(() => {
      tree.root
        .findAllByType(TouchableOpacity)
        .find(n => n.props.accessibilityLabel === '이 일정에 반영')!
        .props.onPress();
    });
    act(() => tree.update(element([{ ...days[0], places: [] }])));
    expect(texts(tree)).toContain('1일차에서 2곳이 바뀌어요');
    await act(async () => finish({}));

    await pressLabel(tree, '시간표에서 보기');
    expect(onShowDay).toHaveBeenCalledWith(1);
    expect(onClose).toHaveBeenCalled();
    act(() => tree.unmount());
  });

  it('반영에 실패하면 제안 안에서 알리고 다시 반영할 수 있다', async () => {
    mockAsk.mockResolvedValue({ userMessage: '제안이에요', plan: samplePlan });
    mockApply.mockRejectedValueOnce({
      response: { status: 409, data: { code: 'CHATBOT_003' } },
    });
    const tree = render();
    await pressLabel(tree, '근처 맛집을 몇 곳 추천해 줘');
    await pressLabel(tree, '이 일정에 반영');
    expect(texts(tree)).toContain(
      '연결이 끊겨 반영하지 못했어요. 연결되면 다시 반영해 주세요.',
    );

    await pressLabel(tree, '다시 반영');
    expect(texts(tree)).toContain('일정에 반영했어요');
    act(() => tree.unmount());
  });

  it('답을 받지 못하면 같은 말을 다시 보낼 수 있다', async () => {
    mockAsk.mockRejectedValueOnce(new Error('timeout'));
    const tree = render();
    await sendTyped(tree, '점심을 바꿔 줘');
    await pressLabel(tree, '다시 시도');

    expect(mockAsk).toHaveBeenCalledTimes(2);
    expect(mockAsk.mock.calls[1][1].message).toBe('점심을 바꿔 줘');
    const shown = texts(tree);
    expect(shown.filter(text => text === '점심을 바꿔 줘')).toHaveLength(1);
    expect(shown).not.toContain('AI가 잠시 답하지 못했어요.');
    expect(shown).toContain('이렇게 바꿔볼까요?');
    act(() => tree.unmount());
  });

  it('그만두면 보낸 말을 입력칸으로 되돌리고 늦게 온 답은 버린다', async () => {
    let answer!: (value: object) => void;
    mockAsk.mockReturnValue(new Promise(resolve => (answer = resolve)));
    const tree = render();
    const input = () =>
      tree.root.findByProps({ accessibilityLabel: 'AI 도우미에게 보낼 말' });
    act(() => input().props.onChangeText('점심을 바꿔 줘'));
    act(() => {
      tree.root
        .findAllByType(TouchableOpacity)
        .find(n => n.props.accessibilityLabel === '메시지 보내기')!
        .props.onPress();
    });
    await pressLabel(tree, '그만두기');

    expect(mockAsk.mock.calls[0][2].aborted).toBe(true);
    expect(input().props.value).toBe('점심을 바꿔 줘');
    await act(async () => answer({ userMessage: '늦은 답' }));
    expect(texts(tree)).not.toContain('늦은 답');
    act(() => tree.unmount());
  });

  it('추천 장소의 버튼으로 일정에 넣어 달라고 한다', async () => {
    mockAsk.mockResolvedValue({
      userMessage: '이런 곳은 어때요?',
      shownPlaces: [{ contentId: '1', title: '자매국수' }],
    });
    const tree = render();
    await pressLabel(tree, '근처 맛집을 몇 곳 추천해 줘');
    await pressLabel(tree, '자매국수 일정에 넣어 줘');
    expect(mockAsk.mock.calls[1][1].message).toBe('자매국수 일정에 넣어 줘');
    act(() => tree.unmount());
  });

  it('다른 사람도 고쳤으면 반영한 뒤 확인을 권한다', async () => {
    mockAsk.mockResolvedValue({ userMessage: '제안이에요', plan: samplePlan });
    mockApply.mockResolvedValue({ conflictDetected: true });
    const tree = render();
    await pressLabel(tree, '근처 맛집을 몇 곳 추천해 줘');
    await pressLabel(tree, '이 일정에 반영');
    expect(
      texts(tree).some(text => text.includes('다른 사람도 일정을 고쳤어요')),
    ).toBe(true);
    act(() => tree.unmount());
  });

  it('닫았다 다시 열어도 주고받은 말이 남아 있다', async () => {
    mockAsk.mockResolvedValue({ userMessage: '이렇게요', plan: samplePlan });
    const tree = render();

    await pressLabel(tree, '근처 맛집을 몇 곳 추천해 줘');
    expect(texts(tree)).toContain('이렇게요');

    // 닫으면 그리지 않을 뿐 창은 그대로 붙어 있다.
    act(() => {
      tree.update(
        <ChatbotWindow visible={false} planId="plan-1" onClose={() => {}} />,
      );
    });
    expect(texts(tree)).toEqual([]);

    act(() => {
      tree.update(<ChatbotWindow visible planId="plan-1" onClose={() => {}} />);
    });

    const shown = texts(tree);
    expect(shown).toContain('이렇게요');
    expect(shown).toContain('1일차에서 1곳이 바뀌어요');
    act(() => tree.unmount());
  });

  it('다른 일정을 열면 앞의 대화는 비운다', async () => {
    mockAsk.mockResolvedValue({ userMessage: '이렇게요', plan: samplePlan });
    const tree = render();

    await pressLabel(tree, '근처 맛집을 몇 곳 추천해 줘');
    expect(texts(tree)).toContain('이렇게요');

    act(() => {
      tree.update(<ChatbotWindow visible planId="plan-2" onClose={() => {}} />);
    });

    const shown = texts(tree);
    expect(shown).not.toContain('이렇게요');
    expect(shown).toContain(
      '일정을 어떻게 바꿔볼까요? 장소 추천부터 순서 조정까지 편하게 말해 주세요.',
    );
    act(() => tree.unmount());
  });
});
