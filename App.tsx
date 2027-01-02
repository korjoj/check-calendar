import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { AppState, PanResponder, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  addCalendar,
  COLORS,
  editCalendar,
  keyOf,
  type Month,
  removeCalendar,
  setMemo,
  shiftMonth,
  toggleCheck,
} from './src/calendar';
import { BackupSheet } from './src/components/BackupSheet';
import { CalendarSheet } from './src/components/CalendarSheet';
import { Icon } from './src/components/Icon';
import { MemoSheet } from './src/components/MemoSheet';
import { MonthGrid } from './src/components/MonthGrid';
import { Button } from './src/components/Sheet';
import { useTheme } from './src/theme';
import { useAppData } from './src/useAppData';

type Editing = { type: 'new' } | { type: 'edit' } | { type: 'memo'; date: string } | { type: 'backup' } | null;

const thisMonth = (): Month => {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
};

/** 앱을 켜 둔 채 날짜가 바뀌어도 오늘 표시가 맞도록 갱신한다 */
function useToday() {
  const [today, setToday] = useState(() => keyOf(new Date()));
  useEffect(() => {
    const refresh = () => setToday(keyOf(new Date()));
    const timer = setInterval(refresh, 60_000);
    const sub = AppState.addEventListener('change', refresh);
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);
  return today;
}

function Main() {
  const theme = useTheme();
  const today = useToday();
  const { data, status, saveFailed, load, update } = useAppData();
  const [month, setMonth] = useState(thisMonth);
  const [editing, setEditing] = useState<Editing>(null);

  const calendar = data.calendars.find((c) => c.id === data.selectedId) ?? data.calendars[0];
  const now = thisMonth();
  const isThisMonth = month.year === now.year && month.month === now.month;
  const close = () => setEditing(null);

  const backupLink = (
    <Pressable accessibilityRole="button" onPress={() => setEditing({ type: 'backup' })} style={styles.link}>
      <Text style={[styles.linkText, { color: theme.sub }]}>백업 · 복원</Text>
    </Pressable>
  );

  // 좌우로 밀어서 월 이동
  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 16 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
        onPanResponderTerminationRequest: () => false,
        onPanResponderRelease: (_, g) => {
          if (Math.abs(g.dx) > 50) setMonth((m) => shiftMonth(m, g.dx < 0 ? 1 : -1));
        },
      }),
    [],
  );

  if (status === 'loading') return null;

  if (status === 'error') {
    return (
      <View style={styles.center}>
        <Text style={[styles.message, { color: theme.ink }]}>저장된 기록을 불러오지 못했습니다.</Text>
        <Button label="다시 시도" color={theme.ink} textColor={theme.card} onPress={load} />
      </View>
    );
  }

  return (
    <>
      {calendar ? (
        <>
          <View style={styles.tabBar}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
              {data.calendars.map((c) => {
                const selected = c.id === calendar.id;
                return (
                  <Pressable
                    key={c.id}
                    accessibilityRole="tab"
                    aria-selected={selected}
                    onPress={() => update((d) => ({ ...d, selectedId: c.id }))}
                    style={[styles.tab, { backgroundColor: selected ? theme.ink : theme.card }]}
                  >
                    <View style={[styles.dot, { backgroundColor: c.color }]} />
                    <Text style={[styles.tabText, { color: selected ? theme.card : theme.sub }]}>{c.name}</Text>
                  </Pressable>
                );
              })}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="새 캘린더"
                onPress={() => setEditing({ type: 'new' })}
                style={[styles.add, { backgroundColor: theme.card }]}
              >
                <Icon name="plus" size={20} color={theme.sub} />
              </Pressable>
            </ScrollView>
          </View>

          <ScrollView contentContainerStyle={styles.content}>
            <View style={styles.titleRow}>
              <Text numberOfLines={1} style={[styles.title, { color: theme.ink }]}>
                {calendar.name}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="캘린더 수정"
                onPress={() => setEditing({ type: 'edit' })}
                style={styles.iconButton}
              >
                <Icon name="edit" size={20} color={theme.sub} />
              </Pressable>
            </View>

            <View style={[styles.card, { backgroundColor: theme.card }]} {...swipe.panHandlers}>
              <View style={styles.monthRow}>
                <Text style={[styles.month, { color: theme.ink }]}>
                  {month.month + 1}월 <Text style={[styles.year, { color: theme.sub }]}>{month.year}</Text>
                </Text>
                {!isThisMonth && (
                  <Pressable
                    accessibilityRole="button"
                    hitSlop={8}
                    onPress={() => setMonth(thisMonth())}
                    style={[styles.todayButton, { backgroundColor: theme.empty }]}
                  >
                    <Text style={[styles.todayText, { color: theme.ink }]}>오늘</Text>
                  </Pressable>
                )}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="이전 달"
                  onPress={() => setMonth((m) => shiftMonth(m, -1))}
                  style={styles.iconButton}
                >
                  <Icon name="left" size={22} color={theme.ink} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="다음 달"
                  onPress={() => setMonth((m) => shiftMonth(m, 1))}
                  style={styles.iconButton}
                >
                  <Icon name="right" size={22} color={theme.ink} />
                </Pressable>
              </View>
              <MonthGrid
                calendar={calendar}
                month={month}
                today={today}
                theme={theme}
                onToggle={(key) => update((d) => toggleCheck(d, calendar.id, key))}
                onMemo={(date) => setEditing({ type: 'memo', date })}
              />
            </View>
            <Text style={[styles.hint, { color: theme.sub }]}>날짜를 길게 누르면 메모를 쓸 수 있어요</Text>
            {backupLink}
          </ScrollView>
        </>
      ) : (
        <View style={styles.center}>
          <View style={[styles.emptyStamp, { backgroundColor: COLORS[0] }]}>
            <Icon name="check" size={44} color="#FFFFFF" width={3} />
          </View>
          <Text style={[styles.message, { color: theme.ink }]}>매일 체크할 캘린더를 만들어 보세요</Text>
          <Button
            label="캘린더 만들기"
            color={theme.ink}
            textColor={theme.card}
            onPress={() => setEditing({ type: 'new' })}
          />
          {backupLink}
        </View>
      )}

      {saveFailed && (
        <Text accessibilityRole="alert" style={[styles.hint, { color: theme.danger }]}>
          저장하지 못했습니다. 기기의 저장 공간을 확인해 주세요.
        </Text>
      )}

      {editing?.type === 'memo' && calendar && (
        <MemoSheet
          date={editing.date}
          memo={calendar.days[editing.date]?.memo ?? ''}
          theme={theme}
          onDone={(text) => {
            update((d) => setMemo(d, calendar.id, editing.date, text));
            close();
          }}
        />
      )}
      {editing?.type === 'backup' && (
        <BackupSheet
          data={data}
          theme={theme}
          onClose={close}
          onRestore={(restored) => {
            update(() => restored);
            close();
          }}
        />
      )}
      {(editing?.type === 'new' || editing?.type === 'edit') && (
        <CalendarSheet
          calendar={editing.type === 'edit' ? calendar : undefined}
          defaultColor={COLORS[data.calendars.length % COLORS.length]}
          theme={theme}
          onClose={close}
          onSave={(name, color) => {
            update((d) =>
              editing.type === 'edit'
                ? editCalendar(d, calendar.id, name, color)
                : addCalendar(d, `${Date.now()}`, name, color),
            );
            close();
          }}
          onDelete={() => {
            update((d) => removeCalendar(d, calendar.id));
            close();
          }}
        />
      )}
    </>
  );
}

export default function App() {
  const theme = useTheme();
  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.screen, { backgroundColor: theme.bg }]}>
        <StatusBar style={theme.dark ? 'light' : 'dark'} />
        <View style={styles.body}>
          <Main />
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center' },
  body: { flex: 1, width: '100%', maxWidth: 520 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, padding: 24 },
  message: { fontSize: 17, fontWeight: '600', textAlign: 'center' },
  emptyStamp: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center' },
  tabBar: { paddingVertical: 12 },
  tabs: { paddingHorizontal: 16, gap: 8 },
  tab: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, borderRadius: 22, paddingHorizontal: 16 },
  tabText: { fontSize: 15, fontWeight: '600' },
  dot: { width: 9, height: 9, borderRadius: 5 },
  add: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 16, paddingBottom: 24 },
  titleRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: 8, paddingVertical: 8 },
  title: { flexShrink: 1, fontSize: 28, fontWeight: '800' },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  card: { userSelect: 'none', borderRadius: 28, paddingHorizontal: 10, paddingTop: 12, paddingBottom: 12 },
  monthRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: 12, paddingBottom: 10 },
  month: { flex: 1, fontSize: 22, fontWeight: '700' },
  year: { fontSize: 15, fontWeight: '500' },
  todayButton: { borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6 },
  todayText: { fontSize: 13, fontWeight: '600' },
  hint: { textAlign: 'center', fontSize: 13, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4 },
  link: { alignSelf: 'center', minHeight: 44, paddingHorizontal: 16, justifyContent: 'center' },
  linkText: { fontSize: 14, fontWeight: '600', textDecorationLine: 'underline' },
});
