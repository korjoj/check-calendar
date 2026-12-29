import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { type AppData, EMPTY, parseData } from './calendar';

const KEY = 'check-calendar';

export function useAppData() {
  const [data, setData] = useState<AppData>(EMPTY);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [saveFailed, setSaveFailed] = useState(false);
  const current = useRef(data);
  const queue = useRef<Promise<void>>(Promise.resolve());

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const loaded = parseData(await AsyncStorage.getItem(KEY));
      current.current = loaded;
      setData(loaded);
      setStatus('ready');
    } catch {
      // 읽기에 실패하면 화면을 열지 않는다. 빈 데이터로 기존 기록을 덮어쓰는 것을 막기 위함
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const update = useCallback((change: (data: AppData) => AppData) => {
    const next = change(current.current);
    current.current = next;
    setData(next);
    // 빠르게 여러 번 눌러도 저장 순서가 뒤바뀌지 않도록 차례로 저장한다
    queue.current = queue.current.then(async () => {
      try {
        await AsyncStorage.setItem(KEY, JSON.stringify(next));
        setSaveFailed(false);
      } catch {
        setSaveFailed(true);
      }
    });
  }, []);

  return { data, status, saveFailed, load, update };
}
