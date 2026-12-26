/**
 * 지도를 멀리서 볼 때 나라마다 놓는 연필 그림. 나라 이름과 그림 파일(public/album/land-이름.webp)을 잇습니다.
 * 그림은 scripts/album-lands.mjs 가 그립니다. 여기에 없는 나라는 지금처럼 사진 묶음이 그 자리에 섭니다.
 */
export const LANDS: Readonly<Record<string, string>> = { 대한민국: 'korea', 몽골: 'mongolia', 일본: 'japan', 대만: 'taiwan' };
/** 그림 한 칸의 크기. 그림 좌표 2 가 화면 1px 일 때 낙서와 굵기가 같으므로 화면에는 100px 안팎으로 놓습니다. */
export const LAND_BOX = 200;
