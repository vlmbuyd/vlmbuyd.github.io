/** 제목으로 주소를 짓습니다. 한글은 그대로 두고 띄어쓰기는 - 로 바꿉니다. */
export function slugify(title: string) {
  return title
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}-]/gu, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}
