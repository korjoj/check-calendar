// 화면과 무관한 순수 데이터/날짜 로직

export type Day = { checked?: true; memo?: string };
export type Calendar = { id: string; name: string; color: string; days: Record<string, Day> };
export type AppData = { version: 1; selectedId: string | null; calendars: Calendar[] };
export type Month = { year: number; month: number }; // month: 0~11

export const EMPTY: AppData = { version: 1, selectedId: null, calendars: [] };
export const COLORS = ['#F0776C', '#F0A03C', '#4DB380', '#35AEB8', '#5B8DEF', '#9A7BE8', '#E878A8'];
export const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const pad = (n: number) => String(n).padStart(2, '0');

export const dateKey = (year: number, month: number, day: number) =>
  `${year}-${pad(month + 1)}-${pad(day)}`;

export const keyOf = (d: Date) => dateKey(d.getFullYear(), d.getMonth(), d.getDate());

export function dateLabel(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return `${m}월 ${d}일 ${WEEKDAYS[new Date(y, m - 1, d).getDay()]}요일`;
}

export function shiftMonth({ year, month }: Month, by: number): Month {
  const d = new Date(year, month + by, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}

/** 일요일부터 시작하는 주 단위 배열. 해당 월이 아닌 칸은 null */
export function monthWeeks({ year, month }: Month): (number | null)[][] {
  const first = new Date(year, month, 1).getDay();
  const count = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: Math.ceil((first + count) / 7) }, (_, w) =>
    Array.from({ length: 7 }, (_, i) => {
      const day = w * 7 + i - first + 1;
      return day >= 1 && day <= count ? day : null;
    }),
  );
}

function setDay(data: AppData, id: string, key: string, change: (day: Day) => Day): AppData {
  return {
    ...data,
    calendars: data.calendars.map((c) => {
      if (c.id !== id) return c;
      const next = change(c.days[key] ?? {});
      const days = { ...c.days };
      if (next.checked || next.memo) days[key] = next;
      else delete days[key];
      return { ...c, days };
    }),
  };
}

export const toggleCheck = (data: AppData, id: string, key: string) =>
  setDay(data, id, key, ({ checked, ...rest }) => (checked ? rest : { ...rest, checked: true }));

export const setMemo = (data: AppData, id: string, key: string, text: string) =>
  setDay(data, id, key, ({ memo: _old, ...rest }) => {
    const memo = text.trim();
    return memo ? { ...rest, memo } : rest;
  });

export const addCalendar = (data: AppData, id: string, name: string, color: string): AppData => ({
  ...data,
  selectedId: id,
  calendars: [...data.calendars, { id, name, color, days: {} }],
});

export const editCalendar = (data: AppData, id: string, name: string, color: string): AppData => ({
  ...data,
  calendars: data.calendars.map((c) => (c.id === id ? { ...c, name, color } : c)),
});

export function removeCalendar(data: AppData, id: string): AppData {
  const index = data.calendars.findIndex((c) => c.id === id);
  const calendars = data.calendars.filter((c) => c.id !== id);
  if (data.selectedId !== id) return { ...data, calendars };
  const next = calendars[Math.min(index, calendars.length - 1)];
  return { ...data, calendars, selectedId: next?.id ?? null };
}

/** 저장된 문자열을 읽는다. 형식이 맞지 않으면 예외를 던진다 */
export function parseData(raw: string | null): AppData {
  if (raw === null) return EMPTY;
  const data = JSON.parse(raw);
  const valid =
    data?.version === 1 &&
    Array.isArray(data.calendars) &&
    data.calendars.every(
      (c: any) => typeof c?.id === 'string' && typeof c.name === 'string' && c.days && typeof c.days === 'object',
    );
  if (!valid) throw new Error('저장된 데이터 형식이 올바르지 않습니다');
  return data;
}
