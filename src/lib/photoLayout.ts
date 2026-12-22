/** 사진 원본을 바꾸지 않고 글에 표시할 영역과 크기만 기록합니다. */
export type PhotoCrop = { x: number; y: number; width: number; height: number };
export type PhotoOptions = {
  width?: number;
  align?: 'left' | 'center' | 'right';
  crop?: PhotoCrop;
  caption?: string;
  ratio?: number;
  carousel?: boolean;
};

function inRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

/** 붙여넣기, 저장한 문서, 마크다운 원문에서 온 값도 같은 기준으로 확인합니다. */
export function normalizePhoto(value: unknown): PhotoOptions | null {
  if (!value || typeof value !== 'object') return null;
  const { width, align, crop, caption, ratio, carousel } = value as PhotoOptions;
  const photo: PhotoOptions = {};
  if (inRange(width, 10, 100)) photo.width = width;
  if (align === 'left' || align === 'center' || align === 'right') photo.align = align;
  if (crop && inRange(crop.x, 0, 100) && inRange(crop.y, 0, 100) &&
      inRange(crop.width, 0.01, 100) && inRange(crop.height, 0.01, 100) &&
      crop.x + crop.width <= 100.000001 && crop.y + crop.height <= 100.000001) {
    photo.crop = { x: crop.x, y: crop.y, width: crop.width, height: crop.height };
  }
  if (typeof caption === 'string' && caption.trim()) photo.caption = caption;
  if (inRange(ratio, 0.001, 1000)) photo.ratio = ratio;
  if (carousel === true) photo.carousel = true;
  return Object.keys(photo).length ? photo : null;
}

// 주소나 제목에 값을 섞으면 링크와 임시 이미지 업로드가 깨집니다. 주석 안에만 저장해 다른 마크다운에서도 사진이 보이게 합니다.
export function photoComment(value: unknown) {
  const photo = normalizePhoto(value);
  if (!photo) return '';
  const encoded = encodeURIComponent(JSON.stringify(photo)).replace(/[!'()*-]/g, (c) => '%' + c.charCodeAt(0).toString(16));
  return `<!--photo:${encoded}-->`;
}

export function readPhotoComment(comment: string) {
  const encoded = /^<!--photo:([\w.%~]+)-->$/.exec(comment)?.[1];
  if (!encoded) return null;
  try {
    return normalizePhoto(JSON.parse(decodeURIComponent(encoded)));
  } catch {
    return null;
  }
}

export function escapePhotoText(text: string) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// 편집 중인 DOM과 공개 글에 완전히 같은 값과 단위를 씁니다.
function layout(photo: PhotoOptions | null) {
  const crop = photo?.crop;
  return {
    '--photo-width': photo?.width,
    '--photo-ratio': photo?.ratio && photo.ratio * (crop ? crop.width / crop.height : 1),
    '--photo-scale': crop && `${10000 / crop.width}%`,
    '--photo-x': crop && `${-crop.x}%`,
    '--photo-y': crop && `${-crop.y}%`,
    '--photo-height': crop && `${crop.height / 100}fr`,
  };
}

export function photoFrameHtml(image: string, options: PhotoOptions | null) {
  const photo = normalizePhoto(options);
  const style = Object.entries(layout(photo)).filter(([, v]) => v != null).map(([k, v]) => k + ':' + v).join(';');
  const attrs = [
    photo?.align && `data-align="${photo.align}"`,
    photo?.crop && 'data-crop',
    photo?.ratio && 'data-ratio',
    photo?.width && 'data-width',
    photo?.carousel && 'data-carousel',
    style && `style="${style}"`,
  ].filter(Boolean).join(' ');
  const caption = photo?.caption ? `<span class="photo-caption">${escapePhotoText(photo.caption)}</span>` : '';
  return `<span class="photo-frame"${attrs ? ' ' + attrs : ''}><span class="photo-clip">${image}</span>${caption}</span>`;
}

export function applyPhotoLayout(frame: HTMLElement, options: PhotoOptions | null): void {
  const photo = normalizePhoto(options);
  frame.classList.add('photo-frame');
  if (photo?.align) frame.dataset.align = photo.align;
  else delete frame.dataset.align;
  frame.toggleAttribute('data-crop', !!photo?.crop);
  frame.toggleAttribute('data-ratio', !!photo?.ratio);
  frame.toggleAttribute('data-width', !!photo?.width);
  frame.toggleAttribute('data-carousel', !!photo?.carousel);
  for (const [key, value] of Object.entries(layout(photo))) {
    if (value == null) frame.style.removeProperty(key);
    else frame.style.setProperty(key, String(value));
  }
  let caption = frame.querySelector<HTMLElement>(':scope > .photo-caption');
  if (!photo?.caption) {
    caption?.remove();
    return;
  }
  if (!caption) {
    caption = frame.ownerDocument.createElement('span');
    caption.className = 'photo-caption';
    frame.append(caption);
  }
  if (caption.textContent !== photo.caption) caption.textContent = photo.caption;
}
