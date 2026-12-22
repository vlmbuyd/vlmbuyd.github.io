import BugStory from '@/components/BugStory';
import LostActions from '@/components/LostActions';
import s from './not-found.module.css';

export const metadata = { title: '페이지를 찾을 수 없습니다' };

export default function NotFound() {
  return (
    <section className={`wrap ${s.nf}`} data-draw>
      <BugStory className={s.story} />
      <p className={`hand ${s.note}`}>찾던 페이지 대신 작은 버그를 만났습니다.</p>
      <h1 className="serif">404</h1>
      <p className={s.desc}>
        주소가 바뀌었거나 지워진 페이지일 수 있습니다.
        <br />
        아래에서 다시 시도하거나 처음으로 돌아가 보세요.
      </p>
      <LostActions />
    </section>
  );
}
