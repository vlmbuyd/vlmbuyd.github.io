/**
 * 완독한 책에만 붙이는 표시. 고리 두른 작은 행성에 끝까지 다녀왔다는 깃발을 꽂습니다.
 * 완독하지 않은 책에는 아무 표시도 하지 않고, 이 표시의 뜻은 책장 머리에 DoneKey 로 한 번만 적습니다.
 */
import s from './done.module.css';

export function DoneMark() {
  return (
    <svg className={s.mark} viewBox="3 0 36 35" aria-hidden="true">
      <path className={s.planet} d="M21 14.8Q30.6 15.2 30.8 24.4Q30.4 33.8 20.8 34Q11.4 33.6 11.2 24.2Q11.6 15 21 14.8Z" />
      <path d="M12.4 20.2Q3.4 25 4.6 27.8Q7 31 21.6 26.6Q36.6 21.6 37.6 18.2Q37.6 15.6 29.6 18M21 14.8Q20.6 8.6 21.2 1.6" />
      <path className={s.flag} d="M21.2 1.6Q26 .2 29.4 2Q32.4 3.4 35.4 2.2Q33.8 5.4 35.2 8.8Q32 10.2 28.6 8.6Q25.4 7.4 21 8.9Z" />
    </svg>
  );
}

export function DoneKey() {
  return (
    <p className={s.key}>
      <DoneMark />
      완독한 책
    </p>
  );
}
