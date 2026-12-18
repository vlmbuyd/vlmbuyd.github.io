/**
 * 링크 옆에 붙는 손그림 아이콘. 주소를 보고 유튜브, 노션, 피그마, 깃허브, 문서, 일반 링크 중 하나로 그립니다.
 * 선은 연필 필터로 살짝 떨리게 하고, 한 곳만 포인트 색으로 칠합니다.
 * solid 를 주면 깃허브는 선 대신 꽉 찬 원 안에 고양이를 비워 낸 모양으로 그립니다. 글자 없이 아이콘만 둘 때 한눈에 알아보게 하려는 것입니다.
 */
export type LinkKind = 'youtube' | 'notion' | 'figma' | 'github' | 'velog' | 'site' | 'post' | 'project' | 'pdf' | 'drive';

export function linkKind(href = ''): LinkKind {
  if (/youtu\.?be/.test(href)) return 'youtube';
  if (/notion\.(so|site)/.test(href)) return 'notion';
  if (/figma\.com/.test(href)) return 'figma';
  if (/github\.com/.test(href)) return 'github';
  if (/velog\.io/.test(href)) return 'velog';
  if (/drive\.google\.com/.test(href)) return 'drive';
  if (/\.pdf($|[?#])/i.test(href)) return 'pdf';
  if (href.startsWith('/posts')) return 'post';
  if (href.startsWith('/projects')) return 'project';
  return 'site';
}

/** 깃허브 로고. 동그란 면에서 귀 달린 고양이 모양을 비워 냈습니다. 16 칸 기준 좌표입니다. */
const GITHUB_MARK =
  'M8 0C12.42 0 16 3.58 16 8C16 11.54 13.71 14.53 10.55 15.59C10.15 15.67 10 15.42 10 15.21C10 14.94 10.01 14.08 10.01 13.01C10.01 12.26 9.76 11.78 9.47 11.53C11.25 11.33 13.12 10.65 13.12 7.58C13.12 6.7 12.81 5.99 12.3 5.43C12.38 5.23 12.66 4.41 12.22 3.31C12.22 3.31 11.55 3.09 10.02 4.13C9.38 3.95 8.7 3.86 8.02 3.86C7.34 3.86 6.66 3.95 6.02 4.13C4.49 3.1 3.82 3.31 3.82 3.31C3.38 4.41 3.66 5.23 3.74 5.43C3.23 5.99 2.92 6.71 2.92 7.58C2.92 10.64 4.78 11.33 6.56 11.53C6.33 11.73 6.12 12.08 6.05 12.6C5.59 12.81 4.44 13.15 3.72 11.94C3.57 11.7 3.12 11.11 2.49 11.12C1.82 11.13 2.22 11.5 2.5 11.65C2.84 11.84 3.23 12.55 3.32 12.78C3.48 13.23 4 14.09 6.01 13.72C6.01 14.39 6.02 15.02 6.02 15.21C6.02 15.42 5.87 15.66 5.47 15.59C2.29 14.53 0 11.54 0 8C0 3.58 3.58 0 8 0Z';

export default function LinkIcon({ href, kind, size = 18, solid }: { href?: string; kind?: LinkKind; size?: number; solid?: boolean }) {
  const k = kind ?? linkKind(href);
  if (k === 'github' && solid) {
    return (
      <svg className="link-icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'inline-block', flex: 'none', verticalAlign: '-0.2em', overflow: 'visible' }}>
        <g filter="url(#pencil-fine)">
          <path d={GITHUB_MARK} transform="translate(1.6 1.6) scale(1.3)" fill="currentColor" fillRule="evenodd" />
        </g>
      </svg>
    );
  }
  return (
    <svg className="link-icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'inline-block', flex: 'none', verticalAlign: '-0.2em' }}>
      <g filter="url(#pencil)" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        {k === 'youtube' && (
          <>
            <path d="M3 7.4 C3.2 5.8 4.4 5 6 4.9 C9.4 4.6 14.6 4.6 18 4.9 C19.6 5 20.8 5.8 21 7.4 C21.3 10 21.3 14 21 16.6 C20.8 18.2 19.6 19 18 19.1 C14.6 19.4 9.4 19.4 6 19.1 C4.4 19 3.2 18.2 3 16.6 C2.7 14 2.7 10 3 7.4 Z" />
            <path d="M10 8.9 L15.3 12 L10 15.2 Z" fill="var(--accent)" stroke="var(--accent)" />
          </>
        )}
        {k === 'notion' && (
          <>
            <path d="M4.5 5.6 C4.5 4.8 5.1 4.2 5.9 4.2 L17.6 3.6 C18.6 3.5 19.5 4.2 19.5 5.2 L19.4 18.4 C19.4 19.3 18.8 19.9 17.9 20 L6.2 20.6 C5.2 20.7 4.5 20 4.5 19.1 Z" />
            <path d="M8.4 8.2 L8.5 16.4 M8.4 8.2 L15.4 16.2 M15.5 8 L15.4 16.2" stroke="var(--accent)" />
          </>
        )}
        {k === 'figma' && (
          <>
            <path d="M8.5 3.5 H12 V10 H8.5 A3.25 3.25 0 0 1 8.5 3.5 Z" />
            <path d="M12 3.5 H15.5 A3.25 3.25 0 0 1 15.5 10 H12 Z" />
            <path d="M8.5 10 H12 V16.5 H8.5 A3.25 3.25 0 0 1 8.5 10 Z" />
            <path d="M8.5 16.5 H12 V19.8 A3.5 3.5 0 1 1 8.5 16.5 Z" />
            <circle cx="15.5" cy="13.3" r="3.2" fill="var(--accent)" stroke="var(--accent)" />
          </>
        )}
        {k === 'github' && (
          <>
            <path d="M12 3.4 C7.3 3.4 3.6 7 3.6 11.7 C3.6 15.3 5.9 18.3 9.1 19.4 C9.5 19.5 9.7 19.2 9.7 19 V17.4 C7.4 17.9 6.9 16.3 6.9 16.3 C6.5 15.4 6 15.1 6 15.1 C5.2 14.6 6.1 14.6 6.1 14.6 C6.9 14.7 7.4 15.5 7.4 15.5 C8.2 16.8 9.4 16.4 9.8 16.2 C9.9 15.6 10.2 15.2 10.4 15 C8.6 14.8 6.7 14.1 6.7 11 C6.7 10.1 7 9.4 7.5 8.8 C7.4 8.6 7.2 7.8 7.6 6.7 C7.6 6.7 8.3 6.5 9.7 7.4 C10.4 7.2 11.2 7.1 12 7.1 C12.8 7.1 13.6 7.2 14.3 7.4 C15.7 6.5 16.4 6.7 16.4 6.7 C16.8 7.8 16.6 8.6 16.5 8.8 C17 9.4 17.3 10.1 17.3 11 C17.3 14.1 15.4 14.8 13.6 15 C13.9 15.3 14.2 15.8 14.2 16.6 V19 C14.2 19.2 14.4 19.5 14.8 19.4 C18.1 18.3 20.4 15.3 20.4 11.7 C20.4 7 16.7 3.4 12 3.4 Z" />
          </>
        )}
        {k === 'velog' && (
          <>
            <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
            <path d="M8 8 L9.2 8.2 L10.6 14.2 C12 12.4 13.2 10.4 13.5 8.3 L15.3 8.5 C14.9 11.4 12.6 14.4 10.2 16.2 L9 16.1" stroke="var(--accent)" />
          </>
        )}
        {k === 'post' && (
          <>
            <path d="M6 3.6 H14.6 L18.6 7.6 V19.2 C18.6 19.9 18 20.4 17.3 20.4 H6 C5.3 20.4 4.8 19.9 4.8 19.2 V4.8 C4.8 4.1 5.3 3.6 6 3.6 Z" />
            <path d="M14.4 3.8 V7.8 H18.4" />
            <path d="M8 11.4 H15.4 M8 14.4 H15 M8 17.2 H12.4" stroke="var(--accent)" />
          </>
        )}
        {k === 'project' && (
          <>
            <path d="M3.8 7.2 L12 3.6 L20.2 7.2 L12 10.9 Z" />
            <path d="M3.8 7.2 V16.6 L12 20.4 V10.9 M20.2 7.2 V16.6 L12 20.4" />
            <path d="M12 10.9 L20.2 7.2 V16.6 L12 20.4 Z" fill="var(--accent)" fillOpacity=".35" stroke="var(--accent)" />
          </>
        )}
        {k === 'pdf' && (
          <>
            <path d="M6 3.6 H14.6 L18.6 7.6 V19.2 C18.6 19.9 18 20.4 17.3 20.4 H6 C5.3 20.4 4.8 19.9 4.8 19.2 V4.8 C4.8 4.1 5.3 3.6 6 3.6 Z" />
            <path d="M7.6 12.2 H16 V17 H7.6 Z" fill="var(--accent)" fillOpacity=".3" stroke="var(--accent)" />
          </>
        )}
        {k === 'drive' && (
          <>
            <path d="M8.4 4 H15.6 L21 13.4 L17.4 19.6 H6.6 L3 13.4 Z" />
            <path d="M3 13.4 H21 M8.4 4 L12.2 10.6 M15.6 4 L9 15.6" stroke="var(--accent)" />
          </>
        )}
        {k === 'site' && (
          <>
            <path d="M4 5.4 C4 4.6 4.6 4 5.4 4 H18.6 C19.4 4 20 4.6 20 5.4 V18.6 C20 19.4 19.4 20 18.6 20 H5.4 C4.6 20 4 19.4 4 18.6 Z" />
            <path d="M4 9 H20" />
            <path d="M8.2 14.6 L11 12.2 L13 14 L16 11.4" stroke="var(--accent)" />
          </>
        )}
      </g>
    </svg>
  );
}
