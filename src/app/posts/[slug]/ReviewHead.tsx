import { postArt, type Post } from '@/lib/content';
import ReviewHero from './ReviewHero';

type Props = {
  post: Post;
  back: { href: string; label: string };
};

/**
 * 감상평과 서평의 머리. 개발 글처럼 제목과 그림을 나란히 두지 않고,
 * 어두운 극장 화면에 장면이 비치듯 그림을 넓게 띄운 뒤 그 아래에 제목을 가운데로 놓습니다.
 * 날짜와 별점 같은 정보는 옆 칸 대신 관람권 한 장에 적어 둡니다.
 */
export default function ReviewHead({ post, back }: Props) {
  const { title, description, date, photo, review } = post.data;
  return <ReviewHero id={post.id} art={postArt(post)} back={back} title={title} description={description} date={date} photo={photo} review={review} />;
}
