/** 단축키 표시를 맥과 그 밖의 기기에 맞춥니다. */
let mac: boolean | null = null;
export function isMac() {
  if (mac == null) mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
  return mac;
}
export function keyLabel(k: string) {
  if (isMac()) return k;
  return k.replace(/⌘⌥(?=[0-68])/g, 'Ctrl+Shift+').replace(/⌘/g, 'Ctrl+').replace(/⌥/g, 'Alt+').replace(/⇧/g, 'Shift+').replace(/↵/g, 'Enter');
}
/** 이벤트가 ⌘ (맥) 또는 Ctrl 을 눌렀는지 */
export function mod(e: KeyboardEvent | React.KeyboardEvent) {
  return isMac() ? e.metaKey : e.ctrlKey;
}
