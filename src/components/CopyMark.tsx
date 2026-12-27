/** 누르면 복사된다는 표시. 겹친 종이 두 장을 연필로 그렸고, 복사한 뒤에는 체크로 바뀝니다. */
export default function CopyMark({ done = false, size = 17 }: { done?: boolean; size?: number }) {
  return (
    <svg className="copy-mark" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block', flex: 'none' }}>
      <g filter="url(#pencil)" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {done ? (
          <path d="M4.6 13 C7 15 8.4 16.8 9.8 19 C12.4 13.4 15.6 9 20 5.2" stroke="var(--accent)" strokeWidth="2.4" />
        ) : (
          <>
            <path d="M8.6 8.2 L19.8 8 L20 20 L8.8 20.2 Z" />
            <path d="M5 15.8 L4 15.8 L3.8 4 L15.4 3.8 L15.5 4.8" />
          </>
        )}
      </g>
    </svg>
  );
}
