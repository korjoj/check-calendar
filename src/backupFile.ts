import { getDocumentAsync } from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';

/** 공유 창을 열어 파일 앱, 드라이브, 메신저 등으로 내보낸다 */
export async function saveFile(name: string, text: string) {
  const file = new File(Paths.cache, name);
  await file.write(text);
  await shareAsync(file.uri, {
    mimeType: 'text/csv',
    UTI: 'public.comma-separated-values-text',
    dialogTitle: '백업 파일 저장',
  });
}

/** 취소하면 null */
export async function pickFile(): Promise<Uint8Array | null> {
  // 휴대폰마다 CSV 파일의 종류를 다르게 표시하므로 모두 고를 수 있게 하고 내용으로 검사한다
  const result = await getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  return result.canceled ? null : new File(result.assets[0].uri).bytes();
}
