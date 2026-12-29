import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as c from './calendar.ts';

const base = c.addCalendar(c.EMPTY, 'a', '점심산책', c.COLORS[0]);
const K = '2026-12-29';

test('월 달력 배치', () => {
  const dec = c.monthWeeks({ year: 2026, month: 11 }); // 12월 1일 = 화요일
  assert.deepEqual(dec[0], [null, null, 1, 2, 3, 4, 5]);
  assert.equal(dec.flat().filter(Boolean).length, 31);
  assert.equal(c.monthWeeks({ year: 2026, month: 1 }).length, 4); // 정확히 4주
  assert.equal(c.monthWeeks({ year: 2028, month: 1 }).flat().filter(Boolean).length, 29);
});

test('월 이동은 연도를 넘어간다', () => {
  assert.deepEqual(c.shiftMonth({ year: 2026, month: 11 }, 1), { year: 2027, month: 0 });
  assert.deepEqual(c.shiftMonth({ year: 2026, month: 0 }, -1), { year: 2025, month: 11 });
});

test('날짜 표기', () => {
  assert.equal(c.keyOf(new Date(2026, 0, 5)), '2026-01-05');
  assert.equal(c.dateLabel(K), '12월 29일 화요일');
});

test('체크를 껐다 켜도 메모는 유지된다', () => {
  let d = c.setMemo(c.toggleCheck(base, 'a', K), 'a', K, '  공원 한 바퀴 ');
  assert.deepEqual(d.calendars[0].days[K], { checked: true, memo: '공원 한 바퀴' });
  d = c.toggleCheck(d, 'a', K);
  assert.deepEqual(d.calendars[0].days[K], { memo: '공원 한 바퀴' });
  d = c.setMemo(d, 'a', K, '   ');
  assert.deepEqual(d.calendars[0].days, {});
});

test('캘린더끼리 기록이 섞이지 않는다', () => {
  const d = c.toggleCheck(c.addCalendar(base, 'b', '물 마시기', c.COLORS[1]), 'b', K);
  assert.deepEqual(d.calendars[0].days, {});
  assert.deepEqual(d.calendars[1].days[K], { checked: true });
});

test('이름을 바꿔도 기록은 유지되고, 삭제하면 이웃이 선택된다', () => {
  let d = c.toggleCheck(c.addCalendar(base, 'b', 'B', c.COLORS[1]), 'b', K);
  d = c.editCalendar(d, 'b', 'B2', c.COLORS[2]);
  assert.equal(d.calendars[1].name, 'B2');
  assert.ok(d.calendars[1].days[K]);
  d = c.removeCalendar(d, 'b');
  assert.equal(d.selectedId, 'a');
  assert.equal(c.removeCalendar(d, 'a').selectedId, null);
});

test('저장 데이터 읽기', () => {
  assert.deepEqual(c.parseData(null), c.EMPTY);
  assert.deepEqual(c.parseData(JSON.stringify(base)), base);
  assert.throws(() => c.parseData('{깨짐'));
  assert.throws(() => c.parseData('{"version":1}'));
});
