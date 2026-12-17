/**
 * 멋쟁이사자처럼의 사자. 갈기는 둥글게 일곱 번 부풀고, 얼굴은 점과 선 몇 개로만 그렸습니다.
 * 선은 연필 필터로 흔들리고, 갈기는 포인트 색으로 칠합니다.
 */
import clsx from 'clsx';

export default function Lion({ className, ink = 'var(--graphite)', paper = 'var(--surface-2)', tint = 'var(--accent)' }: { className?: string; ink?: string; paper?: string; tint?: string }) {
  const lobes = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * Math.PI * 2 - Math.PI / 2;
    return { x: 100 + Math.cos(a) * 62, y: 104 + Math.sin(a) * 60 };
  });
  return (
    <svg className={clsx('lion', className)} viewBox="0 0 200 200" role="img" aria-label="사자 그림">
      <g filter="url(#pencil)" strokeLinecap="round" strokeLinejoin="round">
        <g fill={tint} stroke={ink} strokeWidth="4">
          {lobes.map((l, i) => (
            <circle key={i} cx={l.x} cy={l.y} r="23" />
          ))}
        </g>
        <circle cx="100" cy="104" r="62" fill={tint} />
        <circle cx="100" cy="104" r="62" fill="url(#hatch)" opacity="0.3" />
        <g fill={paper} stroke={ink} strokeWidth="4">
          <circle cx="68" cy="66" r="11" />
          <circle cx="132" cy="66" r="11" />
          <ellipse cx="100" cy="108" rx="43" ry="40" />
        </g>
        <g fill={ink}>
          <ellipse cx="84" cy="100" rx="3.6" ry="4.6" />
          <ellipse cx="116" cy="100" rx="3.6" ry="4.6" />
        </g>
        <path d="M93 112 L107 112 L100 121 Z" fill={ink} stroke={ink} strokeWidth="3" />
        <path d="M100 121 L100 128 M100 128 C95 134 88 133 85 128 M100 128 C105 134 112 133 115 128" fill="none" stroke={ink} strokeWidth="3.4" />
        <path d="M70 116 L52 112 M70 124 L53 130 M130 116 L148 112 M130 124 L147 130" fill="none" stroke={ink} strokeWidth="2.6" />
      </g>
    </svg>
  );
}
