/**
 * HTTP 완벽 가이드 스터디판(vlmbuyd.github.io/http-study) 링크를 정확한 자리로 바꿉니다.
 *
 * 노트에는 사람도 AI 도 쉽게 쓸 수 있는 모양으로 적습니다.
 *   https://vlmbuyd.github.io/http-study/#p31      31쪽
 *   https://vlmbuyd.github.io/http-study/#u3/p60   절(u3)을 골라 60쪽 (두 절에 걸친 쪽)
 *   https://vlmbuyd.github.io/http-study/#u2       절 처음
 * 블로그는 이것을 스터디판이 아는 주소(#u2/pg-2-61)로 바꿔, 누르면 그 쪽의 '원문 대조' 버튼 자리로 갑니다.
 * 쪽수표는 src/data/http-study.json 이고, skills/study-notes/scripts/note.mjs sync-http-study 로 만듭니다.
 */
import data from '@/data/http-study.json';

type Unit = { u: number; sec: string; title: string; pages: [number, string][] };
const UNITS = data.units as unknown as Unit[];
const BASE = /^https?:\/\/vlmbuyd\.github\.io\/http-study\/?#(?:u(\d+)\/)?p(\d+)$/;

export function httpStudyHref(href: string) {
  const m = BASE.exec(href);
  if (!m) return href;
  const no = Number(m[2]);
  const units = m[1] != null ? UNITS.filter((u) => u.u === Number(m[1])) : UNITS;
  for (const u of units) {
    const hit = u.pages.find((p) => p[0] === no);
    if (hit) return `${data.site}#u${u.u}/pg-${hit[1]}`;
  }
  return href;
}
