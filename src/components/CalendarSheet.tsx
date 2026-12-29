import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { type Calendar, COLORS } from '../calendar';
import type { Theme } from '../theme';
import { Icon } from './Icon';
import { Button, Sheet } from './Sheet';

type Props = {
  calendar?: Calendar; // 없으면 새로 만들기
  defaultColor: string;
  theme: Theme;
  onClose: () => void;
  onSave: (name: string, color: string) => void;
  onDelete: () => void;
};

export function CalendarSheet({ calendar, defaultColor, theme, onClose, onSave, onDelete }: Props) {
  const [name, setName] = useState(calendar?.name ?? '');
  const [color, setColor] = useState(calendar?.color ?? defaultColor);
  const [confirming, setConfirming] = useState(false);
  const trimmed = name.trim();
  const save = () => trimmed && onSave(trimmed, color);

  if (calendar && confirming) {
    return (
      <Sheet title={`'${calendar.name}' 삭제`} theme={theme} onClose={onClose}>
        <Text style={[styles.text, { color: theme.sub }]}>
          이 캘린더의 체크와 메모가 모두 삭제되며 되돌릴 수 없습니다.
        </Text>
        <Button label="삭제" color="#CF4339" textColor="#FFFFFF" onPress={onDelete} />
        <Button label="취소" color={theme.empty} textColor={theme.ink} onPress={() => setConfirming(false)} />
      </Sheet>
    );
  }

  return (
    <Sheet title={calendar ? '캘린더 수정' : '새 캘린더'} theme={theme} onClose={onClose}>
      <TextInput
        value={name}
        onChangeText={setName}
        onSubmitEditing={save}
        placeholder="예: 점심산책"
        placeholderTextColor={theme.sub}
        accessibilityLabel="캘린더 이름"
        autoFocus={!calendar}
        maxLength={20}
        returnKeyType="done"
        style={[styles.input, { backgroundColor: theme.empty, color: theme.ink }]}
      />
      <View style={styles.colors}>
        {COLORS.map((c, i) => (
          <Pressable
            key={c}
            onPress={() => setColor(c)}
            hitSlop={4}
            accessibilityRole="radio"
            accessibilityLabel={`색상 ${i + 1}`}
            aria-checked={c === color}
            style={[styles.color, { backgroundColor: c }]}
          >
            {c === color && <Icon name="check" size={20} color="#FFFFFF" width={3} />}
          </Pressable>
        ))}
      </View>
      <Button
        label={calendar ? '저장' : '만들기'}
        color={theme.ink}
        textColor={theme.card}
        disabled={!trimmed}
        onPress={save}
      />
      {calendar && (
        <Pressable accessibilityRole="button" onPress={() => setConfirming(true)} style={styles.delete}>
          <Text style={[styles.text, { color: theme.danger }]}>캘린더 삭제</Text>
        </Pressable>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  input: { height: 52, borderRadius: 16, paddingHorizontal: 16, fontSize: 16 },
  colors: { flexDirection: 'row', justifyContent: 'space-between' },
  color: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  delete: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  text: { fontSize: 15, lineHeight: 22 },
});
