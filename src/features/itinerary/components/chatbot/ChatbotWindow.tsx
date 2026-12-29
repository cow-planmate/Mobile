import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  Image,
  Keyboard,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Spinner } from '../../../../components/common/LoadingSpinner';
import Check from 'lucide-react-native/dist/esm/icons/check';
import ChevronDown from 'lucide-react-native/dist/esm/icons/chevron-down';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import ChevronUp from 'lucide-react-native/dist/esm/icons/chevron-up';
import Info from 'lucide-react-native/dist/esm/icons/info';
import MapPin from 'lucide-react-native/dist/esm/icons/map-pin';
import Send from 'lucide-react-native/dist/esm/icons/send';
import X from 'lucide-react-native/dist/esm/icons/x';
import { EdgeScrollView } from '../../../../components/ui';
import { keepWords } from '../../../../utils/keepWords';
import { addKeyboardResizeListener } from '../../../../utils/keyboardResize';
import { normalize } from '../../../../utils/normalize';
import {
  applyChatbotPlan,
  askChatbot,
  CHATBOT_MESSAGE_MAX_LENGTH,
  ChatbotPlace,
  ChatbotPlan,
  getChatbotErrorMessage,
} from '../../../../api/chatbot';
import type { Day } from '../../contexts/ItineraryContext';
import {
  diffChatbotPlan,
  diffSummary,
  diffTitle,
  PlaceChange,
  PlaceChangeKind,
  PlanDiff,
} from '../../utils/chatbotPlanDiff';
import {
  COLORS,
  styles,
  WINDOW_BOTTOM,
  WINDOW_TOP,
} from './ChatbotWindow.styles';

const WELCOME =
  '일정을 어떻게 바꿔볼까요? 장소 추천부터 순서 조정까지 편하게 말해 주세요.';

const quickPrompts = (dayNumber: number) => [
  `${dayNumber}일차 동선을 더 짧게 정리해 줘`,
  '근처 맛집을 몇 곳 추천해 줘',
  '비 오는 날 가기 좋은 장소를 알려 줘',
];

const CATEGORY_LABELS: Record<string, string> = {
  ATTRACTION: '관광지',
  ACCOMMODATION: '숙소',
  RESTAURANT: '식당',
  FREE: '직접 추가',
  SEARCH: '검색 장소',
};

/**
 * 받아 둔 제안이 그 뒤로 어떻게 됐는지.
 *
 * 반영하거나 취소하면 제안이 사라지던 것을, 처지만 바꿔 대화에 남긴다.
 * 무엇을 받아 무엇을 반영했는지가 대화 순서 그대로 남아야 나중에 돌아봤을 때
 * 일정이 왜 이렇게 됐는지 읽힌다.
 */
type PlanState = 'pending' | 'applied' | 'discarded' | 'superseded';

const CHANGE_TAG: Record<
  PlaceChangeKind,
  { label: string; bg: string; fg: string }
> = {
  added: { label: '추가', bg: COLORS.sub, fg: COLORS.primary },
  retimed: { label: '시간 변경', bg: COLORS.pageGround, fg: COLORS.text },
  removed: { label: '빠짐', bg: '#FEF2F2', fg: COLORS.danger },
};

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  /** 이 말과 함께 온 추천 장소. 글 대신 카드로 세운다. */
  places?: ChatbotPlace[];
  /** 이 말과 함께 온 제안. 말 바로 아래에 미리보기로 세운다. */
  plan?: ChatbotPlan;
  planState?: PlanState;
  /** 처지가 정해진 순간의 차이. 그 뒤로 일정이 바뀌어도 기록은 그대로 둔다. */
  settledDiff?: PlanDiff;
  /** 반영하는 사이에 다른 사람도 일정을 고쳤는지. */
  conflict?: boolean;
  /** 답을 받지 못한 말. 다시 시도하면 이 말을 그대로 보낸다. */
  retryText?: string;
}

type Segment =
  | { kind: 'text'; key: string; text: string }
  | { kind: 'place'; key: string; place: ChatbotPlace };

/**
 * 답을 글 토막과 장소 카드로 갈라 놓는다.
 *
 * 서버는 '1. 진솔할머니순두부 (초당순두부)'처럼 번호를 매겨 읊어 준다. 카드를
 * 말끝에 몰아 세우면 몇 번째로 권한 곳인지, 어떤 설명에 딸린 곳인지가 끊긴다.
 * 이름이 나온 줄 바로 아래에 그 카드를 세워 읽던 자리에서 같이 보이게 한다.
 *
 * 글에서 못 찾은 장소는 맨 끝에 붙인다 - 서버가 이름을 달리 적어 보내도
 * 카드가 통째로 사라지지는 않는다.
 */
const toSegments = (text: string, places?: ChatbotPlace[]): Segment[] => {
  const list = places ?? [];
  if (list.length === 0) return [{ kind: 'text', key: 'text-0', text }];

  const keys = list.map(place => (place.title ?? '').replace(/\s+/g, ''));
  const used = new Set<number>();
  const segments: Segment[] = [];
  let buffer: string[] = [];

  const flush = () => {
    const joined = buffer.join('\n').trim();
    buffer = [];
    if (joined)
      segments.push({
        kind: 'text',
        key: `text-${segments.length}`,
        text: joined,
      });
  };

  text.split(/\r?\n/).forEach(line => {
    buffer.push(line);
    const squashed = line.replace(/\s+/g, '');
    const hit = keys.findIndex(
      (key, index) => !!key && !used.has(index) && squashed.includes(key),
    );
    if (hit < 0) return;
    used.add(hit);
    flush();
    segments.push({
      kind: 'place',
      key: `place-${list[hit].contentId ?? hit}`,
      place: list[hit],
    });
  });
  flush();

  list.forEach((place, index) => {
    if (used.has(index)) return;
    segments.push({
      kind: 'place',
      key: `place-${place.contentId ?? index}-rest`,
      place,
    });
  });

  return segments;
};

let messageSeq = 0;
const nextMessageId = () => `m${(messageSeq += 1)}`;

const welcomeMessage = (): Message => ({
  id: nextMessageId(),
  role: 'assistant',
  text: WELCOME,
});

/**
 * 추천 장소 썸네일.
 *
 * 그림 주소가 없을 때만 대체 그림을 두면, 주소는 있는데 불러오기에 실패한
 * 경우 흰 칸만 남는다. 실패도 주소가 없을 때와 같은 자리로 되돌린다.
 */
function PlaceThumb({ uri }: { uri?: string | null }) {
  const [failed, setFailed] = useState(false);

  if (!uri || failed) {
    return (
      <View style={[styles.placeThumb, styles.placeThumbEmpty]}>
        <MapPin size={normalize(18)} color={COLORS.borderStrong} />
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={styles.placeThumb}
      onError={() => setFailed(true)}
    />
  );
}

/**
 * 서버 말에 섞여 오는 **굵게**를 진짜 굵은 글씨로 바꾼다.
 *
 * 모델이 장소 이름을 이렇게 강조해 보낼 때가 있는데, 그대로 그리면 별표가
 * 글자로 보인다. 별표를 지우기만 하면 강조한 뜻이 사라지므로 굵기로 옮긴다.
 * 짝이 맞지 않는 별표는 손대지 않는다 - 지웠다가 원래 글이 달라진다.
 */
const withBold = (text: string, key: string, mine: boolean) =>
  text.split(/\*\*(.+?)\*\*/g).map((part, index) =>
    index % 2 === 0 ? (
      part
    ) : (
      <Text
        key={`${key}-strong-${index}`}
        style={mine ? styles.bubbleStrongMine : styles.bubbleStrong}
      >
        {part}
      </Text>
    ),
  );

/** 바뀌는 장소 한 줄. */
function ChangeRow({
  change,
  onShowPlace,
}: {
  change: PlaceChange;
  onShowPlace?: (place: ChatbotPlace) => void;
}) {
  const tag = CHANGE_TAG[change.kind];
  const isRemoved = change.kind === 'removed';

  return (
    <View style={styles.change} testID="chatbot-change">
      <View style={styles.changeBody}>
        <View style={styles.changeNameRow}>
          <Text
            style={[styles.changeName, isRemoved && styles.changeNameRemoved]}
            numberOfLines={1}
          >
            {change.name}
          </Text>
          <View style={[styles.changeTag, { backgroundColor: tag.bg }]}>
            <Text style={[styles.changeTagText, { color: tag.fg }]}>
              {tag.label}
            </Text>
          </View>
        </View>
        <Text style={styles.changeOldTime}>
          {!!change.oldTime && `${change.oldTime} → `}
          <Text style={!isRemoved && styles.changeTime}>{change.time}</Text>
        </Text>
      </View>
      {!!onShowPlace && !!change.placeId && (
        <TouchableOpacity
          style={styles.info}
          onPress={() =>
            onShowPlace({
              contentId: change.placeId,
              title: change.name,
              addr1: change.address,
            })
          }
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={`${change.name} 상세 정보 보기`}
        >
          <Info size={normalize(19)} color={COLORS.textLabel} />
        </TouchableOpacity>
      )}
    </View>
  );
}

/** 날마다 묶은 바뀌는 것들. 제목에 일차가 나오는 하루짜리에는 묶음 이름을 달지 않는다. */
function ChangeList({
  diff,
  onShowPlace,
}: {
  diff: PlanDiff;
  onShowPlace?: (place: ChatbotPlace) => void;
}) {
  return (
    <>
      {diff.days.map(day => (
        <View key={day.date} style={styles.changeDay}>
          {diff.days.length > 1 && (
            <Text style={styles.changeDayLabel}>
              {day.dayNumber}일차{' '}
              <Text style={styles.changeDayDate}>{day.dateLabel}</Text>
            </Text>
          )}
          {!!day.note && <Text style={styles.changeNote}>{day.note}</Text>}
          {day.places.map((change, index) => (
            <View
              key={change.key}
              style={index > 0 ? styles.changeDivided : undefined}
            >
              <ChangeRow change={change} onShowPlace={onShowPlace} />
            </View>
          ))}
        </View>
      ))}
      {diff.same > 0 && (
        <Text style={styles.changeSame}>
          나머지 {diff.same}곳은 그대로예요.
        </Text>
      )}
    </>
  );
}

/** 이어지거나 취소한 제안. 한 줄로 접어 두고, 누르면 무엇이었는지 펼친다. */
function FoldedPlan({
  title,
  diff,
  onToggle,
  onShowPlace,
}: {
  title: string;
  diff: PlanDiff;
  onToggle: () => void;
  onShowPlace?: (place: ChatbotPlace) => void;
}) {
  const [isOpen, setOpen] = useState(false);
  const Chevron = isOpen ? ChevronUp : ChevronDown;

  return (
    <View style={styles.folded}>
      <TouchableOpacity
        style={styles.foldedHead}
        onPress={() => {
          onToggle();
          setOpen(current => !current);
        }}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${diffSummary(diff)}`}
        accessibilityState={{ expanded: isOpen }}
      >
        <Text style={styles.foldedTitle}>{title}</Text>
        <Text style={styles.foldedSummary}>{diffSummary(diff)}</Text>
        <Chevron size={normalize(16)} color={COLORS.textTertiary} />
      </TouchableOpacity>
      {isOpen && (
        <View style={styles.foldedBody}>
          <ChangeList diff={diff} onShowPlace={onShowPlace} />
        </View>
      )}
    </View>
  );
}

/** 아직 반영하지 않은 제안. 무엇이 바뀌는지 보여 주고 반영할지 묻는다. */
function PendingPlan({
  diff,
  isApplying,
  error,
  onApply,
  onDiscard,
  onShowPlace,
}: {
  diff: PlanDiff;
  isApplying: boolean;
  error: string | null;
  onApply: () => void;
  onDiscard: () => void;
  onShowPlace?: (place: ChatbotPlace) => void;
}) {
  const applyLabel = error ? '다시 반영' : '이 일정에 반영';

  return (
    <View style={styles.plan}>
      <Text style={styles.planTitle}>{diffTitle(diff)}</Text>
      <ChangeList diff={diff} onShowPlace={onShowPlace} />
      {!!error && (
        <View
          style={[styles.alert, styles.alertError]}
          accessibilityRole="alert"
        >
          <Text style={[styles.alertText, styles.alertErrorText]}>{error}</Text>
        </View>
      )}
      <View style={styles.planFoot}>
        <TouchableOpacity
          style={styles.discard}
          onPress={onDiscard}
          disabled={isApplying}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="제안 취소"
          accessibilityState={{ disabled: isApplying }}
        >
          <Text style={[styles.discardText, isApplying && styles.discardOff]}>
            제안 취소
          </Text>
        </TouchableOpacity>
        {diff.days.length > 0 && (
          <TouchableOpacity
            style={[styles.apply, isApplying && styles.applyBusy]}
            onPress={onApply}
            disabled={isApplying}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={applyLabel}
            accessibilityState={{ disabled: isApplying, busy: isApplying }}
          >
            {isApplying && (
              <Spinner color={COLORS.textLabel} trackColor="transparent" />
            )}
            <Text
              style={[styles.applyText, isApplying && styles.applyBusyText]}
            >
              {isApplying ? '반영하는 중' : applyLabel}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

/** 반영을 마친 제안. */
function AppliedPlan({
  diff,
  conflict,
  isLatest,
  onShowTimetable,
}: {
  diff: PlanDiff;
  conflict: boolean;
  /** 되돌리기는 마지막에 한 일부터 취소하므로 가장 최근에 반영한 것에만 안내한다. */
  isLatest: boolean;
  onShowTimetable: () => void;
}) {
  return (
    <View style={styles.plan}>
      <View style={styles.appliedHead}>
        <Check size={normalize(18)} color={COLORS.success} strokeWidth={2.6} />
        <Text style={styles.planTitle}>일정에 반영했어요</Text>
      </View>
      <Text style={styles.appliedText}>
        {diffTitle(diff).replace('바뀌어요', '바뀌었어요')}.
        {isLatest && '\n되돌리기로 취소할 수 있어요.'}
      </Text>
      {conflict && (
        <View
          style={[styles.alert, styles.alertWarning]}
          accessibilityRole="alert"
        >
          <Text style={[styles.alertText, styles.alertWarningText]}>
            대화하는 사이에 다른 사람도 일정을 고쳤어요. 시간표에서 결과를
            확인해 주세요.
          </Text>
        </View>
      )}
      <TouchableOpacity
        style={styles.showTimetable}
        onPress={onShowTimetable}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="시간표에서 보기"
      >
        <Text style={styles.discardText}>시간표에서 보기</Text>
      </TouchableOpacity>
    </View>
  );
}

interface ChatbotWindowProps {
  visible: boolean;
  onClose: () => void;
  planId: string | null;
  /** 지금 일정. 제안이 무엇을 바꾸는지 여기에 맞대어 본다. */
  days?: Day[];
  /** 보고 있는 일차. 권하는 말에 쓴다. */
  dayNumber?: number;
  /** 반영이 끝나면 시간표를 다시 받아 와야 한다. */
  onApplied?: () => void;
  /** 추천 카드를 누르면 그 장소가 어떤 곳인지 보여 준다. */
  onShowPlace?: (place: ChatbotPlace) => void;
  /** 반영한 날의 시간표로 옮긴다. */
  onShowDay?: (dayNumber: number) => void;
}

const NO_DAYS: Day[] = [];

/**
 * AI 여행 도우미.
 *
 * 웹 ChatBot과 같은 떠 있는 창이다 - 화면을 덮지 않으므로 창 옆으로 시간표가
 * 계속 보이고, 제안과 실제 일정을 같이 놓고 볼 수 있다. 닫기는 편집 화면의
 * 진입 단추가 맡는다(웹과 같은 토글).
 *
 * 제안은 받자마자 저장하지 않는다. 같이 편집하는 사람의 화면도 함께 바뀌므로,
 * 무엇이 바뀌는지 먼저 보여 주고 반영을 눌러야 서버로 보낸다.
 */
export default function ChatbotWindow({
  visible,
  onClose,
  planId,
  days = NO_DAYS,
  dayNumber = 1,
  onApplied,
  onShowPlace,
  onShowDay,
}: ChatbotWindowProps) {
  const canUse = !!planId && planId !== '-1' && planId !== '0';

  const [messages, setMessages] = useState<Message[]>(() => [welcomeMessage()]);
  const [input, setInput] = useState('');
  const [isSending, setSending] = useState(false);
  const [isApplying, setApplying] = useState(false);
  const [shownPlaces, setShownPlaces] = useState<ChatbotPlace[]>([]);
  const [recentMessages, setRecentMessages] = useState<string[]>([]);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const insets = useSafeAreaInsets();
  // 안드로이드의 measureInWindow는 상태 표시줄을 뺀 자리에서 잰다. 자판 위치는
  // 화면 맨 위에서 재므로 그만큼 더해야 같은 기준이 된다.
  const measureTopRef = useRef(0);
  measureTopRef.current = Platform.OS === 'android' ? insets.top : 0;
  const keyboardHeightRef = useRef(0);
  keyboardHeightRef.current = keyboardHeight;
  const windowRef = useRef<View>(null);
  const scrollRef = useRef<ScrollView>(null);
  /** 접힌 제안을 펼칠 때는 읽던 자리를 지킨다. */
  const keepScrollRef = useRef(false);
  const requestRef = useRef<AbortController | null>(null);
  const daysRef = useRef(days);
  daysRef.current = days;

  /** 다른 일정으로 옮겨 갈 때만 비운다. 손으로 비우는 자리는 두지 않는다. */
  const reset = useCallback(() => {
    setMessages([welcomeMessage()]);
    setInput('');
    setShownPlaces([]);
    setRecentMessages([]);
    setApplyError(null);
    setSending(false);
  }, []);

  // 다른 일정을 열면 앞의 대화는 그 일정 이야기라 이어 붙이면 안 된다.
  useEffect(() => {
    reset();
    // 기다리던 답은 앞의 일정 이야기라 새 대화에 붙이지 않는다.
    return () => {
      requestRef.current?.abort();
      requestRef.current = null;
    };
  }, [planId, reset]);

  // 창은 화면을 덮지 않으므로 뒤로가기가 편집 화면까지 닿는다. 열려 있는 동안은
  // 창부터 닫는다 - 뒤로가기를 눌러 화면이 통째로 빠지면 대화가 사라진다.
  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  // 자판이 떠도 화면이 줄지 않는 기기가 있다(안드로이드 15부터, iOS).
  // 자판에 실제로 덮인 만큼만 창 바닥을 올려, 화면이 줄어든 기기에서는 그대로 둔다.
  useEffect(() => {
    const isIos = Platform.OS === 'ios';
    // 자판이 없을 때 창 바닥이 놓이는 자리. 열려 있는 동안 높이만 바뀔 때 쓴다.
    let restingBottom: number | null = null;
    const avoid = (keyboardTop: number) => {
      if (restingBottom === null) return;
      const covered = restingBottom - keyboardTop;
      setKeyboardHeight(covered > 0 ? covered + WINDOW_BOTTOM : 0);
    };
    const show = Keyboard.addListener(
      isIos ? 'keyboardWillShow' : 'keyboardDidShow',
      event =>
        windowRef.current?.measureInWindow((_x, y, _width, height) => {
          restingBottom =
            measureTopRef.current + y + height + keyboardHeightRef.current;
          avoid(event.endCoordinates.screenY);
        }),
    );
    const resize = addKeyboardResizeListener(avoid);
    const hide = Keyboard.addListener(
      isIos ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        restingBottom = null;
        setKeyboardHeight(0);
      },
    );
    return () => {
      show.remove();
      resize.remove();
      hide.remove();
    };
  }, []);

  // 창이 짧아지면 마지막 말이 가려지므로 끝으로 내린다.
  useEffect(() => {
    if (keyboardHeight > 0) scrollRef.current?.scrollToEnd({ animated: true });
  }, [keyboardHeight]);

  const appendBot = useCallback(
    (text: string, places?: ChatbotPlace[], plan?: ChatbotPlan | null) => {
      setApplyError(null);
      setMessages(current => [
        // 새 제안이 오면 앞의 제안은 더 이상 누를 것이 아니다. 지우지 않고
        // 무엇에 이어졌는지만 적어 그대로 남긴다.
        ...current.map(message =>
          plan && message.planState === 'pending'
            ? {
                ...message,
                planState: 'superseded' as PlanState,
                settledDiff: diffChatbotPlan(daysRef.current, message.plan!),
              }
            : message,
        ),
        {
          id: nextMessageId(),
          role: 'assistant',
          text,
          places: places?.length ? places : undefined,
          plan: plan ?? undefined,
          planState: plan ? ('pending' as PlanState) : undefined,
        },
      ]);
    },
    [],
  );

  /** 지금 누를 수 있는 제안. 대화에 남은 것 중 아직 처지가 정해지지 않은 마지막 것. */
  const pendingEntry = [...messages]
    .reverse()
    .find(message => !!message.plan && message.planState === 'pending');
  const pendingPlan = pendingEntry?.plan ?? null;

  /** 그 제안의 처지를 바꿔 대화에 남긴다. */
  const settlePlan = useCallback(
    (id: string, state: PlanState, diff: PlanDiff, conflict = false) => {
      setMessages(current =>
        current.map(message =>
          message.id === id
            ? { ...message, planState: state, settledDiff: diff, conflict }
            : message,
        ),
      );
    },
    [],
  );

  const request = useCallback(
    async (message: string) => {
      if (!planId) return;
      const controller = new AbortController();
      requestRef.current = controller;
      setSending(true);
      try {
        const reply = await askChatbot(
          planId,
          {
            message,
            pendingContext: pendingPlan,
            shownPlaces,
            recentMessages,
          },
          controller.signal,
        );
        if (controller.signal.aborted) return;
        const places = Array.isArray(reply.shownPlaces)
          ? reply.shownPlaces
          : [];
        appendBot(
          reply.userMessage ||
            '요청을 확인했어요. 원하는 내용을 조금 더 자세히 알려 주세요.',
          places,
          reply.plan,
        );
        setShownPlaces(places);
        setRecentMessages(current =>
          [...current, message.slice(0, 500)].slice(-3),
        );
      } catch (error) {
        if (controller.signal.aborted) return;
        // 편집 권한이 없으면 다시 보내도 같은 답이 온다.
        const canRetry =
          (error as { response?: { status?: number } })?.response?.status !==
          403;
        // error를 아래 함수 안에서 읽으면 안드로이드에서 '없는 이름' 오류로 앱이 멈춘다.
        const text = getChatbotErrorMessage(error, 'chat');
        setMessages(current => [
          ...current,
          {
            id: nextMessageId(),
            role: 'assistant',
            text,
            retryText: canRetry ? message : undefined,
          },
        ]);
      } finally {
        if (requestRef.current === controller) {
          requestRef.current = null;
          setSending(false);
        }
      }
    },
    [appendBot, pendingPlan, planId, recentMessages, shownPlaces],
  );

  const send = useCallback(
    async (override?: string) => {
      const message = (override ?? input).trim();
      if (!message || isSending || isApplying || !canUse) return;

      setMessages(current => [
        ...current,
        { id: nextMessageId(), role: 'user', text: message },
      ]);
      if (override === undefined) setInput('');
      await request(message);
    },
    [canUse, input, isApplying, isSending, request],
  );

  /** 답을 받지 못한 말을 다시 보낸다. 실패했다는 말은 걷어 낸다. */
  const retry = async (failed: Message) => {
    if (!failed.retryText || isSending || isApplying) return;
    setMessages(current => current.filter(({ id }) => id !== failed.id));
    await request(failed.retryText);
  };

  /** 기다리기를 그만두고, 보낸 말은 고쳐 보낼 수 있게 입력칸으로 되돌린다. */
  const stop = () => {
    requestRef.current?.abort();
    requestRef.current = null;
    setSending(false);
    const last = messages[messages.length - 1];
    if (last?.role !== 'user') return;
    setMessages(messages.slice(0, -1));
    setInput(current => current || last.text);
  };

  const setSettledDiff = (id: string, settledDiff?: PlanDiff) =>
    setMessages(current =>
      current.map(message =>
        message.id === id ? { ...message, settledDiff } : message,
      ),
    );

  const apply = async () => {
    if (!pendingEntry?.plan || isApplying || isSending || !canUse || !planId)
      return;

    const diff = diffChatbotPlan(days, pendingEntry.plan);
    // 응답보다 바뀐 일정이 먼저 도착할 수 있다. 그 사이 '지금 일정과 같다'고
    // 보이지 않게 누른 순간의 차이를 붙잡아 둔다.
    setSettledDiff(pendingEntry.id, diff);
    setApplyError(null);
    setApplying(true);
    try {
      const result = await applyChatbotPlan(planId, pendingEntry.plan);
      settlePlan(pendingEntry.id, 'applied', diff, !!result.conflictDetected);
      setShownPlaces([]);
      onApplied?.();
    } catch (error) {
      setSettledDiff(pendingEntry.id, undefined);
      setApplyError(getChatbotErrorMessage(error, 'apply'));
    } finally {
      setApplying(false);
    }
  };

  const discard = () => {
    if (!pendingEntry?.plan) return;
    settlePlan(
      pendingEntry.id,
      'discarded',
      diffChatbotPlan(days, pendingEntry.plan),
    );
    setApplyError(null);
    setShownPlaces([]);
  };

  const showTimetable = (diff: PlanDiff) => {
    if (diff.days.length > 0) onShowDay?.(diff.days[0].dayNumber);
    onClose();
  };

  const keepScroll = () => {
    keepScrollRef.current = true;
  };

  const renderPlan = (message: Message) => {
    if (!message.plan) return null;
    const diff = message.settledDiff ?? diffChatbotPlan(days, message.plan);
    if (message.planState === 'applied') {
      return (
        <AppliedPlan
          diff={diff}
          conflict={!!message.conflict}
          isLatest={message.id === lastAppliedId}
          onShowTimetable={() => showTimetable(diff)}
        />
      );
    }
    // 고쳐 달라고 한 동안에는 이 제안을 반영할 수 없으므로 접어 둔다.
    if (message.planState === 'pending' && !isSending) {
      return (
        <PendingPlan
          diff={diff}
          isApplying={isApplying}
          error={applyError}
          onApply={() => void apply()}
          onDiscard={discard}
          onShowPlace={onShowPlace}
        />
      );
    }
    return (
      <FoldedPlan
        title={message.planState === 'discarded' ? '취소한 제안' : '이전 제안'}
        diff={diff}
        onToggle={keepScroll}
        onShowPlace={onShowPlace}
      />
    );
  };

  if (!visible) return null;

  const lastAppliedId = [...messages]
    .reverse()
    .find(message => message.planState === 'applied')?.id;
  const isBusy = isSending || isApplying;
  const canSend = canUse && !!input.trim() && !isBusy;
  const bottom = WINDOW_BOTTOM + keyboardHeight;

  return (
    <View
      ref={windowRef}
      testID="chatbot-window"
      style={[styles.window, { top: WINDOW_TOP, bottom }]}
    >
      <View style={styles.head}>
        {/* 웹은 진입 단추만으로 여닫지만, 앱은 그 단추가 추천 장소 시트를
            올리면 가려진다. 닫을 자리가 사라지지 않게 여기에도 둔다. */}
        <TouchableOpacity
          style={styles.headClose}
          onPress={onClose}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="AI 여행 도우미 닫기"
          hitSlop={6}
        >
          <X size={normalize(22)} color={COLORS.textLabel} />
        </TouchableOpacity>
      </View>

      {!canUse ? (
        <View style={styles.scroll}>
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>
              저장된 일정에서 사용할 수 있어요
            </Text>
            <Text style={styles.emptyBody}>
              일정을 먼저 저장한 뒤 AI에게 장소 추천과 일정 수정을 요청해
              보세요.
            </Text>
          </View>
        </View>
      ) : (
        <EdgeScrollView
          ref={scrollRef}
          frameStyle={styles.scroll}
          hideBottomEdge
          contentContainerStyle={styles.body}
          onContentSizeChange={() => {
            if (keepScrollRef.current) {
              keepScrollRef.current = false;
              return;
            }
            scrollRef.current?.scrollToEnd({ animated: true });
          }}
          keyboardShouldPersistTaps="handled"
        >
          {messages.map((message, messageIndex) => {
            const mine = message.role === 'user';
            const segments = toSegments(message.text, message.places);
            return (
              <React.Fragment key={message.id}>
                <View style={[styles.row, mine && styles.rowMine]}>
                  <View
                    style={[
                      styles.bubble,
                      mine ? styles.bubbleMine : styles.bubbleBot,
                      !!message.places && styles.bubbleWide,
                    ]}
                  >
                    {/* 이름이 나온 줄 바로 아래에 그 카드를 세운다. 이름만
                    늘어놓으면 어떤 곳인지 그려지지 않고, 카드를 말끝에 몰아
                    세우면 몇 번째로 권한 곳인지가 끊긴다. */}
                    {segments.map((segment, index) =>
                      segment.kind === 'text' ? (
                        <Text
                          key={segment.key}
                          style={[
                            styles.bubbleText,
                            mine && styles.bubbleTextMine,
                            index > 0 && styles.bubbleTextAfterCard,
                          ]}
                        >
                          {withBold(segment.text, segment.key, mine)}
                        </Text>
                      ) : (
                        <View key={segment.key} style={styles.placeCard}>
                          <View style={styles.placeRow}>
                            <PlaceThumb uri={segment.place.thumbnailUrl} />
                            <View style={styles.placeBody}>
                              <Text style={styles.placeCategory}>
                                {CATEGORY_LABELS[
                                  segment.place.category ?? ''
                                ] ??
                                  segment.place.category ??
                                  '여행 장소'}
                              </Text>
                              <Text style={styles.placeTitle} numberOfLines={1}>
                                {segment.place.title}
                              </Text>
                              <Text
                                style={styles.placeAddressText}
                                numberOfLines={1}
                              >
                                {segment.place.addr1?.trim() ||
                                  '주소 정보 없음'}
                              </Text>
                            </View>
                            {!!onShowPlace && !!segment.place.contentId && (
                              <TouchableOpacity
                                style={styles.info}
                                onPress={() => onShowPlace(segment.place)}
                                activeOpacity={0.7}
                                accessibilityRole="button"
                                accessibilityLabel={`${
                                  segment.place.title ?? '장소'
                                } 상세 정보 보기`}
                              >
                                <Info
                                  size={normalize(19)}
                                  color={COLORS.textLabel}
                                />
                              </TouchableOpacity>
                            )}
                          </View>
                          {!!segment.place.title && (
                            <TouchableOpacity
                              style={styles.placeAdd}
                              onPress={() =>
                                void send(
                                  `${segment.place.title} 일정에 넣어 줘`,
                                )
                              }
                              disabled={isBusy}
                              activeOpacity={0.7}
                              accessibilityRole="button"
                              accessibilityLabel={`${segment.place.title} 일정에 넣어 줘`}
                              accessibilityState={{ disabled: isBusy }}
                            >
                              <Text style={styles.placeAddText}>
                                일정에 넣어 줘
                              </Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      ),
                    )}
                  </View>
                </View>
                {renderPlan(message)}
                {!!message.retryText &&
                  messageIndex === messages.length - 1 && (
                    <TouchableOpacity
                      style={styles.outline}
                      onPress={() => void retry(message)}
                      activeOpacity={0.7}
                      accessibilityRole="button"
                      accessibilityLabel="다시 시도"
                    >
                      <Text style={styles.outlineText}>다시 시도</Text>
                    </TouchableOpacity>
                  )}
              </React.Fragment>
            );
          })}

          {/* 말을 적기 시작하면 치운다. 지우면 다시 나온다. */}
          {messages.length === 1 &&
            !input.trim() &&
            quickPrompts(dayNumber).map(prompt => (
              <TouchableOpacity
                key={prompt}
                style={styles.prompt}
                onPress={() => void send(prompt)}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={prompt}
              >
                <Text style={styles.promptText} numberOfLines={1}>
                  {prompt}
                </Text>
                <ChevronRight
                  size={normalize(14)}
                  color={COLORS.textTertiary}
                />
              </TouchableOpacity>
            ))}

          {isSending && (
            <>
              <View style={styles.pending}>
                <View style={styles.pendingLine}>
                  <Spinner color={COLORS.primary} />
                  <Text style={styles.pendingText}>일정을 살펴보고 있어요</Text>
                </View>
                <Text style={styles.pendingSub}>최대 40초 정도 걸려요.</Text>
              </View>
              <TouchableOpacity
                style={styles.outline}
                onPress={stop}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="그만두기"
              >
                <Text style={styles.outlineText}>그만두기</Text>
              </TouchableOpacity>
            </>
          )}
        </EdgeScrollView>
      )}

      {canUse && (
        <View style={styles.foot}>
          <View style={styles.footLine} />
          <View style={styles.composer}>
            <TextInput
              style={styles.input}
              value={input}
              onChangeText={setInput}
              placeholder={
                pendingPlan
                  ? '더 바꿀 점을 말해 주세요'
                  : keepWords('원하는 일정이나 장소를 말해 주세요')
              }
              placeholderTextColor={COLORS.textTertiary}
              editable={!isBusy}
              multiline
              maxLength={CHATBOT_MESSAGE_MAX_LENGTH}
              accessibilityLabel="AI 도우미에게 보낼 말"
            />
            <TouchableOpacity
              style={[styles.send, !canSend && styles.sendOff]}
              onPress={() => void send()}
              disabled={!canSend}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="메시지 보내기"
              accessibilityState={{ disabled: !canSend }}
            >
              <Send
                size={normalize(19)}
                color={canSend ? COLORS.white : COLORS.textMuted}
              />
            </TouchableOpacity>
          </View>
          <Text style={styles.disclaimer}>
            AI 제안은 반영 전 미리 확인해 주세요.
          </Text>
        </View>
      )}
    </View>
  );
}
