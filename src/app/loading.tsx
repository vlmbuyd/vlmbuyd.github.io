/** 다음 페이지를 받아 오는 동안 보이는 자리. 금방 끝나면 보이지 않도록 잠깐 기다렸다 나타납니다. */
export default function Loading() {
  return (
    <div className="wrap route-loading" role="status" aria-live="polite">
      <svg viewBox="0 0 140 24" fill="none" aria-hidden="true">
        <path d="M4 14c18-6 30 4 46-1s28-7 44-2 26 3 42-3" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
      <p className="hand">페이지를 펼치는 중입니다</p>
    </div>
  );
}
