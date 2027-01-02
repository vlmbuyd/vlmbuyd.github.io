/**
 * content 폴더의 마크다운 앞머리(frontmatter) 형식.
 * 형식이 틀리면 빌드할 때 어느 파일의 어느 칸이 틀렸는지 알려 줍니다.
 */
import { z } from 'zod';
import { SHARE_NOTES, SHARE_TALKS, type ShareNoteId, type ShareTalkId } from '../data/shares';

export const CATEGORIES = ['article', 'study', 'journal', 'review'] as const;
export type Category = (typeof CATEGORIES)[number];

export const postSchema = z.object({
  title: z.string(),
  description: z.string().optional(),
  date: z.coerce.date(),
  updated: z.coerce.date().optional(),
  category: z.enum(CATEGORIES),
  /** 앞의 두 개가 카드에 다는 카테고리입니다. 핵심인 말부터 두 개 이상 적습니다(src/lib/cardTags.ts). */
  tags: z.array(z.string()).default([]),
  /** 시리즈(책장) 이름. content/series 의 파일 이름과 같아야 합니다. */
  series: z.string().optional(),
  seriesOrder: z.number().optional(),
  /** 제목의 머리 표시가 시리즈와 같아도 넣지 않기로 한 글이면 true (src/lib/seriesMatch.ts) */
  standalone: z.boolean().optional(),
  /** 예전 형식의 키워드 하나. 새 글은 keywords 를 씁니다. */
  keyword: z.string().optional(),
  /** 정리 노트의 키워드. 책장 목록에서 제목 아래 손글씨 해시태그(#불변성)로 보여 줍니다. */
  keywords: z.array(z.string()).default([]),
  /** 썸네일 그림을 직접 고르고 싶을 때. src/lib/doodles.ts 의 이름 */
  motif: z.string().optional(),
  /** 썸네일 배경 색연필 색. design-system/tokens.ts 의 PENCILS 이름 */
  color: z.string().optional(),
  /** 썸네일로 쓸 사진. public 기준 경로. 회고처럼 그날의 사진이 어울리는 글에 씁니다. */
  photo: z.string().optional(),
  /** 썸네일에 그림 대신 손으로 다시 그린 프로젝트 로고를 쓸 때. src/components/ProjectLogo.tsx 의 이름 */
  logo: z.string().optional(),
  draft: z.boolean().default(false),
  /** 감상문에 스포일러가 있으면 true. 본문을 가린 채로 보여 줍니다. */
  spoiler: z.boolean().default(false),
  review: z
    .object({
      title: z.string(),
      kind: z.enum(['movie', 'anime', 'book', 'drama', 'etc']),
      rating: z.number().min(0).max(5).optional(),
    })
    .optional(),
  /**
   * 한 글을 다른 목록에도 함께 놓을 때. 예: 서재의 감상평을 글 탭의 회고(떠도는 생각들)에도 꽂아 둡니다.
   * 카드는 같은 글로 이어지고, photo 를 적으면 그 목록에서만 다른 사진을 씁니다.
   */
  alsoIn: z.object({ category: z.enum(CATEGORIES), photo: z.string().optional() }).optional(),
  /** 원문 주소 (velog에서 가져온 글) */
  source: z.string().optional(),
  velogThumbnail: z.string().optional(),
});

export const seriesSchema = z.object({
  title: z.string(),
  description: z.string(),
  /** study: 공부 기록 책, writing: 연재 글 묶음 */
  kind: z.enum(['study', 'writing']).default('study'),
  motif: z.string().optional(),
  color: z.string().optional(),
  order: z.number().default(100),
  status: z.enum(['writing', 'done', 'planned']).default('writing'),
  /** 공부하며 그린 컨셉맵이나 보드. 시리즈 페이지에서 크게 펼쳐 볼 수 있습니다. */
  maps: z.array(z.object({ title: z.string(), note: z.string().optional(), id: z.string().regex(/^[a-z0-9-]+$/) })).default([]),
  // 노트를 장이나 주제로 나눌 때 씁니다. from~to는 노트의 seriesOrder 범위, orders는 그 번호를 직접 고를 때 씁니다.
  // part 를 적으면 그 장은 parts 의 몇 번째 부(1부터)에 묶입니다. 시리즈 페이지에서 왼쪽 카드가 부, 오른쪽이 그 부의 장들이 됩니다.
  chapters: z.array(z.object({ title: z.string(), from: z.number().optional(), to: z.number().optional(), orders: z.array(z.number()).optional(), note: z.string().optional(), art: z.string().optional(), part: z.number().int().positive().optional() })).default([]),
  /** 장을 다시 큰 묶음(책의 부)으로 묶을 때 씁니다. */
  parts: z.array(z.object({ title: z.string(), note: z.string().optional(), art: z.string().optional() })).default([]),
  /** 스터디를 한 기간. YYYY-MM. to 가 없으면 진행 중입니다. */
  period: z.object({ from: z.string().regex(/^\d{4}-\d{2}$/), to: z.string().regex(/^\d{4}-\d{2}$/).optional() }).optional(),
  /** 스터디에서 질문과 답변으로 이어 간 토론. src/data/embeds 의 JSON 파일 이름 */
  thread: z
    .object({
      file: z.string(),
      title: z.string(),
      note: z.string().optional(),
      repo: z.string(),
      topics: z.array(z.object({ id: z.string(), title: z.string() })),
    })
    .optional(),
  /**
   * 블로그에 올린 글을 묶어 카드 옆에 설명을 붙입니다. posts 는 글의 파일 이름(아이디)이고,
   * 한 묶음에 카드 한두 장을 둡니다. label 은 손글씨 머리말, note 는 어떤 관점으로 무엇을 정리한 글인지 적습니다.
   * 묶음에 들지 않은 글은 맨 뒤에 카드만 놓습니다.
   */
  postGroups: z.array(z.object({ posts: z.array(z.string()).min(1), label: z.string().optional(), note: z.string() })).default([]),
  /**
   * 이 공부를 주제로 한 발표. 활동 페이지의 발표 기록(activity 는 활동 파일 이름, title 은 발표 제목)을 그대로 가져와
   * 시리즈 페이지에도 같은 모양으로 보여 줍니다. 슬라이드, 영상, 사진은 활동 쪽 한 곳에서만 고칩니다.
   */
  talks: z.array(z.object({ activity: z.string(), title: z.string() })).default([]),
  /** 스터디에서 함께 읽은 교재 */
  book: z.object({ title: z.string(), author: z.string(), publisher: z.string().optional(), href: z.string().url().optional(), read: z.string().optional() }).optional(),
});

/** 일기: 손으로 쓴 일기, 휴대폰에 적어 둔 메모, 하루 회고. 날짜가 곧 파일 이름입니다. */
export const notebookSchema = z.object({
  date: z.coerce.date(),
  /** 글쓴이의 말로 붙일 만한 제목이 있을 때만 둡니다. 없으면 첫 문장이 제목 역할을 합니다. */
  title: z.string().optional(),
  from: z.enum(['notebook', 'memo', 'team']).default('notebook'),
  /** 날짜 옆에 덧붙일 말 (예: 2023년 회고, 오후 8시 38분) */
  when: z.string().optional(),
});

/** 사례 옆에 놓는 화면이나 그래프. src 는 public 기준 경로이고, mp4면 같은 이름의 webp가 첫 장면이 됩니다. */
const caseMedia = z.object({
  src: z.string().optional(),
  alt: z.string().optional(),
  caption: z.string().optional(),
  /** 본문의 ```sketch 그림을 그대로 가져옵니다. 그 그림의 caption 을 적습니다. 그림을 두 번 적지 않으려는 자리입니다. */
  sketch: z.string().optional(),
  /** 여러 단계와 도구가 얽힌 흐름은 화면 색과 폭에 맞춰 코드로 그립니다. src 에는 긴 글과 공유에 쓰는 같은 그림을 적습니다. */
  diagram: z.enum(['workflow']).optional(),
  /** 그림 대신 앞뒤 비율을 단계마다 견주는 막대. 숫자는 백분율입니다. */
  compare: z
    .object({ before: z.string(), after: z.string(), rows: z.array(z.object({ label: z.string(), before: z.number(), after: z.number() })) })
    .optional(),
}).refine((m) => [m.src, m.compare, m.sketch].filter(Boolean).length === 1 && (!m.src || !!m.alt) && (!!m.sketch || !!m.caption), '그림(src, alt), 막대(compare), 본문 그림(sketch) 가운데 하나만 적고, 그림과 막대에는 설명(caption)을 적어 주세요.')
  .transform((m) => ({ ...m, caption: m.caption ?? m.sketch! }));

/**
 * 문제에서 결과까지 생각이 흘러간 순서 한 줄.
 * step 은 문제, 원인, 판단, 가설, 단점, 결과처럼 짧은 이름표입니다.
 * 비교한 방법이 여럿이면 text 대신 options 에 적고, 고른 것은 mark: pick, 버린 것은 mark: drop 으로 표시합니다.
 * 까닭은 why 한 문장으로 적거나, 얻는 것(gain)과 잃는 것(cost)으로 나눠 적습니다.
 */
const flowOption = z
  .object({ name: z.string(), mark: z.enum(['pick', 'drop']).optional(), why: z.string().optional(), gain: z.string().optional(), cost: z.string().optional() })
  .refine((o) => (o.why ? !o.gain && !o.cost : !!o.gain && !!o.cost), 'why 하나만 적거나 gain 과 cost 를 함께 적어 주세요.');
const flowStep = z.object({
  step: z.string(),
  text: z.string().optional(),
  options: z.array(flowOption).default([]),
}).refine((f) => !!f.text !== f.options.length > 0, 'text 와 options 가운데 하나만 적어 주세요.');

/** 논의 기록의 실제 화면. 글로는 떠오르지 않을 때만 넣고, 그린 그림이나 예시로 대신하지 않습니다. */
const talkPicture = z.object({ title: z.string(), src: z.string(), alt: z.string(), caption: z.string().optional() }).strict();

/**
 * 회의나 코드 리뷰에서 여러 방법을 비교하고 결정한 기록 하나. 목록에는 title 만, 누르면 lead 와 비교한 방법, 나눈 대화가 보입니다.
 * 대화(said)는 원문 인용이 아니라 기록에서 군말을 덜어 낸 말입니다. 기록에 없는 말은 더하지 않고, 팀원은 이름 없이 역할로만 적습니다.
 */
const talk = z.object({
  /** 주소(#talk-id)와 회사별 페이지가 가리키는 이름 */
  id: z.string().regex(/^[a-z][a-z0-9-]*$/),
  /** 제품 판단, 기술 토론처럼 묶음의 이름 */
  kind: z.string(),
  /** 목록에 보이는 이름. 묻는 말 대신 무엇을 결정했는지 적습니다. */
  title: z.string(),
  /** 펼쳤을 때 맨 위에 나오는 한 문장 */
  lead: z.string(),
  /** 글보다 먼저 보여 줄 실제 화면. 두 장이면 나란히 놓습니다. */
  pictures: z.array(talkPicture).max(2).default([]),
  /** 고민, 비교한 방법, 결정, 이후 */
  flow: z.array(flowStep).min(3),
  /** 결정하기까지 나눈 말을 오간 차례대로. main 은 접었을 때도 보이는 글쓴이의 말, when 은 사이가 벌어진 자리의 짧은 설명 */
  said: z
    .array(z.object({ who: z.enum(['나', '팀원', 'FE 팀원', 'BE 팀원']), text: z.string(), main: z.boolean().default(false), when: z.string().optional() }).strict())
    .min(1)
    .refine((all) => all.filter((x) => x.main).length === 1 && all.every((x) => !x.main || x.who === '나'), '먼저 보여 줄 말(main: true)을 글쓴이의 말에서 하나만 골라 주세요.'),
  /** 블로그 글이면 href 를 /posts/ 로 시작하는 주소로 적습니다. */
  source: z.object({ label: z.string(), href: z.string().regex(/^(https?:\/)?\//).optional() }),
  /** 이어지는 사례 번호(03) */
  see: z.string().regex(/^\d{2}$/).optional(),
});

export const projectSchema = z.object({
  title: z.string(),
  tagline: z.string(),
  /** 서비스와 맡은 일을 짧게. 이력서와 회사별 페이지의 '이전 프로젝트'에도 같은 글이 나옵니다. */
  summary: z.string(),
  /** 대표 숫자. 회사별 페이지의 '이전 프로젝트'에 함께 나옵니다. */
  numbers: z.array(z.object({ value: z.string(), label: z.string() })).max(3).default([]),
  period: z.string(),
  /** 정렬용 시작일 */
  start: z.coerce.date(),
  type: z.enum(['team', 'personal']),
  role: z.string().optional(),
  team: z.string().optional(),
  stack: z.array(z.string()).default([]),
  highlights: z.array(z.string()).default([]),
  /** 이 서비스로 할 수 있는 일. 상세 페이지 첫머리에 보여 줍니다. */
  features: z.array(z.object({ title: z.string(), body: z.string(), src: z.string().optional(), alt: z.string().optional() })).default([]),
  links: z.array(z.object({ label: z.string(), href: z.string() })).default([]),
  motif: z.string().optional(),
  color: z.string().optional(),
  /** 손으로 다시 그린 로고. src/components/ProjectLogo.tsx 의 이름 */
  logo: z.string().optional(),
  featured: z.boolean().default(false),
  /** 진행 중인 프로젝트에 붙이는 짧은 말 (예: 배포 준비 중) */
  status: z.string().optional(),
  order: z.number().default(100),
  /** 이 프로젝트를 만든 활동. content/activities 의 파일 이름 */
  activity: z.string().optional(),
  /** 실제 화면. public 폴더 기준 경로 (예: /archive/knot/knot-landing.mp4) */
  cover: z.string().optional(),
  /** 카드에서 화면을 보여 줄 틀. browser: 웹, phone: 모바일, app: 데스크톱 앱 */
  frame: z.enum(['browser', 'phone', 'app', 'bare']).default('browser'),
  /** 왜 만들었는지. 서비스를 쓰는 사람마다 겪던 불편을 나란히 적습니다. */
  background: z.object({ note: z.string().optional(), items: z.array(z.object({ title: z.string(), body: z.string() })).min(1).max(3) }).optional(),
  /** 휴대폰 화면 묶음 위에 적는, 서비스로 무엇을 할 수 있는지 한두 문장 */
  /** 휴대폰 화면 묶음의 제목. 그 서비스에서 무엇을 하는 화면인지 적습니다. */
  screensTitle: z.string().optional(),
  screensNote: z.string().optional(),
  /** 상세 페이지에 함께 보여 줄 화면들 */
  shots: z
    .array(
      z.object({
        src: z.string(),
        alt: z.string(),
        caption: z.string().optional(),
        /** title 과 body 를 적으면 화면마다 설명을 곁들인 안내(ScreenTour)로 보여 줍니다. frame 이 phone 이면 한 줄로 나란히 놓습니다(PhoneScreens). */
        title: z.string().optional(),
        body: z.string().optional(),
        /** 이 기능을 쓰는 순서. `Tab` 처럼 감싼 말은 키보드 키로 그립니다. */
        steps: z.array(z.string()).default([]),
        /** 화면에 나온 내용이 예시일 때처럼 작게 덧붙일 말 */
        note: z.string().optional(),
        link: z.object({ label: z.string(), href: z.string() }).optional(),
      }),
    )
    .default([]),
  /** false면 사례 페이지 없이 아카이브에만 실립니다. */
  caseStudy: z.boolean().default(true),
  /** 이 프로젝트에서 가장 보여 주고 싶은 한 가지. label 을 적으면 제목 위의 작은 말을 바꿉니다. body 를 비우면 프로젝트 목록의 카드에만 title 이 나옵니다. */
  point: z.object({ label: z.string().optional(), title: z.string(), body: z.string().optional(), photo: z.object({ src: z.string(), alt: z.string(), caption: z.string().optional() }).optional() }).optional(),
  /** 아카이브 항목을 눌렀을 때 갈 곳. 없으면 사례 페이지나 첫 링크로 갑니다. */
  archiveHref: z.string().optional(),
  /**
   * 본문의 "## 01. 제목" 절마다 순서대로 붙이는 정보.
   * lead 는 목록과 첫머리에 보일 한두 문장,
   * reads 는 같은 이야기를 더 길게 쓴 블로그 글이나 발표입니다.
   * flow 를 적으면 프로젝트 페이지, 회사별 지원 페이지, PDF 에 같은 틀의 사례로 나옵니다.
   * 이때 본문의 묶음 제목 "### 선택한 이유" 아래 "#### 질문?" 은 누르면 펼쳐지는 질문이 됩니다.
   */
  parts: z
    .array(
      z.object({
        /** 사례 페이지의 주소. 비우면 순서대로 01, 02 가 됩니다. 앞의 사례를 빼도 이미 나간 링크가 열리도록 예전 주소를 적어 둡니다. */
        slug: z.string().regex(/^\d{2}$/).optional(),
        lead: z.string().optional(),
        /** 사례를 부르는 짧은 이름. 목차, 사례 위의 이름표, 시트, PDF 가 모두 이 말을 씁니다. 제목에 그대로 나오는 말로 적습니다. */
        short: z.string(),
        /** 첫 화면에 놓는 해결 한 줄. flow 의 문제, 결과와 함께 세 줄로 나오고, 나머지 과정은 펼쳐야 보입니다. */
        solved: z.string().optional(),
        /** 대표 숫자 한두 개. 이름표만 읽어도 뜻이 통하는 것만 적고, 설명이 필요하면 질문의 답에 적습니다. */
        numbers: z.array(z.object({ value: z.string(), label: z.string() })).max(2).default([]),
        flow: z.array(flowStep).default([]),
        media: caseMedia.optional(),
        /** media 아래에 이어 놓는 그림. 사례 하나에 둘까지만 둡니다. */
        pictures: z.array(caseMedia).max(1, '사례 카드의 그림은 media 까지 두 장이면 충분합니다.').default([]),
        /** PDF 에 함께 실을 질문. 본문의 "#### 질문?" 을 그대로 적습니다. 나머지 질문은 웹에서만 봅니다. */
        deep: z.array(z.string()).default([]),
        reads: z
          .array(z.object({ label: z.string(), href: z.string(), type: z.enum(['blog', 'talk', 'code', 'pr']).default('blog'), note: z.string().optional() }))
          .default([]),
      }),
    )
    .default([]),
  /** 논의 기록을 어디서 어떻게 골랐는지 알리는 한두 문장 */
  talksIntro: z.string().optional(),
  talks: z.array(talk).default([]),
  /** 사례로 다루지 않았지만 함께 한 일 */
  extras: z.array(z.object({ text: z.string(), links: z.array(z.object({ label: z.string(), href: z.string() })).default([]) })).default([]),
});

/** 다른 프로젝트나 사례를 가리키는 이름. knot 은 프로젝트, knot/03 은 그 프로젝트의 세 번째 사례입니다. */
export const LOGO_FILE = /^\/brand\/companies\/[a-z0-9-]+\.(svg|png|webp)$/;
const caseRef = z.string().regex(/^[a-z0-9-]+\/\d{2}$/, '프로젝트/두 자리 번호로 적어 주세요. 예: knot/03');

/**
 * 회사에 지원할 때 건네는 포트폴리오. content/applications 의 파일 하나가 웹 페이지와 PDF 하나가 됩니다.
 * 사례의 내용은 프로젝트 파일에만 있고, 여기에는 어떤 사례를 어떤 순서로 왜 보여 줄지만 적습니다.
 */
export const applicationSchema = z.object({
  /** 쓰는 중이면 true. 개발 서버에서만 보이고 배포하지 않습니다. */
  draft: z.boolean().default(false),
  /** 비우면 회사를 정하지 않은 공통 포트폴리오입니다. */
  company: z.string().optional(),
  position: z.string().optional(),
  /** 회사가 공개한 공식 로고 파일. public/brand/companies 에 두고 /brand/companies/daangn.svg 처럼 적습니다. 직접 그리거나 색을 바꾸지 않고, 파일이 없으면 비워 둡니다(회사 이름이 글자로 나옵니다). */
  logo: z.string().regex(LOGO_FILE, '/brand/companies/<이름>.svg 처럼 적어 주세요. svg, png, webp 를 쓸 수 있습니다.').optional(),
  /** 채용 공고 주소 */
  jd: z.string().url().optional(),
  headline: z.string(),
  /** 회사 로고를 블로그 연필 낙서로 다시 그린 그림. 낙서 이름과 색연필 색으로 고릅니다. 관리 카드, 상세 페이지, PDF 표지가 함께 씁니다. */
  art: z.object({ motif: z.string(), color: z.string().optional() }).optional(),
  /** 이력서의 소개와 같은 말로 적습니다. links 에는 그 말을 바로 확인할 수 있는 글(href)이나 아래 사례(case)를 둡니다. */
  intro: z
    .array(
      z.object({
        title: z.string(),
        body: z.string(),
        /** short 는 PDF 의 한 줄에 놓을 짧은 이름입니다. 비우면 label 을 씁니다. */
        links: z.array(z.union([z.object({ label: z.string(), short: z.string().optional(), href: z.string() }).strict(), z.object({ label: z.string(), short: z.string().optional(), case: caseRef }).strict()])).default([]),
      }),
    )
    .min(1),
  /** 어떻게 일해 왔는지. title 과 answer 만 화면에 나옵니다. want 는 공고의 어느 문장을 보고 골랐는지 남기는 메모, cases 는 아래 사례의 ref 입니다. answer 에는 [말](주소)로 근거를 겁니다. 주소는 블로그 글과 프로젝트, 아래 사례(#knot/01), 결정 기록(#talk/ab-test), 공부(#notes)입니다. */
  fit: z.array(z.object({ want: z.string().optional(), title: z.string(), answer: z.string(), cases: z.array(z.string()).default([]) })).default([]),
  cases: z
    .array(
      z.object({
        ref: caseRef,
        /** 이 회사에 보여 줄 때 덧붙이는 한 문단. 사례의 요약(lead) 자리에 놓입니다. */
        angle: z.string().optional(),
        /** PDF 에 함께 실을 질문. 비우면 프로젝트 파일의 deep 을 따르고, [] 로 적으면 질문은 웹에서만 봅니다. */
        deep: z.array(z.string()).optional(),
        /** 회사별 웹 페이지에서 보여 줄 질문. 비우면 본문의 질문을 모두 보여 줍니다. */
        questions: z.array(z.string()).optional(),
      }),
    )
    .min(1),
  /** 함께 보여 줄 논의 기록. 프로젝트/기록 이름으로 적습니다. 예: knot/ab-test */
  talks: z.array(z.string().regex(/^[a-z0-9-]+\/[a-z][a-z0-9-]*$/)).default([]),
  /** more 묶음의 제목. 비우면 "다른 프로젝트"로 나옵니다. */
  moreTitle: z.string().default('다른 프로젝트'),
  /** 목차에 쓰는 more 묶음의 짧은 이름. moreTitle 에 그대로 나오는 말로 적고, 비우면 moreTitle 을 씁니다. */
  moreShort: z.string().optional(),
  /** more 묶음을 왜 함께 보여 주는지 제목 아래에 적는 한두 문장 */
  moreLead: z.string().optional(),
  /** more 묶음을 바로 아래에 둘 사례. 주제가 겹치는 사례가 있을 때만 적고, 비우면 사례와 결정이 모두 끝난 뒤에 둡니다. */
  moreAfter: z.string().optional(),
  /** 사례로 풀지 않고 카드 한 장으로 소개할 프로젝트. ref 는 content/projects 의 파일 이름입니다. 소개는 src/data/shares.ts 를 따르고, 이 회사에서만 달리 말할 때 what 과 did 를 적습니다. */
  more: z
    .array(z.object({ ref: z.string(), what: z.string().optional(), did: z.string().optional() }).strict())
    .default([]),
  /** 맨 아래에 두는 발표와 공부한 주제. 이름과 소개는 src/data/shares.ts 에 있고, 여기서는 공고에 맞는 것만 고릅니다. */
  shares: z
    .object({
      talks: z.array(z.enum(Object.keys(SHARE_TALKS) as [ShareTalkId, ...ShareTalkId[]])).default([]),
      notes: z.array(z.enum(Object.keys(SHARE_NOTES.lines) as [ShareNoteId, ...ShareNoteId[]])).default([]),
    })
    .strict()
    .default({ talks: [], notes: [] }),
});

/** 개발자가 아닌 분께 보여 주는 소개. content/profiles/story.md 하나가 웹 포트폴리오와 이력서 PDF 가 됩니다. */
export const storySchema = z
  .object({
    /** 이름 옆에 적는 쉬운 직무 이름 */
    role: z.string(),
    headline: z.string(),
    lead: z.string(),
    /** 할 줄 아는 일. body 는 이력서와 웹에 함께, story(배경과 과정)와 media 는 웹에만 나옵니다. go 는 링크에 적는 말이고, 보여 줄 사진이 없으면 motif 에 낙서 이름을 적습니다. */
    can: z
      .array(z.object({ title: z.string(), value: z.string(), label: z.string(), body: z.string(), story: z.string(), href: z.string(), go: z.string(), media: z.object({ src: z.string(), alt: z.string() }).strict().optional(), motif: z.string().optional() }).strict())
      .min(1),
    /** 자세히 보여 줄 프로젝트. ref 는 content/projects 의 파일 이름이고, 이름, 기간, 그림은 그 파일에서 읽습니다. */
    works: z
      .array(
        z
          .object({
            ref: z.string(),
            what: z.string(),
            body: z.string(),
            role: z.string(),
            team: z.string(),
            /** true 면 프로젝트 파일의 기능 영상(features)을 함께 보여 줍니다. */
            demo: z.boolean().default(false),
            numbers: z.array(z.object({ value: z.string(), label: z.string() }).strict()).default([]),
          })
          .strict(),
      )
      .min(1),
    more: z.array(z.object({ ref: z.string(), what: z.string(), did: z.string() }).strict()).default([]),
    /** 개발로 해결한 문제. at 은 프로젝트 이름, terms 는 개발자가 알아볼 용어, story 는 웹에만 덧붙이는 말입니다. */
    craft: z
      .array(
        z
          .object({
            title: z.string(),
            at: z.string(),
            problem: z.string(),
            solve: z.string(),
            result: z.string(),
            story: z.string().optional(),
            terms: z.string(),
            href: z.string(),
            media: z.object({ src: z.string(), alt: z.string() }).strict(),
          })
          .strict(),
      )
      .default([]),
    startup: z
      .object({
        lead: z.string(),
        href: z.string(),
        steps: z.array(z.object({ ref: z.string().optional(), period: z.coerce.string(), title: z.string(), what: z.string(), body: z.string() }).strict()).min(1),
      })
      .strict(),
    /** mark 는 활동 그림(ActivityMark)의 이름, motif 는 낙서 이름입니다. */
    path: z.array(z.object({ period: z.string(), title: z.string(), note: z.string(), body: z.string(), href: z.string(), mark: z.string().optional(), motif: z.string().optional() }).strict()).default([]),
    tools: z.array(z.object({ name: z.string(), items: z.string() }).strict()).default([]),
  })
  .strict();

const link = z.object({ label: z.string(), href: z.string() });

export const viewSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('youtube'), id: z.string() }),
  z.object({ type: z.literal('figma') }),
  z.object({ type: z.literal('drive') }),
  z.object({ type: z.literal('iframe'), src: z.string().optional() }),
  z.object({ type: z.literal('doc'), file: z.string(), lang: z.string().optional() }),
  /** public 아래에 둔 PDF나 구글 드라이브 파일. 브라우저의 PDF 뷰어로 이 자리에서 엽니다. */
  z.object({ type: z.literal('pdf'), src: z.string().optional() }),
  /** 크게 그린 그림(컨셉맵 등). 누르면 확대해 끌어 볼 수 있습니다. */
  z.object({ type: z.literal('image'), src: z.string(), alt: z.string().optional() }),
]);

/** 오픈소스에 기여하기 전에 분석하고, 기여한 뒤에 결과를 적는 글 */
export const openSourceSchema = z.object({
  /** 기여할 저장소 이름 */
  project: z.string(),
  title: z.string(),
  description: z.string(),
  /** 걸어온 길의 오픈소스 기여에서 제목 아래에 보이는 한 문장 */
  detail: z.string(),
  date: z.coerce.date(),
  /** review: 올리기 전 검토 중(검색에 나오지 않음), open: PR을 올림, merged: 병합됨 */
  status: z.enum(['review', 'open', 'merged']),
  /** 올린 PR 주소 */
  pr: z.string().optional(),
  motif: z.string().optional(),
  color: z.string().optional(),
});

export const activitySchema = z.object({
  title: z.string(),
  /** 짧은 이름. 프로젝트 페이지의 "어디서" 칸에 씁니다. */
  short: z.string(),
  role: z.string(),
  period: z.string(),
  start: z.coerce.date(),
  kind: z.enum(['program', 'club', 'project']),
  summary: z.string(),
  motif: z.string().optional(),
  color: z.string().optional(),
  order: z.number().default(100),
  /** 프로젝트 쪽 activity 와 별개로, 이 활동에서 만든 것으로 함께 보여 줄 프로젝트 */
  projectIds: z.array(z.string()).default([]),
  /** group 에 기록 묶음의 이름을 적으면 그 묶음의 항목 수를 세어 보여 줍니다. */
  stats: z.array(z.object({ value: z.string().optional(), group: z.string().optional(), unit: z.string().default(''), label: z.string() })).default([]),
  links: z.array(link).default([]),
  /**
   * 구역을 보여 줄 순서. talk, projects, light, thread:<파일>, group:<묶음 이름>.
   * 비워 두면 발표 영상, 프로젝트, 질문과 답변, 기록 묶음 순서로 보여 줍니다.
   */
  sections: z.array(z.string()).optional(),
  /** sections 에 part:<이름> 으로 넣는 큰 구역의 제목과 설명 */
  parts: z.array(z.object({ name: z.string(), eyebrow: z.string(), note: z.string().optional() })).optional(),
  /** 맨 위에 크게 보여 줄 발표 영상 */
  talk: z
    .object({
      title: z.string(),
      event: z.string(),
      youtube: z.string(),
      description: z.string(),
      points: z.array(z.string()).default([]),
      related: z.array(link).default([]),
    })
    .optional(),
  /** 스터디에서 남긴 질문과 답변 묶음. src/data/embeds 의 JSON 파일 이름 */
  threads: z
    .array(
      z.object({
        file: z.string(),
        title: z.string(),
        note: z.string().optional(),
        repo: z.string(),
        topics: z.array(z.object({ id: z.string(), title: z.string() })),
      }),
    )
    .default([]),
  /** 기록 묶음. href가 velog 글이면 블로그로 옮겨 온 글로 바로 연결합니다. */
  records: z
    .array(
      z.object({
        group: z.string(),
        note: z.string().optional(),
        /** talk: 이 묶음 맨 위에 발표 영상을 함께 보여 줍니다. */
        feature: z.enum(['talk']).optional(),
        /** cards: 블로그로 옮겨 온 글이면 썸네일 카드로 보여 줍니다. */
        /** levels: 항목의 level마다 줄을 나눠 타임라인처럼 보여 줍니다. */
        /** studies: 스터디마다 그림을 붙인 카드로 보여 주고, 아래 스터디 구역으로 이어 줍니다. */
        /** missions: 미션마다 번호를 붙이고, 고민한 것과 배운 것을 나눠 보여 줍니다. */
        /** screens: 휴대폰 화면(photo)을 쓰는 차례대로 나란히 보여 줍니다. */
        display: z.enum(['list', 'cards', 'levels', 'studies', 'missions', 'screens']).default('list'),
        /** 이 묶음 왼쪽에 둘 손그림 이름 (src/lib/doodles.ts) */
        art: z.string().optional(),
        /** 묶음 제목 위에 작게 붙는 말 (예: STUDY 01) */
        eyebrow: z.string().optional(),
        /** 회고에서 찾은 문제와 다음 레벨의 액션 아이템 */
        lessons: z
          .array(z.object({ label: z.string(), found: z.string(), action: z.string(), result: z.string(), links: z.array(link).default([]) }))
          .default([]),
        /** 같은 이름의 상위 구역 아래에 묶어 보여 줍니다. */
        part: z.string().optional(),
        /** 시리즈 이름. 아래 items 에 적지 않은 그 시리즈의 글을 저절로 이어 놓습니다. */
        series: z.string().optional(),
        items: z.array(
          z.object({
            /** 블로그 글로 이어진 항목은 비워 두면 글 제목을 그대로 씁니다. 일부러 줄여 부를 때만 적습니다. */
            title: z.string().optional(),
            href: z.string().optional(),
            note: z.string().optional(),
            meta: z.coerce.string().optional(),
            level: z.string().optional(),
            /** studies 카드에 그릴 손그림 이름 */
            art: z.string().optional(),
            /** missions: 미션에서 고민한 것 */
            wrestled: z.string().optional(),
            /** missions: 리뷰와 미션에서 배운 것 */
            learned: z.string().optional(),
            extra: z.array(link.extend({ embed: z.boolean().optional() })).default([]),
            presentation: z.enum(['demo', 'functional']).optional(),
            photo: z.object({ src: z.string(), alt: z.string() }).optional(),
            /** 이 페이지 안에서 바로 열어 볼 방법 */
            view: viewSchema.optional(),
          }),
        ),
      }),
    )
    .default([]),
});
