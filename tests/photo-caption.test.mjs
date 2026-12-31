import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filenameLike, visiblePhotoCaption } from '../src/lib/photoCaption.ts';

test('파일 이름처럼 보이는 대체 텍스트는 캡션으로 쓰지 않는다', () => {
  for (const name of [
    '5C2D7F7B-917B-4AA1-AEF0-C818EEA88116_1_105_c',
    '30413664-7D08-4787-97AB-B57AD5C18AD4',
    '스크린샷 2026-12-31 오후 2.38.40',
    '스크린샷 2026-02-26 오후 4 09 33',
    '스크린샷 2026-02-26 오후 4 09 33',
    'Screenshot 2026-12-31 at 14.38.40',
    'IMG_1234',
    'IMG_1234.JPG',
    'knot-intro-screens-v4.png',
    'badge_table',
    'bus_clean',
    'image 복사본',
    '이미지',
    '얼굴-가린-사진-2',
    '모래밭_행성캐릭터_얼굴만',
    '',
  ]) {
    assert.equal(filenameLike(name), true, name);
    assert.equal(visiblePhotoCaption('', name), '', name);
  }
});

test('글쓴이가 적은 설명과 장면 묘사는 캡션으로 남긴다', () => {
  for (const text of [
    '발표 피드백 메모',
    '테이블에 펼쳐 놓은 성심당 빵',
    '가로등 아래 조용한 밤거리',
    '홈 화면을 섹션 단위로 나눈 모습',
    '바꾸기 전과 후의 녹음 버튼. 전에는 마이크 아이콘이라 음성 입력처럼 보였고, 뒤에는 빨간 원으로 바뀌었습니다.',
  ]) {
    assert.equal(filenameLike(text), false, text);
    assert.equal(visiblePhotoCaption('', text), text, text);
  }
  assert.equal(visiblePhotoCaption('산책 중에 만난 꽃', 'IMG_1234'), '산책 중에 만난 꽃');
  assert.equal(visiblePhotoCaption('  ', '발표 피드백 메모'), '발표 피드백 메모');
});
