/** 휴대폰에서는 공유 창("파일에 저장" 등)을, PC에서는 다운로드를 사용한다 */
export async function saveFile(name: string, text: string) {
  const file = new File([text], name, { type: 'text/csv' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if ((error as Error).name === 'AbortError') return; // 사용자가 공유 창을 닫음
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** 취소하면 null */
export function pickFile(): Promise<Uint8Array | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.style.display = 'none';
    const finish = () => input.remove();
    input.onchange = () => {
      finish();
      const file = input.files?.[0];
      if (!file) resolve(null);
      else file.arrayBuffer().then((buffer) => resolve(new Uint8Array(buffer)), reject);
    };
    input.oncancel = () => {
      finish();
      resolve(null);
    };
    document.body.append(input);
    input.click();
  });
}
