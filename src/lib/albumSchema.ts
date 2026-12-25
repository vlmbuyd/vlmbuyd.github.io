/** content/album.yaml 의 생김새. 빌드할 때와 편집 화면에서 올리기 전에 같은 규칙으로 살펴봅니다. */
import { z } from 'zod';

const placeSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1, '이름을 적어 주세요.'),
  country: z.string().min(1),
  at: z.tuple([z.number().min(-85).max(85), z.number().min(-180).max(180)]),
});
const photoSchema = z.strictObject({
  src: z.string().startsWith('/photos/'),
  alt: z.string().min(1),
  place: z.string().optional(),
  date: z.preprocess((d) => (d === undefined ? d : String(d)), z.string().regex(/^\d{4}(-(0[1-9]|1[0-2])(-([0-2]\d|3[01]))?)?$/, '날짜는 2026-07-04, 2026-07, 2026 가운데 하나로 적습니다.').optional()),
  note: z.string().optional(),
  link: z.string().startsWith('/').optional(),
  cover: z.boolean().optional(),
  sketch: z.boolean().optional(),
});
export const albumSchema = z.strictObject({ places: z.array(placeSchema), photos: z.array(photoSchema) });
export type AlbumFile = z.infer<typeof albumSchema>;
