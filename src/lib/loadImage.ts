const images = new Map<string, Promise<HTMLImageElement>>();
/** 그림을 한 번만 받아 둡니다. */
export function loadImage(src: string) {
  if (!images.has(src))
    images.set(
      src,
      new Promise((ok, fail) => {
        const im = new Image();
        im.onload = () => ok(im);
        im.onerror = () => {
          images.delete(src);
          fail(new Error(src));
        };
        im.src = src;
      }),
    );
  return images.get(src)!;
}
