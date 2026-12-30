/**
 * WebGL 에 올릴 그림을 화면을 멈추지 않고 풉니다. 큰 그림을 img 째로 올리면 그 자리에서 푸느라 스크롤이 걸립니다.
 * 투명한 곳은 이미 곱해 두므로 UNPACK_PREMULTIPLY_ALPHA_WEBGL 을 따로 켜지 않아도 됩니다.
 */
export async function bitmap(src: string) {
  const res = await fetch(src, { cache: 'force-cache' });
  if (!res.ok) throw new Error(src);
  return createImageBitmap(await res.blob(), { premultiplyAlpha: 'premultiply' });
}
