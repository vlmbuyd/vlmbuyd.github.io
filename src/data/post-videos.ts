/**
 * 글 맨 위 사진을 그 자리에서 재생되는 영상으로 바꿔 보여 줄 글(PostVideo).
 *
 * - 글 파일은 고치지 않습니다. velog에서 글을 다시 가져와도 이 파일은 그대로라 영상이 남습니다.
 * - 본문에 같은 영상의 유튜브 링크가 있는 글만 적습니다. 사진은 영상의 표지가 되고, 링크는 아래에 그대로 둡니다.
 * 글 주소를 바꾸면 이 파일의 주소도 함께 바뀝니다(src/lib/postRefs.ts).
 */
export const POST_VIDEOS: Record<string, { youtube: string; title: string }> = {
  '팀-ai-워크플로우를-만들고-결정권을-나누기까지': { youtube: '8iYymePD_sg', title: 'AI는 더 잘 쓰고, 사람은 더 믿어보기로 했습니다' },
};
