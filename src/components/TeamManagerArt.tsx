import clsx from 'clsx';
import { useId } from 'react';
import s from './ProjectCard.module.css';

function TeamMark() {
  const id = useId();
  return (
    <g transform="translate(15 14) scale(.68)" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" filter="url(#pencil-mark)">
      <defs>
        <linearGradient id={id} gradientUnits="objectBoundingBox" x1="0" x2="1">
          <stop stopColor="#555aff" />
          <stop offset=".6" stopColor="#6093ff" />
          <stop offset="1" stopColor="#79acff" />
        </linearGradient>
      </defs>
      <g stroke={`url(#${id})`}>
        <path d="M48 43L68 7 73 42" />
        <path d="M24 43L44 7 49 42" />
        <path d="M7 22L23 8 23 44" />
      </g>
    </g>
  );
}

function Calendar() {
  return (
    <g transform="rotate(-6 176 124)">
      <path d="M79 58L274 57Q284 57 284 68L285 201Q285 209 276 210L80 211Q70 211 70 199V68Q70 58 79 58Z" fill="#435786" />
      <path d="M65 85H279L277 190Q276 200 268 200H72Q64 200 64 192Z" fill="var(--bg-soft)" />
      <path d="M64 84V58Q64 48 76 48L268 49Q278 49 278 60V85Z" fill="#5d83ec" />
      {[96, 144, 194, 243].map((x) => (
        <path key={x} transform={`translate(${x} 0)`} fill="var(--bg-soft)" d="M-6 58V37Q-6 29 0 29Q7 29 7 37V58Q7 65 1 65Q-6 65 -6 58Z" />
      ))}
      <path d="M95 91V195M125 91V194M155 91V194M186 91V194M217 91V194M247 91V194M69 114H273M69 142H272M69 171H272" strokeWidth="1.8" opacity=".45" />
      <path d="M105 100L144 100M138 127H202M77 156L111 156M165 184H203" stroke="#8daafe" strokeWidth="10" />
      <path d="M198 100H234M163 155H201" stroke="var(--team-event)" strokeWidth="10" />
      <path d="M100 185L107 192 119 179" stroke="var(--team-done)" />
      <path d="M122 158Q123 143 140 141Q162 142 158 159Q151 175 133 172Q119 168 122 155Z" stroke="#ed8a77" strokeWidth="3.5" />
    </g>
  );
}

function TeamNotes() {
  return (
    <g transform="rotate(8 297 152)">
      <path d="M235 97Q267 94 352 96V196L328 218 230 217Z" fill="var(--surface)" />
      <path d="M328 217L327 193 352 196" fill="#6684ce" />
      <path d="M268 86L320 88 317 109 264 106Z" stroke="#94b1ff" fill="#6483d3" strokeWidth="2" />
      <path d="M253 127H270V143H252ZM252 155H269V171H252ZM252 183H269V199H252Z" strokeWidth="2.5" />
      <path d="M254 131L261 138 276 121M254 159L261 165 277 149" stroke="var(--team-done)" strokeWidth="5.5" />
      <path d="M285 134L335 133M285 161H322M285 189L308 188" strokeWidth="3.8" />
    </g>
  );
}

function Teammates() {
  return (
    <g strokeWidth="3.3">
      <path d="M297 72Q296 58 313 56Q331 57 330 73ZM335 72Q334 57 351 57Q365 58 368 72Z" fill="#4c73b3" />
      <path d="M299 41Q300 27 313 26Q328 26 328 43Q328 57 315 57Q298 57 299 41ZM337 44Q337 28 351 28Q365 28 365 43Q365 58 351 58Q338 57 337 44Z" fill="var(--bg-soft)" />
      <path d="M299 45Q292 37 298 32Q297 24 305 25Q311 18 316 24Q327 21 328 30Q335 37 328 41Q319 40 312 34Q306 41 299 41Z" fill="#6f90dc" />
      <path d="M337 45Q334 32 339 28Q346 19 355 24Q367 24 368 42L361 39 358 34 357 39 344 37 337 44Z" fill="#d29364" />
      <path d="M308 44V45M318 44V45M311 50Q314 53 317 50M346 45V46M356 45V46M348 50Q351 53 354 50" strokeWidth="2.4" />
    </g>
  );
}

/** 프로젝트 화면 대신 일정과 팀원의 할 일을 한 장에 그렸습니다. */
export default function TeamManagerArt({ shape = 'wide' }: { shape?: 'card' | 'wide' }) {
  return (
    <div className={clsx(s.stage, s.teamArt, shape === 'wide' && s.wideArt)} aria-hidden="true">
      <svg viewBox={shape === 'wide' ? '0 0 500 250' : '0 0 420 260'} fill="none">
        <TeamMark />
        <g transform={shape === 'wide' ? 'translate(40 0)' : 'translate(0 5)'}>
          <g filter="url(#pencil)" stroke="var(--text)" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round">
            <Calendar />
            <Teammates />
            <TeamNotes />
            <g stroke="var(--accent)" strokeWidth="3.2">
              <path d="M39 87L25 77M38 101L15 102M43 115L31 124M379 113L393 103M381 124L400 121" />
              <path d="M40 173Q42 185 52 186Q43 186 40 199Q38 189 28 186Q39 182 40 173ZM382 169Q385 181 397 184Q384 184 381 198Q379 186 367 183Q379 181 382 169Z" fill="var(--accent)" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
