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
    </section>
  );
}
