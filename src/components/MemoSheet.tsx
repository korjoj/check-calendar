import { useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';
import { dateLabel } from '../calendar';
import type { Theme } from '../theme';
import { Button, Sheet } from './Sheet';

type Props = { date: string; memo: string; theme: Theme; onDone: (text: string) => void };

/** 어떤 방법으로 닫아도 입력한 내용이 저장된다. 내용을 모두 지우면 메모가 삭제된다 */
export function MemoSheet({ date, memo, theme, onDone }: Props) {
  const [text, setText] = useState(memo);
  return (
    <Sheet title={dateLabel(date)} theme={theme} onClose={() => onDone(text)}>
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder="메모를 입력하세요"
        placeholderTextColor={theme.sub}
        accessibilityLabel="메모"
        multiline
        autoFocus
        maxLength={500}
        style={[styles.input, { backgroundColor: theme.empty, color: theme.ink }]}
      />
      <Button label="완료" color={theme.ink} textColor={theme.card} onPress={() => onDone(text)} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  input: { height: 130, borderRadius: 16, padding: 16, fontSize: 16, lineHeight: 23, textAlignVertical: 'top' },
});
