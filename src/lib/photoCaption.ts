/**
 * 사진을 크게 볼 때 보여 줄 설명.
 * 글쓴이가 사진 아래에 적은 말은 그대로 두고, 끌어다 넣을 때 파일 이름이 대체 텍스트로 남은 경우에는 캡션으로 쓰지 않습니다.
 */

const IMAGE_EXT = /\.(?:png|jpe?g|gif|webp|svg|heic|heif|avif|bmp|tiff?)$/i;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?:[_-]\d+[_-]\d+[_-][a-z0-9]+)?$/i;
const SCREENSHOT = /^(?:스크린샷|screenshot|screen shot|화면\s*캡처|화면\s*캡쳐)(?:\s|$)/i;
const CAMERA = /^(?:img|dscn?|pxl|mvimg|pano|gopr|dji)[_-]?\d{3,}/i;
const MESSENGER = /^(?:kakaotalk|img-\d{8}-wa\d+|received_)/i;
const GENERIC = /^(?:image|img|photo|picture|untitled|download|사진|이미지|그림)(?:\s*복사본)?$/i;
const ASCII_FILE = /^[a-z0-9]+(?:[._-][a-z0-9]+)+$/i;
const KOREAN_FILE = /^[가-힣0-9]+(?:[-_][가-힣0-9]+)+$/;

/** 파일 이름이나 카메라·스크린샷 기본 이름처럼 보이는지. */
export function filenameLike(text: string) {
  const value = text.normalize('NFC').trim();
  if (!value) return true;
  if (IMAGE_EXT.test(value) || UUID.test(value) || SCREENSHOT.test(value) || CAMERA.test(value) || MESSENGER.test(value) || GENERIC.test(value)) return true;
  return !/\s/.test(value) && (ASCII_FILE.test(value) || KOREAN_FILE.test(value));
}

/** 크게 본 사진 아래에 적을 말. 적어 둔 설명이 있으면 그것을, 없으면 파일 이름이 아닌 대체 텍스트만 씁니다. */
export function visiblePhotoCaption(written?: string | null, alt?: string | null) {
  const caption = written?.normalize('NFC').trim() ?? '';
  if (caption) return caption;
  const text = alt?.normalize('NFC').trim() ?? '';
  return filenameLike(text) ? '' : text;
}
