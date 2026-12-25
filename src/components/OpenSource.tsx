import Link from 'next/link';
import { getOpenSource, OPEN_SOURCE_STATUS } from '@/lib/content';
import { formatDate } from '@/lib/format';
import './open-source.css';

const edits = [
  { number: 1523, date: '2026.06.04', title: 'Children', detail: '렌더링 함수 설명에서 중복된 조사를 지웠습니다.' },
  { number: 1509, date: '2026.05.11', title: '커스텀 훅으로 로직 재사용하기', detail: '예제 설명에서 잘못 쓰인 조사를 고쳤습니다.' },
];

export default function OpenSource() {
  return (
    <section className="open-source" data-reveal="">
      <div>
        <h3>오픈소스 기여</h3>
        <p className="hand">React 한국어 공식 문서</p>
      </div>
      {edits.map(({ number, date, title, detail }) => (
        <a
          key={number}
          data-ph="opensource_open"
          data-ph-pr={number}
          href={`https://github.com/reactjs/ko.react.dev/pull/${number}`}
          target="_blank"
          rel="noopener"
        >
          <span>
            <time dateTime={date.replaceAll('.', '-')}>{date}</time> / #{number} 병합
          </span>
          <strong>
            {title}{' '}
            <span className="arrow" aria-hidden="true">
              ↗
            </span>
          </strong>
          {detail}
        </a>
      ))}
      {getOpenSource().map(({ id, data }) => (
        <div key={id} className="open-source-row">
          <p className="hand">{data.project}</p>
          <Link href={`/open-source/${id}`} data-ph="opensource_note_open" data-ph-note={id}>
            <span>
              <time dateTime={data.date.toISOString().slice(0, 10)}>{formatDate(data.date, 'short')}</time> / {OPEN_SOURCE_STATUS[data.status]}
            </span>
            <strong>
              {data.title}{' '}
              <span className="arrow" aria-hidden="true">
                →
              </span>
            </strong>
            {data.detail}
          </Link>
        </div>
      ))}
    </section>
  );
}
