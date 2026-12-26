'use client';

/**
 * 열어 둔 페이지가 없을 때(홈, 블로그 화면)의 채팅창.
 * 홈에서는 쓰던 글과 올라간 글의 제목만 가볍게 붙이고, 블로그 화면에서는 보고 있는 글과 쓰던 일기를 붙입니다.
 */
import { useCallback, useEffect, useState } from 'react';
import type { SitePage } from '@/lib/desktop';
import { CATEGORY_META } from '@/data/site';
import AssistPanel from '../editor/AssistPanel';
import { readMeta } from '../lib/frontmatter';
import type { Shelf } from '../lib/assist';
import type { Skill } from '../lib/skill';
import { screenStarters } from '../lib/starters';
import type { Draft } from '../lib/store';
import type { PostIndex } from '../Writer';
import { HOME, moveTalk, useChat, useTalk, type AssistTurn } from './chat';
import { SCREENS, titleOf } from './Sidebar';

const STARTERS = ['오늘 있었던 일을 회고로 쓰고 싶어. 먼저 물어봐 줘', '쓰던 글 중에서 먼저 끝낼 글을 골라 줘', '시리즈로 이어서 쓸 글감을 골라 줘', '개발 글의 뼈대를 잡아 줘'];
const MOST_DRAFTS = 15;
const MOST_POSTS = 80;

/** 화면 이름. 글이나 책처럼 안쪽 화면이면 그 화면의 제목을 씁니다. */
const nameOf = (page: SitePage) => SCREENS.find((x) => x.to === page.path)?.label ?? (page.title.split(/ [|:] /)[0] || page.path);

/** 글감을 고를 때 볼 가벼운 목록. 본문은 붙이지 않습니다. */
export function shelfOf(drafts: Draft[], posts: PostIndex[]): Shelf {
  const label = (c: string) => CATEGORY_META[c as keyof typeof CATEGORY_META]?.label ?? '글';
  return {
    drafts: [...drafts].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MOST_DRAFTS).map((d) => ({
      title: titleOf(d),
      kind: d.unplaced ? '자리를 정하지 않음' : `${label(readMeta(d.frontMatter).category)}${d.path ? ', 올라간 글을 고치는 중' : ''}`,
      at: new Date(d.updatedAt).toLocaleDateString('ko-KR'),
    })),
    posts: posts.filter((p) => p.path.startsWith('content/posts/')).slice(0, MOST_POSTS).map((p) => ({ title: p.title || p.slug, kind: label(p.category), series: p.series })),
  };
}

type Props = {
  skill: Skill | null;
  /** 블로그 화면을 보고 있는지 */
  site: boolean;
  drafts: Draft[];
  posts: PostIndex[];
  onCreate: (page: { title: string; body: string }) => Promise<string>;
};

export default function HomeChat({ skill, site, drafts, posts, onCreate }: Props) {
  const talk = useTalk(HOME);
  const { focus } = useChat();
  const [page, setPage] = useState<SitePage | null>(null);
  const [unpicked, setUnpicked] = useState('');
  const look = useCallback(async () => {
    const now = await window.studio.site.read().catch(() => null);
    setPage(now);
    return now;
  }, []);
  useEffect(() => {
    if (!site) return setPage(null);
    void look();
    // 화면을 옮겨 다 불러오면 다시 읽습니다.
    return window.studio.site.onState((s) => !s.loading && void look());
  }, [site, focus, look]);

  const diary = page?.diary ?? null;
  const picked = page && page.picked !== unpicked ? page.picked : '';
  const off = (id: string) => talk.field.off.includes(id);

  const ask = (text: string, again?: AssistTurn) => {
    void (async () => {
      const now = site ? await look() : null;
      const writing = now?.diary && !off('diary') ? now.diary : null;
      const screen = now && (!off('screen') || writing) ? { ...now, text: off('screen') ? '' : now.text, diary: writing } : undefined;
      await talk.ask({
        text,
        again: again?.id,
        picked: (again ? again.picked : picked) || undefined,
        title: '',
        diary: writing?.body,
        input: async () => ({ title: '', description: '', tags: [], body: '', keep: [], skill, home: true, screen, shelf: site || off('list') ? undefined : shelfOf(drafts, posts) }),
      });
    })();
    if (!again && page) setUnpicked(page.picked);
  };

  /** 쓰던 일기를 바꿉니다. 블로그에 올리는 일은 일기 창에서 직접 합니다. */
  const write = async (patch: { title?: string; body?: string; expect?: string }) => {
    const was = await window.studio.site.diary(patch).catch(() => null);
    if (!was) return '일기 쓰기 창이 열려 있을 때 넣을 수 있어요. 복사해서 붙여 넣어도 돼요.';
    if ('changed' in was) return '그 뒤에 일기를 고쳐서 바꾸지 않았어요. 복사해서 필요한 곳만 옮겨 주세요.';
    window.dispatchEvent(new Event('desktop:site-changed'));
    await look();
  };

  return (
    <AssistPanel
      talk={talk}
      starters={site ? screenStarters(page?.path ?? '/') : STARTERS}
      hint={diary ? '쓰던 일기를 보고 가볍게 다듬어요. 넣기를 누르기 전에는 일기가 바뀌지 않고, 올리기는 일기 창에서 직접 눌러요.'
        : site ? '보고 있는 화면의 글을 읽고 답해요. 화면을 누르면 채팅이 접히고 이야기는 이어져요.'
        : '열어 둔 페이지 없이 이야기해요. 써 준 글은 새 페이지로 만들 수 있어요.'}
      placeholder={picked ? '고른 글에 대해 부탁하기' : diary ? '쓰던 일기에 대해 부탁하기' : site ? '이 화면에 대해 부탁하기' : '무엇이든 부탁하기'}
      chips={site ? [
        ...(diary ? [{ id: 'diary', label: `쓰던 일기: ${diary.title || diary.date || '제목 없음'}`, title: '일기 쓰기 창에 적은 제목과 본문을 함께 보여 줘요.' }] : []),
        ...(page ? [{ id: 'screen', label: `보고 있는 화면: ${nameOf(page)}`, title: '화면에 보이는 글을 앞에서부터 6천 자까지 함께 보여 줘요.' }] : []),
      ] : [{ id: 'list', label: '쓰던 글과 올라간 글 목록', title: '제목과 종류, 시리즈 이름만 보여 줘요. 본문은 보내지 않아요.' }]}
      picked={picked}
      onUnpick={() => setUnpicked(page?.picked ?? '')}
      onAsk={ask}
      insert={(t) => t.diary !== undefined ? {
        label: '일기에 넣기',
        run: (x) => write({ body: x.reply!.insert!, expect: x.diary }),
        back: (x) => write({ body: x.diary, expect: x.reply!.insert! }),
      } : {
        label: '새 페이지로 만들기',
        run: async (x) => {
          const id = await onCreate({ title: x.reply!.title ?? '', body: x.reply!.insert! });
          moveTalk(HOME, id);
        },
      }}
      now={diary ? { title: diary.title } : undefined}
      onMeta={diary ? ({ title }) => write({ title }) : undefined}
    />
  );
}
