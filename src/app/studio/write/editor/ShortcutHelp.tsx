'use client';

import { useEffect, useRef, useState } from 'react';
import { desktop } from '@/lib/desktop';
import { keyLabel } from './keys';
import s from '../write.module.css';

type Section = { title: string; markdown?: boolean; rows: [string, string][] };

const sections: Section[] = [
  ...(desktop ? [{
    title: '페이지와 창',
    rows: [
      ['⌘N', '빈 페이지를 바로 열어요.'],
      ['⌘K', '페이지와 블로그 글, 할 일을 찾아서 열어요.'],
      ['끌어다 놓기', '사이드바의 글이나 탭을 글의 왼쪽, 오른쪽에 놓으면 나란히 보여요. 보고 있는 탭도 끌 수 있어요. 탭 줄에 놓으면 새 탭이 돼요.'],
      ['글을 누르기', '새 탭으로 옆에 쌓여요. 이미 열린 글이면 그 탭으로 가요.'],
      ['⌥ + 클릭', '보던 글 오른쪽에 나란히 열어요.'],
      ['⌘T', '글쓰기 화면을 새 탭으로 열어요.'],
      ['⌘W', '커서가 있는 칸이나 탭을 닫아요. ⌘⇧T 를 누르면 되살아나요. ⌘⌥W 는 지금 탭만 두고 모두 닫아요.'],
      ['⌃Tab', '다음 탭으로 가요. ⌃⇧Tab 은 이전 탭, ⌘1 부터 ⌘9 는 그 자리의 탭이에요.'],
      ['⌘\\', '사이드바를 접고 펼쳐요.'],
      ['⌘[ / ⌘]', '이 칸에서 앞서 보던 글로 돌아가고, 다시 앞으로 가요.'],
      ['⌘⇧L', '밝기와 색이 다른 테마로 바꿔요.'],
      ['⌘⇧J', '어디서든 AI 채팅창을 열고 닫아요.'],
      ['⌘⇧↵', '올라간 글을 고쳤으면 바로 다시 올려요. 새 글은 발행 창을 열어요.'],
    ] as [string, string][],
  }] : []),
  {
    title: '줄바꿈과 문단',
    rows: [
      ['Enter', '새 블록을 시작해요. 빈 목록에서는 한 단계 바깥으로 나와요.'],
      ['Shift + Enter', '같은 블록 안에서 줄만 바꿔요.'],
      ['Tab', '앞 블록의 하위로 들여 써요. 토글과 콜아웃 바로 아래에서는 그 안으로 들어가요.'],
      ['Shift + Tab', '한 단계 바깥으로 내어 써요.'],
      ['Backspace', '맨 앞에서 누르면 본문이 되고, 들여 쓴 줄은 한 단계 바깥으로 나와요. 한 번 더 누르면 앞줄과 이어져요.'],
    ],
  },
  {
    title: '블록 고르기',
    rows: [
      ['/', '제목, 목록, 사진, 표 등을 찾아 넣어요.'],
      ['↑ ↓ / Enter / Tab', '메뉴에서 이동하고 Enter나 Tab으로 골라요.'],
      ['/전환 또는 /turn', '글이 있는 줄에서 고르면 아래에 새 블록이 생겨요. 이렇게 입력하면 지금 줄이 바뀌어요.'],
      ['/토글', '화살표를 눌러 내용을 접고 펼쳐요.'],
      ['/콜아웃', '궁금한 점, 핵심 등 일곱 가지 상자 중 하나를 고를 수 있어요.'],
      ['[[ 또는 /링크', '내 글, 컨셉 맵, 프로젝트를 골라 글자 링크, 작은 카드, 큰 카드로 넣어요. 컨셉 맵은 글 안에 끼울 수도 있어요.'],
      ['오른쪽 •••', '인용문, 콜아웃, 토글의 색을 바꾸거나 내용만 남겨요.'],
      ['⌘/', '지금 블록의 메뉴를 열어요. 종류 바꾸기, 복제, 삭제를 방향키로 골라요.'],
      ['⌘⇧/ 또는 /help', '단축키와 쓰는 법'],
    ],
  },
  {
    title: '찾기와 접어 두기',
    rows: [
      ['⌘F', '본문에서 찾아요. Enter로 다음, Shift + Enter로 앞을 봐요.'],
      ['⌘⌥F', '찾아서 바꿔요.'],
      ['오른쪽 목차', '제목을 적는 대로 따라 바뀌어요. 누르면 그 제목으로 가요. 짧은 획만 보이면 마우스를 올려 펼쳐요.'],
      ['제목 옆 접어 두기', '긴 글을 쓰는 동안 제목 아래를 접어요. 발행된 글에는 펼쳐져 보여요.'],
    ],
  },
  {
    title: '링크, 표, 코드, 사진',
    rows: [
      ['주소 붙여 넣기', '고른 글자가 있으면 링크를 걸어요. 없으면 주소, 제목, 링크 카드 중에서 골라요. 내 페이지면 카드의 크기도 골라요.'],
      ['표에 마우스 올리기', '가장자리의 +로 줄과 칸을 더하고, 손잡이로 옮기거나 지워요.'],
      ['코드 오른쪽 위', '언어를 고르고 코드를 복사해요.'],
      ['사진 누르기', '사진 바로 아래에서 한마디, 정렬, 크기를 고쳐요.'],
    ],
  },
  {
    title: '줄 맨 앞에 입력하고 한 칸 띄우기',
    markdown: true,
    rows: [
      ['# / ## / ###', '제목 1, 2, 3'],
      ['- / * / +', '글머리 목록'],
      ['1. / a. / i.', '번호 목록'],
      ['[] / [x]', '할 일, 완료한 일'],
      ['>', '토글. 접고 펼치는 블록'],
      ['" 또는 |', '인용'],
      ['??', '궁금한 점 상자'],
      ['``` / ```js', '코드 블록, 언어를 지정한 코드 블록'],
    ],
  },
  {
    title: '입력하면 바로 바뀌는 마크다운',
    markdown: true,
    rows: [
      ['**굵게**', '굵게'],
      ['*기울임*', '기울임'],
      ['~취소~ / ~~취소~~', '취소선'],
      ['`코드`', '글 속 코드'],
      ['==밑줄==', '손 밑줄'],
      ['((동그라미))', '손 동그라미'],
      ['{{칠할 말}}', '색연필로 칠하기'],
      ['---', '구분선'],
      ['-> / <- / <->', '화살표 →, ←, ↔'],
    ],
  },
  {
    title: '글자 꾸미기',
    rows: [
      ['⌘B / ⌘I / ⌘U', '굵게, 기울임, 손 밑줄'],
      ['⌘E / ⌘⇧S', '글 속 코드, 취소선'],
      ['⌘K', '선택한 글자에 링크 추가'],
      ['⌘⇧E', '색연필로 칠하기'],
      ['⌘⇧H / ⌘⇧O', '손 밑줄, 동그라미'],
      ['밑줄 단추', '굵은 글자 밑의 연필 선도 지워요. 굵은 문장의 일부만 고르면 그 말에만 밑줄을 그어요.'],
      ['서식 지우기 단추', '고른 글의 표시를 한 번에 벗겨요. 링크는 남아요.'],
    ],
  },
  {
    title: '블록 바꾸기',
    rows: [
      ['⌘⌥0', '본문'],
      ['⌘⌥1 / 2 / 3', '제목 1, 2, 3'],
      ['⌘⌥4', '할 일 목록'],
      ['⌘↵', '할 일 체크하기, 토글 접고 펼치기'],
      ['⌘⌥5', '글머리 목록'],
      ['⌘⌥6', '번호 목록'],
      ['⌘⌥7', '토글'],
      ['⌘⌥8', '코드 블록'],
      ['⌘⌥T', '모든 토글 접고 펼치기'],
      ['⌘⇧B / ⌘⇧Q', '인용, 궁금한 점 상자'],
      ['같은 단축키 한 번 더', '본문으로 되돌리기'],
      ['Backspace', '자동 변환 직후 입력한 글자로 되돌리기'],
    ],
  },
  {
    title: '선택과 이동',
    rows: [
      ['⌘A', '현재 문단 선택, 한 번 더 누르면 모든 블록 선택'],
      ['Esc', '드래그 취소, 메뉴 닫기 또는 현재 블록 선택'],
      ['블록 선택 후 ↑ ↓ / Enter', '위아래 블록으로 옮기기, 그 블록의 글로 들어가기'],
      ['블록 선택 후 Shift + ↑ ↓', '여러 블록을 이어서 선택. Shift를 누르고 다른 블록을 클릭해도 돼요.'],
      ['⌘⇧ + 클릭 또는 ⋮⋮ 누르기', '그 블록을 통째로 골라요. 색으로 덮인 데까지가 고른 블록이고, 그대로 지울 수 있어요.'],
      ['양옆 여백에서 끌기', '지나간 블록을 모두 선택해요. 고른 블록은 한꺼번에 옮기고, 복제하고, 종류를 바꾸고, 지울 수 있어요.'],
      ['⋮⋮', '사진이나 손잡이를 잡고 스크롤하세요. 화면 위아래로 끌면 글이 자동으로 움직여요. 휴대폰에서는 사진을 누른 뒤 손잡이를 끌어 주세요.'],
      ['⌘D / ⌥ + ⋮⋮ 끌기', '블록 복제'],
      ['⌘⇧↑ / ⌘⇧↓', '블록 위아래로 옮기기'],
      ['⌘Z / ⌘⇧Z', '되돌리기, 다시 하기'],
    ],
  },
  {
    title: '저장과 발행',
    rows: [
      ['⌘S', '저장하고 지난 판에 남기기'],
      ['⌘P', '미리보기'],
      ['⌘J', '지금 문단이나 고른 부분 퇴고'],
      ...(desktop ? [] : [['⌘⇧↵', '발행 창 열기'] as [string, string]]),
    ],
  },
];

const normalize = (s: string) => s.toLowerCase().replace(/[\s+]/g, '');

export default function ShortcutHelp() {
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const filter = normalize(query);
  const matches = sections.map(({ title, markdown, rows }) => ({
    title,
    markdown,
    rows: rows.filter(([key, text]) => normalize(`${title} ${text} ${keyLabel(key)}`).includes(filter)),
  })).filter(({ rows }) => rows.length > 0);

  useEffect(() => {
    const field = input.current;
    const dialog = field?.closest('[role="dialog"]');
    const close = dialog?.querySelector('button');
    if (!field || !close) return;
    const previous = document.activeElement;
    const target = previous instanceof HTMLElement && previous !== document.body ? previous : [...document.querySelectorAll<HTMLElement>('#editor-more')].find((el) => el.getClientRects().length);
    // 휴대폰에서 내용이 가려지지 않도록 검색을 누르기 전까지 키보드를 열지 않습니다.
    if (window.matchMedia('(pointer: coarse)').matches) close.focus();
    else field.focus();
    const cycle = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      e.preventDefault();
      (document.activeElement === field ? close : field).focus();
    };
    document.addEventListener('keydown', cycle);
    return () => {
      document.removeEventListener('keydown', cycle);
      target?.focus({ preventScroll: true });
    };
  }, []);

  return (
    <div className={s.help}>
      <label className={s.helpSearch}>
        <input
          type="search"
          ref={input}
          placeholder="줄바꿈, 제목, 할 일 등으로 검색"
          aria-label="단축키 검색"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            const body = event.target.closest<HTMLElement>(`.${s.panelBody}`);
            if (body) body.scrollTop = 0;
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && query && !event.nativeEvent.isComposing) {
              event.preventDefault();
              setQuery('');
            }
          }}
        />
      </label>
      {matches.length === 0 && <p role="status">일치하는 단축키가 없어요.</p>}
      {matches.map(({ title, rows, markdown }) => (
        <section key={title}>
          <h3>{title}</h3>
          <dl>
            {rows.map(([key, text]) => (
              <div key={key}>
                <dt>{markdown ? <code>{key}</code> : <kbd>{keyLabel(key)}</kbd>}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      {!filter && (
        <section>
          <h3>알아 두면 좋은 것</h3>
          <ul>
            {desktop ? (
              <li>쓰는 글은 이 Mac에 저장되고, 문서 폴더의 블로그 보관함에도 마크다운 사본이 남아요.</li>
            ) : (
              <>
                <li>쓰는 글은 이 기기의 브라우저에 저장돼요. 다른 기기에서 이어 쓰려면 발행하거나 .md 파일로 내보내 주세요.</li>
                <li>Safari는 오래 열지 않은 사이트의 저장 공간을 비울 수 있어요. 오래 둘 글은 발행하거나 내보내 두세요.</li>
              </>
            )}
            <li>사진은 붙여 넣거나 끌어 놓으세요. 긴 변을 1600px로 줄여 두었다가 발행할 때 함께 올려요.</li>
            <li>왼쪽 ⋮⋮ 손잡이를 끌면 블록을 옮길 수 있어요. 누르면 블록이 골라지고 종류 바꾸기, 복제, 퇴고, 삭제 메뉴가 열려요.{desktop && ' 그 블록만 AI에게 부탁할 수도 있어요.'}</li>
          </ul>
        </section>
      )}
    </div>
  );
}
