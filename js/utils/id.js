// 고유 id 생성. Supabase의 uuid 컬럼과 같은 형식(UUID v4)이라 나중에 그대로 옮길 수 있다.
export function uuid() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();

  // randomUUID를 지원하지 않는 환경(예: http로 연 사설 IP)용 대체 구현
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}
