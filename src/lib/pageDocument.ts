import { isScalar, parseDocument } from 'yaml';
import type { PageSource } from './pageEdit';

export type Field = {
  key: string;
  label: string;
  section: string;
  value: string;
  single?: boolean;
  markdown?: boolean;
};

export type PageDocument = {
  fields: Field[];
  /** 서평이면 인용문마다 쪽수를 따로 고칩니다. */
  quotes?: boolean;
  serialize: (changes: Map<string, string>) => string;
};

const labels: Record<string, string> = {
  title: '제목', summary: '소개', description: '설명', tagline: '한 줄 소개', role: '맡은 일',
  team: '함께한 사람', short: '짧은 이름', period: '기간', author: '지은이', when: '덧붙인 말',
  highlights: '주요 경험', body: '설명', lead: '요약', caption: '사진 설명', line: '한 줄 평',
  points: '발표 요점', note: '설명', meta: '덧붙인 말', wrestled: '고민한 것', learned: '배운 것',
  found: '발견한 문제', action: '액션 아이템', result: '결과', text: '문장', why: '이유',
  gain: '얻는 것', cost: '잃는 것', proves: '보여 주는 역량', talksIntro: '논의 기록 소개',
};
const sections: Record<string, string> = {
  highlights: '주요 경험', point: '한눈에 보기', features: '주요 기능', shots: '화면', talk: '발표',
  parts: '구역', talks: '논의 기록', extras: '그 밖에 다듬은 일', records: '기록', chapters: '장', postGroups: '글 묶음', maps: '컨셉맵', thread: '토론',
};
const multiline = new Set(['summary', 'tagline', 'role', 'team', 'description', 'highlights', 'body', 'lead', 'caption',
  'line', 'points', 'note', 'wrestled', 'learned', 'found', 'action', 'result', 'text', 'why', 'gain', 'cost', 'talksIntro']);

function copyDocument(text: string, page: string): PageDocument {
  const all = JSON.parse(text);
  const source: Record<string, string> = all[page];
  const fields = Object.entries(source).map(([key, value]) => ({
    key, value, label: key, section: /^\d{4}년/.test(key) ? '연도별 소개' : '페이지 문구',
  }));
  return { fields, serialize(changes) {
    if (!changes.size) return text;
    const updated = { ...source };
    for (const field of fields) updated[field.key] = changes.get(field.key) ?? field.value;
    return JSON.stringify({ ...all, [page]: updated }, null, 2) + '\n';
  } };
}

type Slice = Field & { start: number; end: number; suffix?: string };

/** 원본의 값 위치만 기록합니다. YAML 전체를 다시 쓰면 링크, 주석, 날짜 표기까지 바뀝니다. */
export function pageDocument(text: string, source: Pick<PageSource, 'path' | 'part' | 'copy'>, keepSource = false): PageDocument {
  if (source.copy) return copyDocument(text, source.copy);
  const head = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text);
  if (!head) throw Error('파일의 머리말을 찾지 못했어요.');
  const offset = text.indexOf('\n') + 1;
  const frontMatter = head[1];
  const bodyStart = head[0].length;
  const doc = parseDocument(frontMatter);
  if (doc.errors.length) throw Error('머리말을 읽지 못했어요. 원본 파일을 확인해 주세요.');
  const fields: Slice[] = [];

  // 구역 식별자, 순서, 주소 등 다른 페이지가 참조하는 값은 편집 대상에서 뺍니다.
  function walk(value: unknown, path: (string | number)[], section: string) {
    if (Array.isArray(value)) {
      value.forEach((item, i) => {
        if (source.part && i !== source.part - 1) return;
        const name = path.length === 1 && !['shots', 'highlights'].includes(String(path[0]))
          ? item.group ?? item.name ?? item.title ?? (section + ' ' + (i + 1)) : section;
        walk(item, [...path, i], name);
      });
    } else if (value && typeof value === 'object') {
      for (const [key, child] of Object.entries(value)) {
        if (!path.length && source.part && key !== 'parts') continue;
        if (!Object.hasOwn(labels, key) && !Object.hasOwn(sections, key) && !['items', 'lessons', 'photo', 'flow', 'options', 'media'].includes(key)) continue;
        walk(child, [...path, key], path.length ? section : sections[key] ?? section);
      }
    } else if (typeof value === 'string') {
      const last = path.at(-1);
      const key = String(typeof last === 'number' ? path.at(-2) : last);
      const node = doc.getIn(path, true);
      if (!labels[key] || !isScalar(node) || !node.range) return;
      const [start, end] = node.range;
      const name = path.includes('items') && key !== 'title' ? doc.getIn([...path.slice(0, -1), 'title']) : '';
      // 블록 문자열은 값 범위에 헤더 주석과 다음 키 직전의 줄바꿈까지 포함됩니다.
      const block = node.type === 'BLOCK_LITERAL' || node.type === 'BLOCK_FOLDED';
      const raw = frontMatter.slice(start, end);
      const suffix = block ? (raw.match(/^[^\r\n#]*?([ \t]+#[^\r\n]*)/)?.[1] ?? '') + (raw.match(/(?:\r?\n)+$/)?.[0] ?? '') : '';
      fields.push({
        suffix, key: path.join('.'), section, value, start: offset + start, end: offset + end,
        label: name ? name + ' · ' + labels[key] : labels[key] + (typeof last === 'number' ? ' ' + (last + 1) : ''),
        single: !multiline.has(key),
      });
    }
  }
  walk(doc.toJS({ maxAliasCount: 0 }), [], '기본 정보');

  // 번호와 주석은 숨기고 각 사례의 제목과 본문만 따로 엽니다. 다른 사례의 주소는 그대로 유지합니다.
  const body = text.slice(bodyStart);
  const parts = source.path.startsWith('content/projects/') ? [...body.matchAll(/^## (\d+\.\s+)(.+)$/gm)] : [];
  function paragraph(start: number, end: number, section: string) {
    const part = body.slice(start, end);
    for (const block of part.matchAll(/<!--[^]*?-->|(?:(?!<!--)[^])+/g)) {
      if (block[0].startsWith('<!--')) continue;
      const raw = block[0].trim();
      if (!raw) continue;
      const at = bodyStart + start + block.index + block[0].indexOf(raw);
      const value = keepSource ? raw : raw.replace(/\\\r?\n/g, '\n').replace(/\r\n/g, '\n');
      fields.push({ key: 'body.' + at, section, label: '본문', markdown: true, value, start: at, end: at + raw.length });
    }
  }
  if (source.part && (parts.length < 2 || source.part > parts.length)) throw Error('해당 사례를 찾지 못했어요.');
  if (parts.length >= 2) {
    if (!source.part) paragraph(0, parts[0].index, '소개');
    parts.forEach((part, i) => {
      if (source.part && i !== source.part - 1) return;
      const section = part[1] + part[2];
      const end = part.index + part[0].length;
      const at = bodyStart + end;
      fields.push({ key: 'part.' + i, single: true, label: '제목', section, value: part[2], start: at - part[2].length, end: at });
      paragraph(end, parts[i + 1]?.index ?? body.length, section);
    });
  } else paragraph(0, body.length, '본문');

  return { fields, quotes: source.path.startsWith('content/books/'), serialize(changes) {
    let result = text;
    for (const field of fields.filter(f => changes.has(f.key)).sort((a, b) => b.start - a.start)) {
      const value = changes.get(field.key)!;
      if (field.value === value) continue;
      if (field.single && /[\r\n]/.test(value)) throw Error('한 줄로 쓰는 칸의 줄바꿈을 확인해 주세요.');
      const raw = field.markdown || field.key.startsWith('part.') ? value : JSON.stringify(value);
      result = result.slice(0, field.start) + raw + (field.suffix ?? '') + result.slice(field.end);
    }
    if (parts.length >= 2 && [...result.matchAll(/^## /gm)].length !== [...text.matchAll(/^## /gm)].length)
      throw Error('사례의 구분을 유지하려면 본문 소제목은 ###으로 시작해 주세요.');
    return result;
  } };
}
