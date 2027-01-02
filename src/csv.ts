// 백업 파일(CSV) 만들기와 읽기
import { type AppData, type Calendar, COLORS, dateKey } from './calendar.ts';

const HEADER = ['캘린더', '날짜', '체크', '메모', '색상'];
const CHECKED = ['O', 'Y', 'YES', 'TRUE', '1', 'V', '✓', '✔'];
const UNCHECKED = ['', 'X', 'N', 'NO', 'FALSE', '0'];

const quote = (value: string) => (/[",\r\n]|^\s|\s$/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

export function toCsv(data: AppData): string {
  const rows = [HEADER];
  const used = new Set<string>();
  for (const calendar of data.calendars) {
    // 파일에서는 이름으로 캘린더를 구분하므로 같은 이름이 있으면 번호를 붙인다
    let name = calendar.name;
    for (let n = 2; used.has(name) || (n > 2 && data.calendars.some((c) => c.name === name)); n++) {
      name = `${calendar.name} (${n})`;
    }
    used.add(name);
    const keys = Object.keys(calendar.days).sort();
    // 기록이 없는 캘린더도 이름과 색은 남긴다
    if (!keys.length) rows.push([name, '', '', '', calendar.color]);
    for (const key of keys) {
      const { checked, memo } = calendar.days[key];
      rows.push([name, key, checked ? 'O' : '', memo ?? '', calendar.color]);
    }
  }
  // 맨 앞의 BOM은 엑셀에서 한글이 깨지지 않게 한다
  return '\uFEFF' + rows.map((row) => row.map(quote).join(',')).join('\r\n') + '\r\n';
}

type Row = { line: number; cells: string[] };

function parseRows(text: string, separator: string): Row[] {
  const rows: Row[] = [];
  let cells: string[] = [];
  let cell = '';
  let quoted = false;
  let line = 1;
  let start = 1;
  const endRow = () => {
    cells.push(cell);
    if (cells.some((c) => c.trim())) rows.push({ line: start, cells });
    cells = [];
    cell = '';
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\n') line++;
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (text[i + 1] === '"') cell += text[++i];
      else quoted = false;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === separator) {
      cells.push(cell);
      cell = '';
    } else if (ch === '\n') {
      endRow();
      start = line;
    } else cell += ch;
  }
  if (quoted) throw new Error(`${start}번째 줄의 따옴표가 닫히지 않았습니다.`);
  endRow();
  return rows;
}

/** 엑셀이 바꿔 저장하는 2026/1/5, 2026. 1. 5. 같은 표기도 읽는다 */
function parseDate(text: string): string | null {
  const m = text.match(/^(\d{4})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{1,2})\.?$/);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]) - 1, Number(m[3])];
  const date = new Date(y, mo, d);
  return date.getMonth() === mo && date.getDate() === d ? dateKey(y, mo, d) : null;
}

/** 하나라도 이상한 줄이 있으면 아무것도 바꾸지 않도록 예외를 던진다 */
export function fromCsv(input: string): AppData {
  const text = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const firstLine = text.split('\n', 1)[0];
  const separator = [',', '\t', ';'].find((s) => firstLine.includes(s)) ?? ',';
  const [header, ...rows] = parseRows(text, separator);
  const names = header?.cells.map((c) => c.trim()) ?? [];
  const [nameAt, dateAt, checkAt, memoAt, colorAt] = HEADER.map((h) => names.indexOf(h));
  if (nameAt < 0 || dateAt < 0 || checkAt < 0 || memoAt < 0) {
    throw new Error('체크 캘린더의 백업 파일이 아닙니다. 첫 줄에 캘린더, 날짜, 체크, 메모 항목이 있어야 합니다.');
  }

  const calendars = new Map<string, Calendar>();
  const stamp = Date.now();
  for (const { line, cells } of rows) {
    const at = (index: number) => (cells[index] ?? '').trim();
    const fail = (reason: string) => new Error(`${line}번째 줄: ${reason}`);

    const name = at(nameAt);
    if (!name) throw fail('캘린더 이름이 없습니다.');
    let calendar = calendars.get(name);
    if (!calendar) {
      const color = at(colorAt).toUpperCase();
      calendar = {
        id: `${stamp}-${calendars.size}`,
        name,
        color: /^#[0-9A-F]{6}$/.test(color) ? color : COLORS[calendars.size % COLORS.length],
        days: {},
      };
      calendars.set(name, calendar);
    }

    const mark = at(checkAt).toUpperCase();
    const checked = CHECKED.includes(mark);
    if (!checked && !UNCHECKED.includes(mark)) throw fail(`체크 칸의 '${at(checkAt)}'은(는) 알 수 없는 값입니다. O 또는 빈칸으로 적어 주세요.`);
    const memo = at(memoAt);

    if (!at(dateAt)) {
      if (checked || memo) throw fail('날짜가 없습니다.');
      continue;
    }
    const key = parseDate(at(dateAt));
    if (!key) throw fail(`날짜 '${at(dateAt)}'을(를) 읽을 수 없습니다. 2026-01-05처럼 적어 주세요.`);
    if (calendar.days[key]) throw fail(`'${name}'의 ${key} 기록이 두 번 나옵니다.`);
    if (checked || memo) calendar.days[key] = { ...(checked && { checked }), ...(memo && { memo }) };
  }

  if (!calendars.size) throw new Error('파일에 복원할 기록이 없습니다.');
  const list = [...calendars.values()];
  return { version: 1, selectedId: list[0].id, calendars: list };
}

/** 엑셀에서 저장하면 UTF-8이 아닌 한글 인코딩(EUC-KR)일 수 있다 */
export function decodeCsv(bytes: Uint8Array): string {
  for (const encoding of ['utf-8', 'euc-kr']) {
    try {
      const text = new TextDecoder(encoding, { fatal: true }).decode(bytes);
      if (!text.includes('\uFFFD')) return text;
    } catch {
      // 다음 인코딩으로 시도
    }
  }
  throw new Error('파일의 글자를 읽을 수 없습니다. 엑셀에서 저장할 때 "CSV UTF-8(쉼표로 분리)" 형식을 선택해 주세요.');
}

export function summarize(data: AppData) {
  const days = data.calendars.flatMap((c) => Object.values(c.days));
  return {
    calendars: data.calendars.length,
    checks: days.filter((d) => d.checked).length,
    memos: days.filter((d) => d.memo).length,
  };
}
