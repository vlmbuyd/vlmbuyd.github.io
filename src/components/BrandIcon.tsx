/**
 * 연락처 로고. GitHub, velog, LinkedIn, 메일, RSS.
 * 색은 currentColor 를 따릅니다. 각자의 색은 부모에서 data-brand 로 입힙니다.
 */
export type BrandId = 'github' | 'velog' | 'linkedin' | 'email' | 'rss';

export default function BrandIcon({ id, size = 22 }: { id: BrandId; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block', flex: 'none' }}>
      {id === 'github' && (
        <path
          fill="currentColor"
          d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2 0-.3-.5-1.5.2-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.7 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1.1.9 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3"
        />
      )}
      {id === 'velog' && (
        <>
          <rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="currentColor" />
          <path fill="var(--bg)" d="M6.6 7.2 9.3 6.9l1.6 7.6c1.9-2.3 3.4-4.8 3.6-7.3l2.7.2c-.5 3.9-3.7 8-7.2 10.5H8.4Z" />
        </>
      )}
      {id === 'linkedin' && (
        <path
          fill="currentColor"
          d="M20.4 20.5h-3.5v-5.6c0-1.3 0-3-1.9-3s-2.1 1.4-2.1 2.9v5.7H9.4V9h3.4v1.6c.5-.9 1.6-1.9 3.4-1.9 3.6 0 4.3 2.4 4.3 5.5v6.3ZM5.3 7.4a2 2 0 1 1 0-4.1 2 2 0 0 1 0 4.1Zm1.8 13.1H3.6V9h3.5v11.5ZM22.2 0H1.8C.8 0 0 .8 0 1.7v20.6c0 .9.8 1.7 1.8 1.7h20.4c1 0 1.8-.8 1.8-1.7V1.7C24 .8 23.2 0 22.2 0Z"
        />
      )}
      {id === 'email' && (
        <g fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2.5" y="4.5" width="19" height="15" rx="3" />
          <path d="m3.5 6.5 8.5 6.5 8.5-6.5" />
        </g>
      )}
      {id === 'rss' && (
        <g fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round">
          <path d="M4.5 11a8.5 8.5 0 0 1 8.5 8.5M4.5 4.5a15 15 0 0 1 15 15" />
          <circle cx="5.5" cy="18.5" r="1.4" fill="currentColor" stroke="none" />
        </g>
      )}
    </svg>
  );
}
