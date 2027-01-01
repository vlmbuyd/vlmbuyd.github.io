/**
 * 쉬어 갈 때 아래의 작은 책장. 최근에 끝까지 읽은 책과 감상평을 쓴 작품을 연필 선 하나 위에 나란히 세워 둡니다.
 * 책과 감상평을 올리면 빌드할 때 저절로 바뀝니다.
 */
import type { ReactNode } from 'react';
import Link from 'next/link';
import BookCover from '@/components/BookCover';
import { getBooks } from '@/lib/books';
import { readAt } from '@/lib/bookStatus';
import { getPosts } from '@/lib/content';
import s from './rest-shelf.module.css';

const BOOKS = 4;
const WORKS = 2;

export default function RestShelf({ title }: { title: ReactNode }) {
  const books = getBooks()
    .filter((b) => b.status === 'finished')
    .sort((a, b) => readAt(b).localeCompare(readAt(a)))
    .slice(0, BOOKS);
  const works = getPosts()
    .filter((p) => p.data.category === 'review' && p.data.photo)
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf())
    .slice(0, WORKS);
  return (
    <section className={`wrap ${s.shelf}`} aria-labelledby="rest-shelf">
      <h3 id="rest-shelf">{title}</h3>
      <ul data-reveal="">
        {books.map((b) => (
          <li key={b.id}>
            <Link href={`/shelf/books/${b.id}`} data-ph="about_door" data-ph-to={`/shelf/books/${b.id}`} aria-label={`${b.title} 서평`}>
              <BookCover id={b.id} title={b.coverTitle} author={b.author} color={b.color} />
            </Link>
          </li>
        ))}
        {works.map(({ id, data }) => (
          <li key={id} className={s.film}>
            <Link href={`/posts/${id}`} data-ph="about_door" data-ph-to={`/posts/${id}`} aria-label={`${data.review?.title ?? data.title} 감상평`}>
              <img src={data.photo} alt="" loading="lazy" decoding="async" />
              <span>{data.review?.title ?? data.title}</span>
            </Link>
          </li>
        ))}
      </ul>
      <svg viewBox="0 0 1120 12" preserveAspectRatio="none" aria-hidden="true">
        <path d="M2 6Q180 3 360 7T720 5T1118 6" />
      </svg>
    </section>
  );
}
