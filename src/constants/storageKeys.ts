export const ACCESS_TOKEN_RECEIVED_AT_KEY = 'accessTokenReceivedAt';

// 갱신 토큰은 이제 암호화 저장소(utils/refreshTokenStorage)에 둔다. 'refreshToken'은
// 업데이트 전에 평문으로 남은 값을 로그아웃 때 함께 치우려고 남겨 둔다.
export const AUTH_STORAGE_KEYS = [
  'user',
  'accessToken',
  'refreshToken',
  ACCESS_TOKEN_RECEIVED_AT_KEY,
];

export const LAST_LOGIN_METHOD_KEY = 'lastLoginMethod';
export const LAST_LOGIN_EMAIL_KEY = 'lastLoginEmail';

// 앱을 한 번이라도 실행했는지. 첫 실행에만 시작 화면을 조금 더 길게 보여 주려고 남긴다.
// 기기에 대한 기록이라 계정과 무관하므로 로그아웃·탈퇴 정리 대상에 넣지 않는다.
export const HAS_LAUNCHED_KEY = 'hasLaunchedBefore';

// 로그인하지 않은 사람이 기기에서 짜던 일정. 기기에 속한 기록이라 로그아웃·탈퇴 정리 대상에 넣지 않는다.
// 로그인해서 서버에 저장하거나 '버리기'를 눌렀을 때만 지운다.
export const GUEST_DRAFT_KEY = 'guestPlanDraft';

export const FCM_STORAGE_KEYS = ['fcmToken', 'lastSyncedFcmToken'];

// 알림을 받을지 이미 물었거나 꺼져 있다고 알렸는지. 기기 설정에 대한 안내라
// 계정과 무관하므로 로그아웃·탈퇴 시 정리 대상에 넣지 않는다.
export const FCM_PERMISSION_NOTICE_KEY = 'fcmPermissionNoticeShown';

// 일정 편집 화면에서 사용법을 권하는 말풍선을 치웠는지. 안내 자체는 물음표
// 단추로 언제든 다시 볼 수 있으므로 "봤는지"가 아니라 "권유를 치웠는지"만 남긴다.
// 계정이 아니라 기기에 남는다 - 로그아웃했다고 다시 권할 이유가 없다.
export const EDITOR_TUTORIAL_NUDGE_KEY = 'editorTutorialNudgeDismissed';

// 안내를 자동으로 띄우던 시절의 키. 그때 이미 다 본 사람에게 말풍선을 새로
// 들이밀지 않으려고 읽기만 하고, 새로 쓰지는 않는다.
export const EDITOR_COACHMARK_KEY = 'editorCoachmarkSeen';

// 인터넷이 끊겨 서버에 보내지 못한 일정 변경. 앱을 다시 켜면 마저 보낸다.
// 계정에 속한 내용이라 로그아웃하면 지운다.
export const UNSENT_EDITS_KEY = 'unsentPlanEdits';

// 등록하지 않은 채 쓰던 게시글과 여행기. 계정에 속한 내용이라 로그아웃하면 지운다.
export const WRITING_DRAFTS_KEY = 'writingDrafts';

export const LOGOUT_CLEARED_KEYS = [
  ...AUTH_STORAGE_KEYS,
  ...FCM_STORAGE_KEYS,
  UNSENT_EDITS_KEY,
  WRITING_DRAFTS_KEY,
];

// 탈퇴처럼 계정 흔적까지 지워야 하는 경우에만 추가로 비우는 키.
export const IDENTITY_CLEARED_KEYS = [
  LAST_LOGIN_METHOD_KEY,
  LAST_LOGIN_EMAIL_KEY,
];
