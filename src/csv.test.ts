import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AppData } from './calendar.ts';
import { decodeCsv, fromCsv, summarize, toCsv } from './csv.ts';

const data: AppData = {
  version: 1,
  selectedId: 'b',
  calendars: [
    {
      id: 'a',
      name: '점심산책',
      color: '#F0776C',
      days: {
        '2026-12-30': { memo: '비, "많이" 옴\n우산 챙기기' },
        '2026-12-29': { checked: true, memo: '공원 한 바퀴 🌳' },
        '2027-01-02': { checked: true },
      },
    },
    { id: 'b', name: '물, 마시기', color: '#4DB380', days: {} },
  ],
};
const strip = (d: AppData) => d.calendars.map(({ id, ...rest }) => rest);
const H = '캘린더,날짜,체크,메모,색상\n';

test('백업한 뒤 복원하면 그대로 돌아온다', () => {
  assert.deepEqual(strip(fromCsv(toCsv(data))), strip(data));
  assert.deepEqual(summarize(data), { calendars: 2, checks: 2, memos: 2 });
});

test('사람이 읽을 수 있는 모양이고 날짜순이다', () => {
  const lines = toCsv(data).split('\r\n');
  assert.equal(lines[0], '\uFEFF캘린더,날짜,체크,메모,색상');
  assert.equal(lines[1], '점심산책,2026-12-29,O,공원 한 바퀴 🌳,#F0776C');
});

test('이름이 같은 캘린더도 합쳐지지 않는다', () => {
  const day = (k: string) => ({ [k]: { checked: true as const } });
  const same: AppData = {
    version: 1,
    selectedId: null,
    calendars: [
      { id: '1', name: 'A', color: '#111111', days: day('2026-01-01') },
      { id: '2', name: 'A', color: '#222222', days: day('2026-01-01') },
      { id: '3', name: 'A (2)', color: '#333333', days: day('2026-01-01') },
    ],
  };
  const back = fromCsv(toCsv(same));
  assert.equal(back.calendars.length, 3);
  assert.equal(new Set(back.calendars.map((c) => c.name)).size, 3);
  assert.deepEqual(back.calendars.map((c) => c.color), ['#111111', '#222222', '#333333']);
});

test('엑셀에서 고쳐 저장한 파일도 읽는다', () => {
  const back = fromCsv('메모\t캘린더\t날짜\t체크\r\n좋음\t산책\t2026/1/5\to\r\n\t산책\t2026. 1. 6.\tTRUE\r\n\t\t\t\r\n');
  assert.deepEqual(back.calendars[0].days, {
    '2026-01-05': { checked: true, memo: '좋음' },
    '2026-01-06': { checked: true },
  });
  // '산책'의 EUC-KR 바이트
  assert.equal(decodeCsv(new Uint8Array([0xbb, 0xea, 0xc3, 0xa5])), '산책');
  assert.equal(decodeCsv(new TextEncoder().encode('산책')), '산책');
});

test('잘못된 파일은 이유와 줄 번호를 알려 준다', () => {
  assert.throws(() => fromCsv(''), /백업 파일이 아닙니다/);
  assert.throws(() => fromCsv('이름,나이\n홍길동,3'), /백업 파일이 아닙니다/);
  assert.throws(() => fromCsv(H), /복원할 기록이 없습니다/);
  assert.throws(() => fromCsv(H + '산책,2026-02-30,O,,'), /2번째 줄: 날짜/);
  assert.throws(() => fromCsv(H + '산책,2026-02-01,O,"a\nb",\n산책,2026-02-02,글쎄,,'), /4번째 줄: 체크/);
  assert.throws(() => fromCsv(H + '산책,2026-02-01,O,,\n산책,2026-2-1,,,'), /두 번/);
  assert.throws(() => fromCsv(H + ',2026-02-01,O,,'), /이름이 없습니다/);
  assert.throws(() => fromCsv(H + '산책,2026-02-01,O,"끝없음'), /따옴표/);
});
