'use client';

/** 열어 둔 페이지가 없을 때(홈, 블로그 화면)의 채팅창. 새로 쓴 글은 바로 페이지로 만들 수 있습니다. */
import AssistPanel from '../editor/AssistPanel';
import type { Skill } from '../lib/skill';
import { HOME, moveTalk, useTalk } from './chat';

const STARTERS = ['오늘 있었던 일을 회고로 쓰고 싶어. 먼저 물어봐 줘', '개발 글의 뼈대를 잡아 줘', '글감을 같이 골라 줘'];

export default function HomeChat({ skill, onCreate }: { skill: Skill | null; onCreate: (page: { title: string; body: string }) => Promise<string> }) {
  const talk = useTalk(HOME);
  return (
    <AssistPanel
      talk={talk}
      starters={STARTERS}
      hint="열어 둔 페이지 없이 이야기해요. 써 준 글은 새 페이지로 만들 수 있어요."
      placeholder="무엇이든 부탁하기"
      insertLabel="새 페이지로 만들기"
      onAsk={(text) => void talk.ask(text, async () => ({ title: '', description: '', tags: [], body: '', keep: [], skill, home: true }))}
      onInsert={async (t) => {
        talk.use(t, { insert: true, meta: true });
        const id = await onCreate({ title: t.reply!.title ?? '', body: t.reply!.insert! });
        moveTalk(HOME, id);
      }}
    />
  );
}
