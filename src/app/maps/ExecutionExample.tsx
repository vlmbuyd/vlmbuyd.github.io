import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { highlight } from './highlight';
import s from './map.module.css';

// 순서나 위치가 달라져도 FigJam에서 가져온 카드 ID로 해당 코드 줄을 찾습니다.
const cues: Record<string, [lines: number[], note: string]> = {
  '8-37': [[], '전역 코드를 실행하기 전에 선언을 먼저 살펴봅니다.'],
  '1-2': [[], '콜 스택에 전역 실행 컨텍스트가 올라갑니다.'],
  '5-16': [[1, 11, 23], '두 함수는 호출할 수 있지만 getUser는 아직 초기화되지 않았습니다.'],
  '5-21': [[23, 1], 'makeApi에 경로 "/users"를 넘깁니다.'],
  '5-209': [[2], 'count를 0으로 초기화합니다.'],
  '5-221': [[3, 23], '반환한 함수는 url과 count를 계속 참조합니다.'],
  '5-236': [[24], '첫 번째 출력은 start입니다.'],
  '11-201': [[25, 3], 'getUser를 호출하면 새 실행 컨텍스트가 생깁니다.'],
  '11-228': [[4], 'count의 현재 값은 0입니다.'],
  '11-243': [[5, 11], 'await의 오른쪽에 있는 fetchData부터 호출합니다.'],
  '11-398': [[12], '타이머를 등록하기 전에 request를 출력합니다.'],
  '12-508': [[13], 'Promise 생성자는 전달받은 함수를 즉시 실행합니다.'],
  '16-401': [[14, 19], '지연 시간이 0이어도 콜백은 나중에 실행됩니다.'],
  '15-1136': [[20], '타이머를 등록한 함수가 끝나도 Promise는 대기 중입니다.'],
  '17-668': [[13, 21], 'fetchData가 대기 중인 Promise를 반환합니다.'],
  '15-1366': [[5], 'getUser는 await에서 멈추고 전역 코드로 제어가 돌아갑니다.'],
  '17-886': [[26], '응답을 기다리는 동안 end를 먼저 출력합니다.'],
  '17-977': [[26], '전역 코드 실행이 끝나 콜 스택이 비었습니다.'],
  '17-1001': [[14], '이제 타이머 콜백을 실행합니다.'],
  '17-1091': [[15], '콜백 안에서 response를 출력합니다.'],
  '17-1195': [[16, 17, 18], 'Promise가 이행되면 getUser를 재개할 마이크로태스크가 큐에 들어갑니다.'],
  '30-1440': [[19], '타이머 콜백이 끝나고 마이크로태스크를 처리할 차례입니다.'],
  '30-1542': [[5, 6], 'user에 응답 객체가 할당되고 count가 1로 바뀝니다.'],
  '30-1691': [[7], '마지막으로 B /users 1을 출력합니다.'],
  '28-3205': [[8], 'getUser가 실행을 마치고 콜 스택이 다시 비었습니다.'],
};

export default function ExecutionExample({ text, stepId }: { text: string; stepId?: string }) {
  const [open, setOpen] = useState(true);
  const pre = useRef<HTMLPreElement>(null);
  // 고정 패널과 캔버스 카드가 같은 코드를 보여 줍니다.
  const lines = useMemo(() => {
    const source = text.match(/```(?:js|javascript)\s*\n([\s\S]*?)\n```/i)?.[1];
    return source?.split('\n').map((line) => highlight(line));
  }, [text]);
  const [active, note] = (stepId && cues[stepId]) || [[], ''];
  const first = active[0] ?? 1;

  useLayoutEffect(() => {
    const box = pre.current;
    const line = box?.querySelector<HTMLElement>(`[data-line="${first}"]`);
    if (!box || !line) return;
    // 코드 영역만 움직여 캔버스와 페이지의 스크롤 위치를 유지합니다.
    box.scrollTop = line.offsetTop - (box.clientHeight - line.offsetHeight) / 2;
  }, [first, stepId, open]);

  if (!lines) return null;
  return (
    <aside className={s.example} aria-label="예제 코드" data-open={open}>
      <button type="button" aria-controls="execution-example" aria-expanded={open} onClick={() => setOpen(!open)}>
        예제 코드 <span>{open ? '접기' : '펼치기'}</span>
      </button>
      <div id="execution-example" hidden={!open}>
        <pre ref={pre} tabIndex={0} aria-label="JavaScript 예제">
          <code className="atlas-hl">
            {lines.map((html, i) => (
              <span key={i} data-line={i + 1} data-active={active.includes(i + 1) || undefined} dangerouslySetInnerHTML={{ __html: html }} />
            ))}
          </code>
        </pre>
        <p aria-live="polite">{note}</p>
      </div>
    </aside>
  );
}
