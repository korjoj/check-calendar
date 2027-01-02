import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { pickFile, saveFile } from '../backupFile';
import { type AppData, keyOf } from '../calendar';
import { decodeCsv, fromCsv, summarize, toCsv } from '../csv';
import type { Theme } from '../theme';
import { Button, Sheet } from './Sheet';

type Props = { data: AppData; theme: Theme; onClose: () => void; onRestore: (data: AppData) => void };

const describe = (data: AppData) => {
  const { calendars, checks, memos } = summarize(data);
  return `캘린더 ${calendars}개, 체크 ${checks}개, 메모 ${memos}개`;
};

export function BackupSheet({ data, theme, onClose, onRestore }: Props) {
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState<AppData | null>(null);
  const hasData = data.calendars.length > 0;

  const run = async (action: () => Promise<void>) => {
    setError('');
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : '파일을 처리하지 못했습니다.');
    }
  };
  const backup = () => run(() => saveFile(`check-calendar-${keyOf(new Date())}.csv`, toCsv(data)));
  const pick = () =>
    run(async () => {
      const bytes = await pickFile();
      if (bytes) setLoaded(fromCsv(decodeCsv(bytes)));
    });

  if (loaded) {
    return (
      <Sheet title="이 파일로 복원할까요?" theme={theme} onClose={onClose}>
        <Text style={[styles.text, { color: theme.ink }]}>파일: {describe(loaded)}</Text>
        {hasData && (
          <Text style={[styles.text, { color: theme.danger }]}>
            지금 있는 기록({describe(data)})은 모두 지워지고 파일 내용으로 바뀝니다. 되돌릴 수 없습니다.
          </Text>
        )}
        <Button label="복원" color={theme.ink} textColor={theme.card} onPress={() => onRestore(loaded)} />
        <Button label="취소" color={theme.empty} textColor={theme.ink} onPress={() => setLoaded(null)} />
      </Sheet>
    );
  }

  return (
    <Sheet title="백업 · 복원" theme={theme} onClose={onClose}>
      <Text style={[styles.text, { color: theme.sub }]}>
        체크와 메모는 이 기기에 자동으로 저장됩니다. 기기를 바꾸거나 앱을 지우기 전에 백업 파일을 만들어 두세요. 백업
        파일은 엑셀에서도 볼 수 있습니다.
      </Text>
      {!!error && (
        <Text accessibilityRole="alert" style={[styles.text, { color: theme.danger }]}>
          {error}
        </Text>
      )}
      <Button
        label="CSV 파일로 백업"
        color={theme.ink}
        textColor={theme.card}
        disabled={!hasData}
        onPress={backup}
      />
      <Button label="CSV 파일에서 복원" color={theme.empty} textColor={theme.ink} onPress={pick} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 15, lineHeight: 22 },
});
