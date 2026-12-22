/**
 * 지도 카드에 딸린 개념 설명 파일을 나눕니다. (content/maps/concepts/시리즈.md)
 *
 *   ## TCP {tcp}
 *   설명 마크다운
 *
 *   [노트의 소제목](노트 주소#소제목)     ← 마지막 줄에 홀로 있는 링크가 "노트에서 자세히 보기"가 됩니다
 *
 * {이름} 은 지도 카드의 id 와 같습니다. 여러 지도가 같은 설명을 함께 씁니다.
 */
export type ConceptSource = { id: string; title: string; body: string; note?: { href: string; label: string } };

export function parseConcepts(text: string): ConceptSource[] {
  const out: ConceptSource[] = [];
  for (const part of text.replace(/<!--[\s\S]*?-->/g, '').split(/^(?=## )/m)) {
    const head = /^## (.+?) \{([A-Za-z0-9_-]+)\}[ \t]*\n/.exec(part);
    if (!head) {
      if (part.trim()) throw Error(`개념 설명의 제목은 "## 이름 {카드-id}" 로 적어 주세요: ${part.trim().split('\n')[0]}`);
      continue;
    }
    if (out.some((c) => c.id === head[2])) throw Error(`개념 설명 {${head[2]}} 을 두 번 적었습니다.`);
    let body = part.slice(head[0].length).trim();
    const link = /(?:^|\n)\[([^\]\n]+)\]\((\/posts\/[^)\s]+)\)$/.exec(body);
    if (link) body = body.slice(0, link.index).trim();
    out.push({ id: head[2], title: head[1], body, note: link ? { label: link[1], href: link[2] } : undefined });
  }
  return out;
}
