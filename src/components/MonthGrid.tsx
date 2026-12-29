import { Pressable, StyleSheet, Text, View } from 'react-native';
import { type Calendar, dateKey, dateLabel, type Month, monthWeeks, WEEKDAYS } from '../calendar';
import type { Theme } from '../theme';
import { Icon } from './Icon';

type Props = {
  calendar: Calendar;
  month: Month;
  today: string;
  theme: Theme;
  onToggle: (key: string) => void;
  onMemo: (key: string) => void;
};

export function MonthGrid({ calendar, month, today, theme, onToggle, onMemo }: Props) {
  const dayColor = (weekday: number) =>
    weekday === 0 ? theme.sunday : weekday === 6 ? theme.saturday : theme.ink;

  return (
    <View>
      <View style={styles.row}>
        {WEEKDAYS.map((name, i) => (
          <Text key={name} style={[styles.weekday, { color: i % 6 ? theme.sub : dayColor(i) }]}>
            {name}
          </Text>
        ))}
      </View>
      {monthWeeks(month).map((week, w) => (
        <View key={w} style={styles.row}>
          {week.map((day, i) => {
            if (!day) return <View key={i} style={styles.cell} />;
            const key = dateKey(month.year, month.month, day);
            const { checked, memo } = calendar.days[key] ?? {};
            const isToday = key === today;
            return (
              <Pressable
                key={i}
                style={({ pressed }) => [styles.cell, pressed && styles.pressed]}
                onPress={() => onToggle(key)}
                onLongPress={() => onMemo(key)}
                delayLongPress={350}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: !!checked }}
                aria-checked={!!checked}
                accessibilityLabel={dateLabel(key) + (isToday ? ', 오늘' : '') + (memo ? ', 메모 있음' : '')}
                accessibilityHint="길게 누르면 메모를 입력합니다"
                accessibilityActions={[{ name: 'longpress', label: '메모 입력' }]}
                onAccessibilityAction={() => onMemo(key)}
              >
                <View style={[styles.number, isToday && { backgroundColor: theme.ink }]}>
                  <Text
                    maxFontSizeMultiplier={1.2}
                    style={[styles.numberText, { color: isToday ? theme.card : dayColor(i) }]}
                  >
                    {day}
                  </Text>
                </View>
                <View style={[styles.stamp, { backgroundColor: checked ? calendar.color : theme.empty }]}>
                  {checked && <Icon name="check" size={20} color="#FFFFFF" width={3} />}
                  {!!memo && (
                    <View style={[styles.memo, { backgroundColor: theme.ink, borderColor: theme.card }]} />
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '600', paddingBottom: 8 },
  cell: { flex: 1, height: 70, alignItems: 'center', justifyContent: 'center', gap: 4 },
  pressed: { opacity: 0.55 },
  number: { minWidth: 26, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  numberText: { fontSize: 13, fontWeight: '600' },
  stamp: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  memo: { position: 'absolute', top: -2, right: -2, width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
});
