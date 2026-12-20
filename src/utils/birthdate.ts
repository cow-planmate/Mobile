export const toKoreanAge = (birthdate?: string | null): number | null => {
  if (!birthdate) return null;

  const [y, m, d] = birthdate.split('-').map(Number);
  if (!y || !m || !d) return null;

  const today = new Date();
  let age = today.getFullYear() - y;

  const monthDiff = today.getMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < d)) {
    age -= 1;
  }

  return age >= 0 ? age : null;
};

export const formatBirthdate = (birthdate?: string | null): string => {
  if (!birthdate) return '미설정';
  const [y, m, d] = birthdate.split('-');
  if (!y || !m || !d) return '미설정';
  return `${y}. ${m}. ${d}.`;
};

export const toBirthdateString = (date: Date): string => {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

export const parseBirthdate = (birthdate?: string | null): Date => {
  if (birthdate) {
    const [y, m, d] = birthdate.split('-').map(Number);
    if (y && m && d) return new Date(y, m - 1, d);
  }
  const fallback = new Date();
  fallback.setFullYear(fallback.getFullYear() - 20);
  return fallback;
};

/** 입력한 글자에서 숫자만 뽑아 `2000.05.15` 모양으로 만든다. 점은 자동으로 넣는다. */
export const formatBirthdateInput = (raw: string): string => {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  const year = digits.slice(0, 4);
  const month = digits.slice(4, 6);
  const day = digits.slice(6, 8);
  return [year, month, day].filter(Boolean).join('.');
};

/** 입력 글자가 8자리 숫자면 `2000-05-15`로, 덜 쓴 상태면 빈 문자열로 돌려준다. */
export const birthdateFromInput = (text: string): string => {
  const digits = text.replace(/\D/g, '');
  if (digits.length !== 8) return '';
  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}`;
};

/** 실제로 있는 날짜인지 본다(2월 30일 같은 날짜를 걸러낸다). */
export const isValidBirthdate = (birthdate: string): boolean => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthdate);
  if (!match) return false;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(y, m - 1, d);
  return (
    y >= 1900 &&
    date.getFullYear() === y &&
    date.getMonth() === m - 1 &&
    date.getDate() === d
  );
};
