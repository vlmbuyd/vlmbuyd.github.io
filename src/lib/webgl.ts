/**
 * 화면에 보이는 WebGL 캔버스를 여는 설정.
 * 그린 그림을 다음 그림까지 버리지 않게 둡니다. 버리면 PostHog 세션 리플레이가 캔버스를 읽는 순간 빈 그림만 남습니다.
 */
export const GL_BASE = { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true } as const;
