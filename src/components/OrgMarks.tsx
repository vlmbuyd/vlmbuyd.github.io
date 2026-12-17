/**
 * 공식 로고를 우리 사이트의 연필 톤으로 다시 그린 것.
 * 모양은 공식 심볼을 그대로 따르고, 선은 연필 필터로 살짝 흔들며, 면은 색연필처럼 빗금을 얹습니다.
 */
import clsx from 'clsx';

type Props = { className?: string; ink?: string };

/** 멋쟁이사자처럼: 주황색 각진 사자 심볼 */
export function LikelionMark({ className, ink = 'var(--graphite)' }: Props) {
  const d = 'M0 0L34.85 21.8083V60H85.1583V45.9333H41.8833V0H0ZM85.15 0V21.8083L120 0H85.15Z';
  return (
    <svg className={clsx('org-mark', className)} viewBox="0 0 200 200" role="img" aria-label="멋쟁이사자처럼 로고">
      <g transform="translate(13 57) scale(1.45)" strokeLinejoin="round">
        {/* 색연필 면: 선에서 조금 어긋나게 칠합니다 */}
        <path d={d} fill="#FF6A1A" transform="translate(2.2 2.4)" filter="url(#pencil)" />
        <path d={d} fill="url(#hatch)" opacity="0.32" transform="translate(2.2 2.4)" />
        <path d={d} fill="none" stroke={ink} strokeWidth="2.2" filter="url(#pencil)" />
      </g>
    </svg>
  );
}

/** UMC: 검은 바탕 위에 U, M, C 세 조각 */
const UMC = [
  'M188.32 199.239H85.701C82.5541 199.239 80 201.795 80 204.944V256.289C80 287.792 105.529 313.339 137.01 313.339C168.492 313.339 194.021 287.792 194.021 256.289V204.944C194.021 201.795 191.467 199.239 188.32 199.239Z',
  'M307.051 199C278.717 199 255.741 216.275 255.741 244.64C255.741 216.275 232.766 199 204.432 199C201.285 199 198.731 201.556 198.731 204.705V307.395C198.731 310.544 201.285 313.1 204.432 313.1H307.051C310.198 313.1 312.752 310.544 312.752 307.395V204.705C312.752 201.556 310.198 199 307.051 199Z',
  'M431.16 307.493V204.803C431.16 201.654 428.606 199.098 425.459 199.098H374.15C342.668 199.098 317.139 224.645 317.139 256.148C317.139 287.651 342.668 313.198 374.15 313.198H425.459C428.606 313.198 431.16 310.642 431.16 307.493Z',
];

export function UmcMark({ className, ink = 'var(--graphite)' }: Props) {
  return (
    <svg className={clsx('org-mark', className)} viewBox="0 0 512 512" role="img" aria-label="UMC 로고">
      <g transform="rotate(-4 256 256)">
        <rect x="52" y="52" width="408" height="408" rx="92" fill="#17181b" />
        <rect x="52" y="52" width="408" height="408" rx="92" fill="none" stroke={ink} strokeWidth="9" filter="url(#pencil)" />
        <g transform="translate(5 5)">
          {UMC.map((d) => (
            <path key={d} d={d} fill="#F3EEE4" />
          ))}
          {UMC.map((d) => (
            <path key={d + 'h'} d={d} fill="url(#hatch)" opacity="0.22" />
          ))}
        </g>
        <g fill="none" stroke="#F3EEE4" strokeWidth="5" strokeLinejoin="round" filter="url(#pencil)" opacity="0.85">
          {UMC.map((d) => (
            <path key={d + 's'} d={d} />
          ))}
        </g>
      </g>
    </svg>
  );
}

export function OrbitMark({ className, ink = 'var(--graphite)' }: Props) {
  return (
    <svg className={clsx('org-mark', className)} viewBox="0 0 200 200" role="img" aria-label="우아한테크코스 행성이">
      <g stroke={ink} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.8" filter="url(#pencil)">
        <path d="M105 147l5 18q-3 14 4 12 10-7 3-16l-4-16m10-2q4 12 12 9 13 5 9-9-3-6-9 0l-5-6" />
        <g transform="rotate(-16 103 98)">
          <path d="M52 90Q8 92 16 107q4 8 39 8M151 89q43 5 38 16-3 8-37 9" />
          <path d="M53 104C45 30 157 26 154 101c-2 63-96 65-101 3Z" fill="var(--surface-2)" />
          <path
            d="M51 100Q13 100 36 106C74 114 159 110 174 103Q177 99 154 98L153 87Q199 90 190 107C176 128 33 129 15 111Q0 93 52 87Z"
            fill="#819be1"
            fillOpacity=".73"
          />
          <path d="M34 110Q90 129 169 109" strokeWidth="2" opacity=".7" />
          <path d="M115 143Q139 137 146 124Q109 131 77 126Q85 143 115 143Z" fill="url(#hatch)" stroke="none" opacity=".34" />
          <path d="M83 73l.2 2m26-6v2M96 90v2" strokeWidth="5.5" />
        </g>
        <path d="M40 20L44 38 57 35 50 46 59 54 45 53 41 65 36 51 23 55 29 44 21 35 35 37Z" fill="#e3bd6e" fillOpacity=".9" strokeWidth="3.1" />
        <path d="M163 36v12m-6-6h12M35 147l1 7m-4-3h7" strokeWidth="2.5" />
      </g>
    </svg>
  );
}
