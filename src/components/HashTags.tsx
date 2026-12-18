/**
 * 태그와 키워드를 사인하듯 적은 손글씨 해시태그(#불변성)로 보여 줍니다.
 * 글꼴은 --font-sign(개구), 모양은 src/styles/global.css 의 .hashtags 에 있습니다.
 */
import clsx from 'clsx';

export default function HashTags({ tags, label = '태그', size = 'md', className }: { tags: string[]; label?: string; size?: 'sm' | 'md'; className?: string }) {
  if (tags.length === 0) return null;
  return (
    <ul className={clsx('hashtags', size === 'sm' && 'hashtags-sm', className)} aria-label={label}>
      {tags.map((t) => (
        <li key={t}>
          <span className="hashtag-mark" aria-hidden="true">
            #
          </span>
          {t}
        </li>
      ))}
    </ul>
  );
}
