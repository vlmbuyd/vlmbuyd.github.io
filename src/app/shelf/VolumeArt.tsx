import type { ComponentType } from 'react';
import BookCoverSketch from '@/components/BookCoverSketch';
import { blobPath, rng } from '@/lib/hash';
import s from './library.module.css';

type Study = { paper: string; art: ComponentType };

const studies: Partial<Record<string, Study>> = {
  javascript: { paper: '#ebcfa1', art: Gecko },
  typescript: { paper: '#a9bfed', art: Oxpecker },
  functional: { paper: '#c2d3b2', art: Rabbits },
  'object-oriented': { paper: '#f6ebd3', art: Composition },
  network: { paper: '#a0cfcf', art: Squirrel },
  'system-design': { paper: '#bbb7d7', art: Architecture },
};

export default function VolumeArt({ id }: { id: string }) {
  const { paper, art: Sketch } = studies[id] ?? { paper: '#ded1b3', art: Notebook };
  const hatch = blobPath(148, 162, 132, 108, rng(id), 8);
  return (
    <div className={s.volumeArt} aria-hidden="true">
      <svg viewBox="0 0 300 400">
        <rect width="300" height="400" fill={paper} />
        <g stroke="#242321" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d={hatch} fill="url(#hatch)" stroke="none" opacity="0.7" filter="url(#pencil)" />
          <path d="M26 116V128M20 122H32M265 198V205M262 202H269" opacity="0.7" strokeWidth="2.8" />
          <g transform="translate(32 72)">
            <BookCoverSketch>
              <Sketch />
            </BookCoverSketch>
          </g>
        </g>
      </svg>
    </div>
  );
}

function Gecko() {
  return (
    <g transform="rotate(-9 120 90)">
      <path d="M96 99Q35 77 30 118Q28 150 60 145Q83 140 76 122Q72 114 59 120Q71 125 59 131Q42 133 46 120Q47 103 89 117Q114 134 165 102Q195 100 216 74Q224 63 211 57Q175 44 148 72Q118 61 96 99Z" fill="#92ae64" />
      <path d="M112 101Q83 85 90 71L109 50M98 49L111 51 113 39M111 51L123 47M155 88L144 62 159 37M148 36L160 37 162 25M160 37L172 34M98 114L89 139 108 154M96 161L108 154 113 165M109 154L120 150M161 104L157 129 182 127M185 117L182 127 192 129M182 127L185 140" strokeWidth="6" />
      <path d="M112 101Q83 85 90 71L109 50M155 88L144 62 159 37M98 114L89 139 108 154M161 104L157 129 182 127" stroke="#c8dd91" strokeWidth="3.5" />
      <circle cx="183" cy="69" r="11" fill="#f5bc65" />
      <circle cx="187" cy="69" r="4" fill="#202127" />
      <path d="M191 84Q201 87 210 77" strokeWidth="3" />
      <path d="M116 90L128 111M131 81L141 103M68 99L66 105M81 103L78 110" stroke="#f4cb77" strokeWidth="7" />
      <path d="M102 100L104 101M144 80L148 83M54 99L53 101" strokeWidth="4" />
    </g>
  );
}

function Oxpecker() {
  return (
    <>
      <path d="M19 154Q111 155 218 123L216 135Q127 161 28 165Z" fill="#b38151" />
      <path d="M37 154Q23 148 20 135Q40 134 47 153ZM175 133Q173 118 195 110Q195 129 175 133ZM194 144Q199 158 220 156Q209 139 194 144Z" fill="#90ae83" strokeWidth="3.2" />
      <path d="M95 109L87 145 79 149M87 145L94 150M118 110L122 141 115 146M122 141L132 145" />
      <path d="M141 83Q171 104 213 105L210 114 197 118 204 123Q157 124 125 111Z" fill="#72645d" />
      <path d="M55 62C53 14 123 9 128 62Q143 67 162 100Q113 139 77 112Q59 101 55 62Z" fill="#f7ebd5" />
      <path d="M54 57C58 9 118 15 128 60Q113 55 97 69Q74 62 54 75Z" fill="#977e69" />
      <path d="M100 70C119 45 141 72 179 106Q108 112 100 70Z" fill="#877468" />
      <path d="M114 80L149 100M130 79L153 93M65 85L69 92M81 88L86 97M86 104L95 110M163 110L192 113" strokeWidth="2.6" />
      <path d="M56 53Q39 51 20 62L57 71Z" fill="#e04d36" />
      <circle cx="77" cy="51" r="10.5" fill="#ffbd50" />
      <circle cx="76" cy="50" r="4.6" fill="#171611" stroke="none" />
      <circle cx="74" cy="48" r="1.8" fill="#fff8dc" stroke="none" />
      <path d="M37 41L28 34M46 32L42 21M29 50L17 48" strokeWidth="3.2" />
    </>
  );
}

function Rabbits() {
  return (
    <>
      <path d="M90 99Q91 80 105 78C91 67 98 55 101 48C78 13 92 -13 112 42H122C125 -7 149 1 135 49Q151 74 131 80Q153 89 150 125H89Z" fill="#fffbef" />
      <path d="M107 82L118 91 133 81Q149 84 151 121H84Q81 94 107 82Z" fill="#6783a5" />
      <path d="M107 96L117 91 131 96 130 85 117 91 107 84Z" fill="#e16d49" strokeWidth="3" />
      <path d="M109 60V63M126 60V63M115 68L119 71 122 68M147 101L174 70M165 56L179 43M178 65L193 61" strokeWidth="3.6" />
      <path d="M23 116H218V136H23Z" fill="#bd7956" />
      {[56, 183].map((x, i) => (
        <g key={x} transform={`translate(${x} 132) rotate(${i ? 10 : -10})`}>
          <path d="M-26 30Q-36 10 -20 -6C-44 -51 -17 -62 -8 -10L5 -10C4 -62 30 -56 17 -6Q32 9 21 30Z" fill={i ? '#ece6d8' : '#e6c6a1'} />
        </g>
      ))}
      <path d="M25 176Q24 149 58 149Q83 149 90 176M147 176Q149 147 182 148Q210 146 219 176" fill="#d79b6c" />
    </>
  );
}

function Composition() {
  return (
    <>
      <g stroke="none">
        <path d="M6 151L194 -1H236L42 177Z" fill="#eab721" />
        <path d="M-6 24L23 -3L241 145L212 176Z" fill="#32915f" />
        <g fillOpacity="0.8">
          <circle cx="89" cy="62" r="39" fill="#d44f47" />
          <circle cx="153" cy="84" r="43" fill="#36995b" />
          <circle cx="109" cy="115" r="47" fill="#ec7991" />
          <circle cx="120" cy="91" r="31" fill="#ffca14" />
          <circle cx="132" cy="37" r="17" fill="#ef9570" />
          <circle cx="166" cy="131" r="16" fill="#ad3464" />
        </g>
      </g>
      <ellipse cx="120" cy="90" rx="79" ry="79" stroke="#141317" strokeWidth="11" />
      <path d="M10 135L229 53M67 9L176 166M51 164L171 21M179 29L150 163M83 144L143 23" strokeWidth="2.4" />
      <circle cx="146" cy="69" r="24" strokeWidth="2.4" />
    </>
  );
}

function Squirrel() {
  return (
    <>
      <path d="M124 136C54 189 4 113 29 76C22 9 105 0 104 51C102 71 81 68 78 58C66 74 103 88 124 136Z" fill="#bc8568" />
      <path d="M84 40Q64 29 52 61T66 124M67 89Q74 112 95 118M44 109Q51 129 71 142" stroke="#f7c793" strokeWidth="4" />
      <path d="M99 142Q83 116 104 95L129 76Q115 63 128 45Q120 30 131 12Q146 23 147 33L160 34Q166 22 175 22L174 45Q192 53 197 65Q192 87 166 84L158 117Q158 133 142 144Q159 144 158 154L106 155Z" fill="#bf8c69" />
      <path d="M142 143Q151 116 143 96L152 76Q171 76 178 72M118 145Q145 144 142 123Q138 105 117 114M188 69L196 66M174 76L178 78" />
      <circle cx="164" cy="55" r="6" fill="#28241f" />
      <path d="M100 162H210" />
      <g transform="rotate(22 183 114)">
        <path d="M165 104Q164 129 183 137Q202 128 200 104Z" fill="#e9ba6c" />
        <path d="M162 107Q164 84 181 91Q185 83 182 80Q190 82 188 91Q204 93 203 108Z" fill="#755238" />
      </g>
      <path d="M147 92L168 97Q179 102 168 111L143 110" fill="#dba077" />
    </>
  );
}

function Architecture() {
  return (
    <>
      <path d="M54 106V71H181V102M119 49V105" stroke="#4a5285" strokeDasharray="5 7" />
      <path d="M87 47V25L121 8 156 25V47L121 65Z" fill="#e9c07b" />
      <path d="M88 25L122 41 156 25M122 41L121 65" />
      {[51, 120, 189].map((x, i) => (
        <g key={x} transform={`translate(${x} ${i === 1 ? 126 : 110})`}>
          <path d="M-30 0L0 -16 30 0V31L0 47 -30 31Z" fill={['#87ab9e', '#8b99d5', '#d99882'][i]} />
          <path d="M-29 0L0 14 30 0M0 14V45" />
          <path d="M-22 15L-9 22M-22 24L-9 30" stroke="#fff1dc" strokeWidth="3.4" />
        </g>
      ))}
    </>
  );
}

function Notebook() {
  return <path d="M41 42Q77 37 121 57Q164 37 197 42V140Q159 136 121 152Q80 136 41 140ZM121 57V152" fill="#fffcec" />;
}
