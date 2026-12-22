import atlas from './atlas.json';

/**
 * 조각 그림(ink-people.webp, ink-things.webp)의 주소. 조각 자리(atlas.json)가 바뀌면 주소 끝의 v 도 바뀝니다.
 * 그림 파일은 브라우저에 한동안 남지만 atlas.json 은 코드와 함께 새로 오므로, 주소가 같으면 옛 그림의 엉뚱한 자리를 잘라 씁니다.
 */
export const versionOf = (pieces: object) => ([...JSON.stringify(pieces)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) >>> 0).toString(36);
const v = versionOf(atlas);
export const sheetUrl = (name: 'people' | 'things') => `/about/ink-${name}.webp?v=${v}`;
