export type DiaryDraft = { date: string; title: string; body: string };

type DiaryFiles = Pick<typeof import('@/app/maps/github'), 'readFile' | 'writeFile'>;

function diaryMarkdown({ date, title, body }: DiaryDraft) {
  // 날짜 입력값은 현지 시각으로 바꾸지 않습니다. 일기장은 파일의 날짜를 UTC로 읽습니다.
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(date) || new Date(date + 'T00:00:00Z').toJSON()?.slice(0, 10) !== date) {
    throw new Error('일기 날짜를 확인해 주세요.');
  }
  if (!body.trim()) throw new Error('일기 내용을 적어 주세요.');
  if (/[\r\n]/.test(title.trim())) throw new Error('제목은 한 줄로 적어 주세요.');
  const heading = title.trim() ? 'title: ' + JSON.stringify(title.trim()) + '\n' : '';
  const text = body.replace(/\r\n?/g, '\n').replace(/^\n+|\n+$/g, '');
  return '---\ndate: ' + date + '\n' + heading + 'from: memo\n---\n\n' + text + '\n';
}

/** 같은 날의 일기는 별도 파일에 이어 씁니다. 기존 파일을 덮어쓰는 sha는 보내지 않습니다. */
export async function publishDiary(draft: DiaryDraft, files?: DiaryFiles) {
  const { date } = draft;
  const text = diaryMarkdown(draft);
  const { readFile, writeFile } = files ?? await import('@/app/maps/github');
  for (let part = 1; ; part++) {
    const id = part === 1 ? date : date + '-' + part;
    const path = 'content/notebook/' + id + '.md';
    const url = '/diary/' + date.slice(0, 4) + '/#' + id;
    const existing = await readFile(path);
    if (existing) {
      // 발행은 끝났지만 응답이 끊겨 다시 누른 경우 같은 일기를 한 번 더 만들지 않습니다.
      if (existing.text === text) return { id, sha: existing.sha, url };
      continue;
    }
    try {
      const sha = await writeFile(path, text, 'Add diary entry for ' + date);
      return { id, sha, url };
    } catch (error) {
      if (error instanceof Error && 'status' in error && (error.status === 409 || error.status === 422)) {
        throw new Error('같은 날짜에 다른 일기가 먼저 올라왔어요. 내용을 확인한 뒤 다시 발행해 주세요.');
      }
      throw error;
    }
  }
}
