/**
 * 목도리를 두른 작은 사람. 낙서 같은 연필 선 그대로, 자리마다 다른 일을 하며 앉아 있습니다.
 * - laptop: 한동안 열심히 두드리다 버그가 터지면 화면이 빨개지고, 머리를 긁적이는 동안 머리 위가 낙서로 엉킵니다.
 *            엉킴이 풀리며 전구가 켜지면 다시 두드립니다. (바닥글, 소개 페이지로 가는 문)
 * - read  : 책장을 두어 번 넘기고 고개를 들어 여운에 잠깁니다. (서재 서평)
 * - write : 엎드려 두 발을 까딱이며 공책에 몇 줄 적다가 고개를 들면 생각 구름이 피어오릅니다. (서재 생각들)
 * - lounge: 엎드려 책을 읽다가 돌아누워 생각에 잠깁니다. 누르면 그 자리에서 돌아눕습니다. (첫 화면 선의 끝쪽)
 * 서재 감상평에서 뒤돌아 앉아 영화를 보는 모습은 FilmNight.tsx 에 있습니다.
 * 손을 올리면 다른 몸짓을 보여 줍니다. 감싼 요소 전체로 반응하게 하려면 그 요소에 sitter-host 클래스를 답니다.
 * 고개, 팔, 소품을 겹으로 나눠 움직이는 겹만 다시 칠합니다. 움직임은 Sitter.module.css 에 있습니다.
 */
import type { ReactNode } from "react";
import clsx from "clsx";
import { vars } from "@/lib/css";
import { LINE, n, sparkle, Stroke, tones } from "./sketch/PencilStroke";
import { SITTER } from "./sketch/sitterParts";
import s from "./Sitter.module.css";

export type Doing = "laptop" | "read" | "write" | "lounge";

const CLOUDS = [
  <Stroke
    key="a"
    d="M168 -72a4 4 0 1 1 -8 0a4 4 0 1 1 8 0Z"
    w={0.65}
    fill="paper"
  />,
  <Stroke
    key="b"
    d="M185 -84a6 6 0 1 1 -12 0a6 6 0 1 1 12 0Z"
    w={0.7}
    fill="paper"
  />,
  <g key="c" transform="translate(76 40)">
    <Stroke
      d="M106 -134C94 -135 93 -150 105 -151C106 -162 121 -165 126 -157C136 -162 146 -154 143 -146C151 -142 147 -131 138 -133C131 -127 113 -127 106 -134Z"
      w={0.85}
      fill="paper"
    />
    <Stroke d={sparkle(123, -145, 9)} w={0.5} fill="ochre" />
  </g>,
].map((puff, i) => (
  <g key={i} className={s.puff}>
    {puff}
  </g>
));

const ARM =
  SITTER.arm;
/** 소매 끝에 나온 손. 손가락을 하나하나 그리지 않고, 벙어리장갑처럼 뭉뚱그린 윤곽에 엄지만 살짝 냅니다. */
const HAND = {
  laptop:
    SITTER.handLaptop,
  read: SITTER.handRead,
};
/** 머리를 긁적이는 팔과 손. 팔꿈치를 뒤로 들고 손을 뒤통수에 올립니다. */
const SCRATCH =
  "M44 -58C36 -50 22 -52 12 -62C2 -72 -6 -84 -4 -91C-2 -99 8 -106 16 -112L24 -104C18 -99 12 -94 11 -90C14 -83 22 -75 31 -72";
const SCRATCH_HAND =
  "M14 -111C11 -118 14 -126 21 -127C28 -128 33 -122 32 -115C31 -110 28 -106 24 -103Z";
/** 머릿속이 복잡할 때 머리 위에 엉키는 낙서. 한 획으로 빙글빙글 돌며 조금씩 자리를 옮깁니다. */
const TANGLE = Array.from({ length: 67 }, (_, i) => {
  const a = i * 0.62 + 2.2;
  const r = 0.62 + 0.38 * Math.sin(i * 0.53);
  const x = 46 + Math.cos(a) * 30 * r + Math.sin(i * 0.31) * 6;
  const y = -164 + Math.sin(a) * 19 * r + Math.cos(i * 0.47) * 3;
  return [x, y] as const;
}).reduce((d, [x, y], i, all) => {
  if (!i) return `M52 -142Q46 -146 ${n(x)} ${n(y)}`;
  const [px, py] = all[i - 1];
  const [bx, by] = all[i - 2] ?? [px, py];
  const [ax, ay] = all[i + 1] ?? [x, y];
  return `${d}C${n(px + (x - bx) / 6)} ${n(py + (y - by) / 6)} ${n(x - (ax - px) / 6)} ${n(y - (ay - py) / 6)} ${n(x)} ${n(y)}`;
}, "");
/** 넘어가는 책장 한 장. 책등(0, 0)에서 deg 방향으로 뻗고 bow 만큼 휩니다. */
function page(deg: number, bow: number) {
  const a = (deg * Math.PI) / 180;
  const [x, y] = [Math.cos(a) * 28, Math.sin(a) * 28];
  const [mx, my] = [x * 0.5 - y * bow, y * 0.5 + x * bow];
  return `M0 0Q${n(mx)} ${n(my)} ${n(x)} ${n(y)}L${n(x + 10)} ${n(y - 8)}Q${n(mx + 10)} ${n(my - 8)} 10 -8Z`;
}
/** 책장이 넘어가는 사이사이. 처음과 끝은 천천히, 가운데는 빠르게 지나갑니다. */
const TURN = Array.from({ length: 16 }, (_, i) => {
  const u = i / 15;
  const e = u * u * (3 - 2 * u);
  return page(-44 - 94 * e, -0.14 - Math.sin(e * Math.PI) * 0.22 + e * 0.22);
});

/** 앉은 바닥의 왼쪽 끝이 (0, 0)입니다. */
function Layer({
  lying,
  className,
  children,
}: {
  lying?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <svg
      className={clsx(s.layer, className)}
      viewBox={lying ? "-16 -134 244 142" : "-6 -146 160 154"}
    >
      <g filter="url(#pencil)">{children}</g>
    </svg>
  );
}

function Head({ moody }: { moody?: boolean }) {
  return (
    <Layer className={s.head}>
      <Face moody={moody} glasses />
    </Layer>
  );
}

function Face({ moody, glasses }: { moody?: boolean; glasses?: boolean }) {
  return (
    <>
      <Stroke
        d={SITTER.face}
        w={0.9}
        fill="paper"
      />
      <path className={s.hair} d={SITTER.hair} strokeWidth={LINE * 0.8} />
      <path className={tones.light} d={SITTER.shine} strokeWidth={LINE * 0.6} />
      <Stroke d={SITTER.ear} w={0.6} fill="paper" />
      <Stroke d={SITTER.eye} w={0.7} className={s.eyeDown} />
      <Stroke d="M57.6 -103L57.8 -99.4" w={0.85} className={s.eyeUp} />
      {moody && (
        <>
          <Stroke d="M55 -103.4L60.4 -100.8L55 -98.4" w={0.6} className={s.eyeStuck} />
          <Stroke
            d="M54.8 -99.6Q57.8 -104 60.8 -99.6"
            w={0.7}
            className={s.eyeSolved}
          />
        </>
      )}
      {glasses && <Stroke d={SITTER.glasses} w={0.42} />}
    </>
  );
}

const Book = () => (
  <>
    <g transform="translate(88 -64)">
      <Stroke d="M0 0L-19 -16L-9 -24L10 -8Z" w={0.8} fill="paper" />
      <Stroke d="M0 0L22 -14L32 -22L10 -8Z" w={0.8} fill="paper" />
    </g>
  </>
);
const Laptop = () => (
  <>
    <Stroke d={SITTER.keys} w={0.85} fill="paper" />
    <Stroke
      d={SITTER.lid}
      w={0.85}
      className={s.lid}
    />
  </>
);
function Typing({
  doing,
  className,
}: {
  doing: "laptop" | "read";
  className?: string;
}) {
  return (
    <Layer className={className ?? s.arm}>
      <Stroke d={HAND[doing]} w={0.8} fill="paper" />
      <Stroke d={ARM} fill="paper" />
    </Layer>
  );
}

/** 두드리는 팔, 멈춘 팔, 긁적이는 팔을 번갈아 보여 주고, 머리 위에 엉킨 낙서와 전구를 띄웁니다. */
function Trouble() {
  return (
    <>
      <span className={s.busy}>
        <Typing doing="laptop" />
      </span>
      <Typing doing="laptop" className={s.still} />
      <span className={s.stuck}>
        <Layer className={s.scratch}>
          <Stroke d={SCRATCH_HAND} w={0.8} fill="paper" />
          <Stroke d={SCRATCH} fill="paper" />
        </Layer>
      </span>
      <Layer className={s.tangle}>
        <path pathLength={1} d={TANGLE} strokeWidth={LINE * 0.6} />
      </Layer>
      <Layer className={s.bulb}>
        <g transform="translate(0 6)">
          <Stroke
            d="M41 -157C41 -163 33 -166 33 -175C33 -184 40 -190 48 -190C56 -190 63 -184 63 -175C63 -166 55 -163 55 -157Z"
            w={0.8}
            fill="ochre"
          />
          <Stroke d="M42 -152L54 -152M45 -147L51 -147" w={0.7} />
          <path
            className={s.shine}
            d="M26 -191L20 -196M22 -175L14 -175M70 -191L76 -196M74 -175L82 -175M48 -197L48 -203"
            strokeWidth={LINE * 0.7}
          />
        </g>
      </Layer>
    </>
  );
}

/** 옆모습으로 무릎을 세우고 앉은 사람 */
function Side({ doing }: { doing: "laptop" | "read" }) {
  return (
    <>
      <Layer className={s.breathe}>
        <Stroke
          d="M2 1C40 -2 80 3 112 0S140 1 150 -1"
          w={0.7}
          className={s.ground}
        />
        <Stroke
          d={SITTER.body}
          fill="paper"
        />
        <Stroke
          d={SITTER.leg}
          fill="paper"
        />
        <Stroke
          d={SITTER.shoe}
          w={0.9}
          fill="paper"
        />
      </Layer>
      <Head moody={doing === "laptop"} />
      <Layer>
        <Stroke
          d={SITTER.scarf}
          fill="ochre"
        />
        <Stroke
          d={SITTER.scarfEnd}
          w={0.9}
          fill="ochre"
        />
        <Stroke d={SITTER.scarfFold} w={0.5} />
        <path className={tones.light} d={SITTER.stripes} strokeWidth={LINE * 0.55} />
        {doing === "read" ? <Book /> : <Laptop />}
      </Layer>
      {doing === "read" && (
        <Layer>
          <g transform="translate(88 -64)">
            {TURN.map((d, i) => (
              <path
                key={d}
                className={clsx(tones.paper, s.turn)}
                style={vars({ "--k": i })}
                d={d}
                strokeWidth={LINE * 0.7}
              />
            ))}
          </g>
        </Layer>
      )}
      {doing === "laptop" && (
        <Layer>
          {/* 쓰는 노트북과 같은 까만 뒤판. 한입 베어 문 사과만 은은하게 빛납니다. */}
          <g className={s.busy}>
            <path className={s.apple} d={SITTER.apple} />
          </g>
          <g className={s.busy}>
            {[
              "M118 -112L112 -121",
              "M130 -118L132 -128",
              "M141 -112L149 -118",
            ].map((d, i) => (
              <path
                key={d}
                className={s.idea}
                style={vars({ "--k": i })}
                d={d}
                strokeWidth={LINE * 0.85}
              />
            ))}
          </g>
          <g className={s.bug}>
            <path
              className={s.redScreen}
              d={SITTER.lid}
            />
            <path
              d="M115 -75L126 -91M116.5 -87L124 -79"
              strokeWidth={LINE * 0.75}
            />
            <path
              className={s.red}
              d="M118 -112L112 -121M130 -118L132 -128M141 -112L149 -118"
              strokeWidth={LINE * 0.85}
            />
          </g>
          <g className={s.solved}>
            <path
              className={s.check}
              d="M114 -80L118 -76L126 -92"
              strokeWidth={LINE * 0.8}
            />
          </g>
        </Layer>
      )}
      {doing === "laptop" ? <Trouble /> : <Typing doing={doing} />}
    </>
  );
}

/** 엎드린 몸. 두 발을 까딱이고 고개를 숙입니다. */
function Prone() {
  return (
    <>
      {[1, 0].map((k) => (
        <Layer key={k} lying className={clsx(s.shin, k === 1 && s.far)}>
          <Stroke d="M10 -8L4 -44L17 -47L26 -14Z" fill="paper" />
          <Stroke
            d="M3 -43L18 -46L17 -57C11 -62 0 -65 -9 -62C-13 -57 -8 -52 1 -51Z"
            w={0.9}
            fill="paper"
          />
        </Layer>
      ))}
      <Layer lying>
        <Stroke
          d="M120 -50C102 -46 84 -33 64 -29C46 -28 28 -24 14 -17C5 -12 6 -2 16 -1L112 -1C116 -14 128 -26 139 -38Z"
          fill="paper"
        />
        <Stroke d="M64 -29C60 -22 60 -14 63 -8" w={0.6} />
      </Layer>
      <Layer lying className={s.headLying}>
        <g transform="translate(84 36)">
          <Face />
        </g>
      </Layer>
      <Layer lying>
        <Stroke
          d="M114 -52C102 -51 94 -45 84 -39L89 -29C99 -34 108 -39 119 -42Z"
          w={0.9}
          fill="ochre"
        />
        <Stroke
          d="M110 -49C116 -57 134 -57 144 -48C148 -42 143 -36 135 -36C125 -36 113 -38 110 -49Z"
          w={0.95}
          fill="ochre"
        />
      </Layer>
    </>
  );
}

/** 바닥을 짚은 팔과 손. 공책에 적거나 책장을 넘깁니다. */
const Forearm = () => (
  <>
    <Stroke
      d="M139 -14C143 -20 152 -22 157 -18C162 -14 160 -7 154 -4C149 -2 143 -1 139 -1Z"
      w={0.8}
      fill="paper"
    />
    <Stroke d="M147 -11C150 -13 153 -13 156 -11" w={0.6} />
    <Stroke
      d="M110 -36C104 -22 104 -8 112 -1L140 -1L140 -14L125 -13C122 -18 124 -26 129 -33"
      fill="paper"
    />
  </>
);

/** 배를 깔고 엎드려 공책에 적는 사람. 두 발을 까딱이고, 고개를 들면 생각 구름이 피어오릅니다. */
function Lying() {
  return (
    <>
      <Layer lying>
        <Stroke
          d="M-10 1C50 -2 120 3 170 0S205 1 218 -1"
          w={0.7}
          className={s.ground}
        />
        <Stroke d="M146 -2L153 -13L194 -13L188 -2Z" w={0.85} fill="paper" />
        <Stroke d="M171 -13L167 -2M175 -9L187 -9M174 -6L183 -6" w={0.45} />
      </Layer>
      <Prone />
      <Layer lying>{CLOUDS}</Layer>
      <Layer lying className={s.pen}>
        <Stroke
          d="M157 -9L163 -3L163 -12L155 -35C153 -39 148 -37 149 -33Z"
          w={0.65}
          fill="blue"
        />
        <Forearm />
      </Layer>
    </>
  );
}

/** 엎드려 책을 읽다가 돌아눕는 사람. 누우면 책을 배 위에 덮어 두고, 한쪽 다리를 꼰 채 생각에 잠깁니다. */
function Lounge() {
  return (
    <span className={s.roll}>
      <span className={s.prone}>
        <Prone />
        <Layer lying>
          <g transform="translate(168 -2)">
            <Stroke d="M0 0L-19 -16L-9 -24L10 -8Z" w={0.8} fill="paper" />
            <Stroke d="M0 0L22 -14L32 -22L10 -8Z" w={0.8} fill="paper" />
            {TURN.map((d, i) => (
              <path key={d} className={clsx(tones.paper, s.turn)} style={vars({ "--k": i })} d={d} strokeWidth={LINE * 0.7} />
            ))}
          </g>
        </Layer>
        <Layer lying className={s.flick}>
          <Forearm />
        </Layer>
      </span>
      <span className={s.supine}>
        <Layer lying>
          <Stroke d="M76 -26L48 -68C42 -73 31 -67 33 -58L54 -18Z" fill="paper" />
        </Layer>
        <Layer lying className={s.dangle}>
          <Stroke d="M42 -71L4 -70L3 -56L38 -55C46 -57 48 -66 42 -71Z" fill="paper" />
          <Stroke d="M5 -71L4 -55C-2 -54 -8 -55 -9 -59C-9 -66 -11 -76 -9 -84C-5 -88 2 -82 5 -71Z" w={0.9} fill="paper" />
        </Layer>
        <Layer lying>
          <Stroke d="M19 -10L4 -13C-3 -11 -11 -7 -12 -1L18 -1Z" w={0.9} fill="paper" />
          <Stroke d="M70 -29L38 -56C30 -61 21 -56 19 -48L4 -13L18 -9L33 -36L52 -7Z" fill="paper" />
          {/* 머리를 받친 팔 */}
          <Stroke d="M108 -20C124 -18 146 -15 172 -20C184 -19 186 -4 174 -1L110 -1Z" fill="paper" />
        </Layer>
        <Layer lying className={s.chest}>
          <Stroke d="M122 -36C102 -38 80 -34 62 -28C46 -23 42 -6 52 -1L122 -1Z" fill="paper" />
          <Stroke d="M62 -32L82 -49L106 -40L104 -35L83 -43L66 -27Z" w={0.8} fill="paper" />
          <Stroke d="M116 -27C106 -18 94 -18 84 -27C80 -32 74 -37 77 -41C81 -43 86 -39 91 -35C98 -32 106 -36 114 -38" w={0.95} fill="paper" />
        </Layer>
        <Layer lying className={s.headUp}>
          <g transform="matrix(0 -1 -1 0 42 0)">
            <Face />
          </g>
        </Layer>
        <Layer lying>
          <Stroke d="M111 -29C101 -25 95 -16 94 -4L107 -2C108 -11 112 -18 118 -23Z" w={0.9} fill="ochre" />
          <Stroke d="M109 -37C113 -46 124 -49 132 -44C137 -33 134 -16 128 -8C117 -5 107 -16 109 -37Z" w={0.95} fill="ochre" />
          <g transform="translate(-30 2)">{CLOUDS}</g>
        </Layer>
      </span>
    </span>
  );
}

export default function Sitter({
  doing,
  className,
}: {
  doing: Doing;
  className?: string;
}) {
  return (
    <span
      className={clsx(tones.sheet, s.sitter, s[doing], className)}
      aria-hidden="true"
    >
      {doing === "lounge" ? <Lounge /> : doing === "write" ? <Lying /> : <Side doing={doing} />}
    </span>
  );
}
