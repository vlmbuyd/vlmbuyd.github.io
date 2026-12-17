import type { ComponentType } from 'react';

type Jacket = {
  art: ComponentType;
  base: string;
  wash: string;
  ink?: string;
  below?: boolean;
  center?: boolean;
  size?: number;
};

// 표지에는 책의 색과 장면을, 제목과 저자에는 독서 기록의 표기를 씁니다.
export const jackets: Partial<Record<string, Jacket>> = {
  'swim-every-day': { art: Swimmer, base: '#204aac', wash: '#277fde' },
  'draw-without-fear': { art: Gesture, base: '#253e81', wash: '#466ad5', below: true },
  'fear-and-wonder': { art: InProfile, base: '#e9dace', wash: '#fcf0de', ink: '#58342b', center: true },
  'a-thousand-shakes': { art: Dandelion, base: '#176062', wash: '#329c99' },
  'ai-bigdata-in-a-year': { art: Constellation, base: '#182338', wash: '#344a68', below: true },
  'atomic-habits': { art: OnePercent, base: '#f4c34b', wash: '#ffdf78', ink: '#2f2618', below: true, center: true },
  habitus: { art: GildedPyramid, base: '#792e34', wash: '#ac464b', center: true, size: 15 },
  'lazy-perfectionist': { art: Daydream, base: '#d3dfec', wash: '#fff7e3', ink: '#244673' },
  meditations: { art: Sunrise, base: '#483c32', wash: '#8c6341', below: true, center: true },
  nietzsche: { art: Moustache, base: '#181920', wash: '#394052', center: true, ink: '#e4e5eb' },
  'on-attitude': { art: Checkered, base: '#f1e6cf', wash: '#fffbec', ink: '#353844', center: true },
  'one-small-step': { art: Newton, base: '#a04122', wash: '#dd6a2c', below: true, center: true },
  'power-of-flexing': { art: Ribbon, base: '#e1d9ea', wash: '#f5ece0', ink: '#422856' },
  schopenhauer: { art: Walk, base: '#e6e1de', wash: '#fbf1df', ink: '#34578a', center: true },
  'status-anxiety': { art: LongShadow, base: '#a52d36', wash: '#eb584e', center: true, size: 18 },
  'stolen-focus': { art: Dispersing, base: '#ef8444', wash: '#ffc166', ink: '#2a2323', below: true, size: 11.8 },
  'why-travel': { art: Flight, base: '#e7e6d6', wash: '#fff9e7', ink: '#22486a', below: true, center: true },
};

function Swimmer() {
  return (
    <>
      <path d="M-10 128Q33 112 70 128T147 124Q190 105 250 124V190H-10Z" fill="#103c9b" stroke="none" />
      <path d="M66 106Q49 110 35 95L13 58Q10 50 17 51L29 63 20 43Q19 34 26 36L38 54 32 32Q33 24 39 29L51 55 52 41Q55 35 60 41L59 73Q74 78 93 83L128 86Q146 82 177 68L181 36Q184 29 189 36L191 49 201 25Q206 19 209 27L205 48 216 31Q223 27 222 37L214 56 224 47Q232 46 228 56L205 92Q196 99 172 107L166 124Q124 142 80 121Z" fill="#f9f0d9" stroke="#f9f0d9" />
      <path d="M81 121L84 87 97 88Q112 111 137 87L149 83 160 120Q116 136 81 121Z" fill="#19398b" stroke="#19398b" />
      <g stroke="#173779" fill="#fff6e6">
        <path d="M83 59C73 14 152 3 154 53L155 59Q168 60 159 71L152 74C147 108 86 102 83 76Q68 70 76 61Z" />
        <path d="M81 61Q76 24 116 21Q151 15 156 53Q118 46 81 61Z" fill="#f8b655" />
        <path d="M101 46Q100 33 109 25M111 67L125 65M81 67L91 68M144 63L154 60" fill="none" />
        <path d="M92 66Q102 62 112 63Q114 76 104 77Q91 80 92 66ZM124 62Q133 57 144 59Q146 72 135 73Q125 75 124 62Z" fill="#659bd5" />
        <path d="M112 84Q120 91 127 82" fill="none" strokeWidth="3" />
      </g>
      <path d="M6 106Q30 125 54 115T103 117Q123 128 152 115T200 112T249 108M-5 142Q18 128 52 140T109 143M133 136Q161 123 185 135T230 137M70 164Q88 154 118 162T166 160" />
      <path d="M6 83L18 93M77 43L66 27M159 33L166 16M212 98L232 83M9 155L29 159M197 161L212 157" stroke="#8ee3fa" strokeWidth="5" />
      <circle cx="67" cy="15" r="4" /><circle cx="170" cy="52" r="5" /><circle cx="227" cy="74" r="3" />
    </>
  );
}

function Walk() {
  return (
    <g strokeWidth="3.6">
      <path d="M33 163Q102 158 141 163M165 164L210 163" stroke="#ad8b84" strokeWidth="2.5" />
      <g fill="#cad6e6">
        <path d="M81 103L80 148Q62 153 70 159H91L99 119 104 151Q97 157 104 160L127 158Q130 151 118 149L118 98Z" />
        <path d="M90 48Q68 51 63 68L54 98Q52 108 68 102L78 82 68 117Q92 125 99 116Q108 124 132 114L121 79 139 103Q146 106 150 97L134 65Q131 52 112 48Z" />
      </g>
      <path d="M80 85L85 70M114 70L120 82M99 114V83M82 53L95 76 119 52" strokeWidth="2.5" />
      <path d="M81 49Q77 41 72 43Q59 46 59 36Q57 31 64 30Q53 25 62 21Q56 14 65 13Q73 21 81 15Q93 2 109 12Q115 16 124 12Q127 8 131 13Q136 19 130 20Q145 22 135 30Q143 39 130 41L122 40Q119 56 101 54Z" fill="#faf3df" />
      <path d="M76 29Q85 28 88 24M70 37Q80 40 82 34M110 28Q117 33 126 28M89 49Q97 41 106 50" strokeWidth="2.4" />
      <g stroke="#a65a61" fill="#f2b7ad">
        <path d="M83 51L108 54 115 50 112 61 84 60ZM90 61L84 101 96 103 103 62Z" />
        <path d="M49 102L39 123Q33 132 46 136L65 137Q70 128 72 109Z" transform="rotate(13 56 117)" />
        <path d="M37 105L78 113" strokeWidth="6" />
      </g>
      <path d="M143 108Q141 99 149 101Q156 101 153 110L149 161" />
      <g fill="#faf3df">
        <path d="M173 130Q190 119 200 134Q212 146 198 152L200 162H188L184 152 177 163 166 162Q165 154 171 153Z" />
        <path d="M165 133Q153 125 157 120L165 119Q161 109 169 108Q169 99 178 103Q185 97 190 104Q198 103 198 113Q205 119 196 125L190 132Q179 142 165 133Z" />
        <path d="M188 113Q196 118 190 128Q182 137 182 124L184 117" fill="#b3c5dc" />
        <path d="M203 139Q213 140 214 129" />
        <circle cx="215" cy="122" r="6" />
      </g>
      <path d="M172 117L173 117M158 122L159 122" strokeWidth="5" />
      <path d="M172 136Q180 142 191 136" stroke="#b65059" strokeWidth="5" />
    </g>
  );
}

function OnePercent() {
  return (
    <g transform="rotate(-6 120 90)">
      <path d="M31 86L67 54 65 135M43 137L88 135M115 135L187 49" strokeWidth="13" />
      <path d="M103 67C105 35 144 44 140 70C136 98 100 93 103 67ZM163 119C162 88 204 92 199 122C196 150 160 146 163 119Z" strokeWidth="10" fill="#fff4c8" />
      <g stroke="none" fill="currentColor">
        {Array.from({ length: 23 }, (_, i) => (
          <circle key={i} cx={34 + i * 8} cy={157 - Math.sin(i / 4) * 2} r={1.1 + i / 9} />
        ))}
      </g>
      <path d="M67 25V34M43 31L48 38M86 33L81 39M201 53L214 44M208 69L223 70" strokeWidth="4.6" />
    </g>
  );
}

function Dandelion() {
  return (
    <g strokeWidth="2.6">
      <path d="M44 196Q75 148 76 101" strokeWidth="5" />
      <path d="M61 158Q58 134 27 135Q38 153 61 158ZM65 149Q103 145 104 124Q81 128 65 149Z" fill="#84c1a5" />
      {Array.from({ length: 16 }, (_, i) => (
        <g key={i} transform={`rotate(${i * 18 + 91} 76 96)`}>
          <path d={`M76 96L${75 + (i % 4)} 54`} />
          <path d="M76 55L68 47M76 54V43M76 54L83 47" strokeWidth="3.5" />
        </g>
      ))}
      <circle cx="76" cy="96" r="10" fill="#f5d08e" />
      {[[122, 51, 30], [162, 87, 46], [186, 17, 61], [188, 133, 23], [106, 12, 40]].map(([x, y, a]) => (
        <path key={x} d="M0 32Q-3 19 1 9L-10 3M1 9L-3 -1M1 9L4 -2M1 9L12 3M0 34L-1 38" transform={`translate(${x} ${y}) rotate(${a})`} />
      ))}
    </g>
  );
}

function Gesture() {
  return (
    <>
      <path d="M-5 151C84 168 43 74 98 47C132 31 148 64 141 78C135 92 147 99 151 103L139 108Q130 135 111 125C111 142 119 156 142 155Q163 154 180 140" />
      <path d="M94 81C79 63 70 118 100 103L91 129Q66 135 48 152M61 98C30 34 93 11 121 25Q143 19 149 33Q166 64 99 60Q78 65 87 78M123 89Q127 92 132 87M129 114L135 113" />
      <path d="M67 65Q74 29 112 36M53 87Q55 79 60 73M101 117L112 124M49 158Q66 157 78 143" strokeWidth="2.7" stroke="#abcdf8" />
      <path d="M178 141L170 119 205 28Q213 14 226 34L195 126Z" fill="#d8ab73" />
      <path d="M170 119L195 126M182 119L210 47M198 43L220 50M178 140L178 135" />
    </>
  );
}

function InProfile() {
  return (
    <g stroke="#8e4933">
      <path d="M71 169L71 116Q69 81 112 76L152 80Q178 83 177 131L174 169Z" fill="#ce8c6b" />
      <path d="M99 26Q95 40 94 45L84 57 93 60Q94 79 115 73L115 83Q130 96 145 81L142 53V26Z" fill="#f7dec3" />
      <path d="M91 42Q82 16 111 13Q141 4 153 28Q175 47 150 67Q153 71 166 75Q135 82 130 55Q139 43 131 38Q126 33 121 44L110 31Q104 42 91 42Z" fill="#974830" />
      <path d="M104 47V50M97 65L103 64M154 108Q151 146 103 147L78 130Q65 120 75 114Q81 109 100 119L123 124M99 108L94 115M96 119L91 137M167 132Q153 160 112 157L93 141" />
      <path d="M54 65Q32 65 37 52Q46 45 53 58Q54 37 65 43Q74 52 54 65Z" fill="#bd614e" strokeWidth="2.8" />
      <path d="M189 43L203 34M194 55L214 57M186 69L194 78" strokeWidth="3.2" />
    </g>
  );
}

function Daydream() {
  return (
    <>
      <path d="M0 146H240M17 153H190" strokeWidth="2.4" />
      <path d="M36 136Q21 111 44 108L182 110Q222 104 202 136L196 145H42Z" fill="#b4ccea" />
      <path d="M114 120L139 63Q149 48 161 63L202 108 187 125 153 93 144 126Z" fill="#4974b3" />
      <path d="M184 113L201 105Q214 90 219 100Q223 109 206 130L189 130Z" fill="#fff8df" />
      <path d="M69 113Q87 89 119 98L144 105 142 131 91 131Q76 132 69 113Z" fill="#fff8de" />
      <path d="M41 113Q40 87 65 88Q87 88 84 113Q83 132 62 132Q35 128 41 113Z" fill="#fff0d5" />
      <path d="M53 126Q35 134 31 119Q19 109 32 98Q28 81 47 83Q60 67 68 88L56 101 56 112Q45 112 53 126Z" fill="currentColor" />
      <path d="M67 100Q67 104 71 104M92 117L112 114 124 93M90 85L87 77 96 78 92 69M99 54L96 43 112 45 109 32M51 49Q63 40 66 56L56 60 67 68" strokeWidth="3.2" />
    </>
  );
}

export function Notebook() {
  return <path d="M36 48Q80 36 120 60Q160 36 204 48L202 139Q160 127 120 150Q80 127 37 139ZM120 60V148" />;
}

function Constellation() {
  const points = [[30, 70], [76, 30], [135, 48], [170, 21], [204, 75], [50, 137], [88, 107], [161, 105], [124, 158], [197, 136]];
  return (
    <>
      <path d="M30 70L76 30 135 48 170 21 204 75 197 136 124 158 50 137 30 70 88 107 76 30M50 137L88 107 135 48 161 105 204 75M88 107L124 158 161 105 197 136M88 107L161 105M135 48L204 75" stroke="#f09a58" strokeWidth="2.8" />
      {points.map(([x, y], i) => (
        <rect key={x} x={x - 7} y={y - 7} width="14" height="14" transform={`rotate(${i * 17} ${x} ${y})`} rx="2" fill={i % 3 === 0 ? '#ff9d44' : '#243753'} />
      ))}
      <path d="M20 106H26M46 33H49M199 35H202M168 151H172M97 69H100M106 19H109M14 82H17" strokeWidth="6" />
    </>
  );
}

function GildedPyramid() {
  return (
    <>
      <path d="M41 133L119 28 204 133Z" fill="#d89e4e" />
      <path d="M119 28L95 133H204Z" fill="#efcb78" />
      <path d="M99 58H143M82 79H160M60 108H181M109 58L92 79M130 82L145 106M84 109L73 131M158 108L178 132" strokeWidth="2.7" stroke="#9d4b39" />
      <path d="M42 149Q79 137 102 151T151 151Q175 141 199 149M70 61C31 72 23 23 51 29C70 33 54 54 45 44M170 61C209 72 217 23 189 29C170 33 186 54 195 44" stroke="#f4d393" strokeWidth="3" />
      <path d="M65 45Q58 15 84 16Q81 37 65 45ZM175 45Q182 15 156 16Q159 37 175 45Z" fill="#f4d393" strokeWidth="2" />
    </>
  );
}

function Sunrise() {
  return (
    <>
      <path d="M53 114C56 34 184 33 189 114Z" fill="#f1b962" />
      {Array.from({ length: 17 }, (_, i) => (
        <path key={i} transform={`rotate(${(i - 8) * 10} 120 114)`} d={i % 2 ? 'M120 39L120 23' : 'M120 38L120 10'} stroke="#f8daa1" strokeWidth="3.6" />
      ))}
      <path d="M14 114H226M45 128H195M76 141H165M114 155H126" />
      <path d="M45 60Q52 59 55 67Q60 56 70 58M158 76Q165 72 169 78Q175 69 184 74" stroke="#54362a" strokeWidth="3" />
    </>
  );
}

function Moustache() {
  return (
    <>
      <path d="M157 92L156 179 169 166 183 183 179 69Z" stroke="#db6667" fill="#a43942" />
      <path d="M66 113Q56 99 63 81L74 48 122 36 151 55 153 90Q150 136 115 139Q84 146 66 113Z" fill="#222532" />
      <path d="M57 84Q46 62 66 47L49 44Q62 33 76 34L68 25Q97 11 112 21L109 10Q127 10 140 26L140 16Q173 31 161 81L149 90Q150 67 142 55Q131 58 117 46Q108 59 78 54Z" fill="#a6a3a8" />
      <path d="M75 74Q85 69 94 77M115 77Q125 68 136 74M85 82V85M124 83V86M104 81L100 90 105 92" />
      <path d="M105 101C86 82 64 119 49 113C64 134 89 129 105 116C129 132 149 137 164 109C145 122 128 82 105 101Z" fill="#d8d5ce" />
      <path d="M94 105Q76 118 67 117M116 106Q132 120 146 117M66 46L87 34M103 31Q127 32 142 43" stroke="#505764" strokeWidth="2.7" />
    </>
  );
}

function Checkered() {
  return (
    <g transform="rotate(-8 120 91)">
      <path d="M41 30Q121 18 197 34L200 142 39 153Z" fill="#fffdf3" strokeWidth="2.7" />
      <path d="M42 52H197M41 77H198M40 101H198M40 126H198" stroke="#487baa" />
      <path d="M63 27V151M96 26V149M128 26V147M161 30V145" stroke="#d65b38" />
      <path d="M146 36Q148 14 170 13Q192 11 190 32L186 65C185 82 160 83 161 66L166 34Q169 27 176 32L174 54" stroke="#303e59" strokeWidth="5" />
      <path d="M70 89L98 119 154 68" stroke="#fff6e6" strokeWidth="17" />
      <path d="M70 89L98 119 154 68" strokeWidth="8" />
    </g>
  );
}

function Newton() {
  return (
    <>
      <path d="M34 142L178 143 209 128 64 128ZM36 144L37 152 180 154 208 138 209 128M180 154V143" fill="#81381c" />
      <path d="M65 127L66 46Q66 31 85 31H186Q201 31 201 47V128M41 138L42 55Q42 40 61 40H159Q175 40 175 55V138" strokeWidth="5.2" />
      {[69, 93, 117, 141, 165].map((x, i) => (
        <g key={x} transform={i === 4 ? 'rotate(-43 165 34)' : undefined}>
          <path d={`M${x - 9} 41L${x} 103L${x + 13} 31`} strokeWidth="2.6" />
          <circle cx={x} cy="105" r="11.5" fill={i === 4 ? '#f6d48b' : '#393539'} />
          <path d={`M${x - 5} 103q0 -4 4 -4`} strokeWidth="2.7" />
        </g>
      ))}
      <path d="M205 102L215 116M216 97L227 104" strokeWidth="3.4" />
    </>
  );
}

function Ribbon() {
  return (
    <>
      <path d="M19 131C24 37 96 40 121 104S217 135 219 65" stroke="#4264aa" strokeWidth="22" />
      <path d="M19 131C24 37 96 40 121 104S217 135 219 65" stroke="#89b8ea" strokeWidth="5" />
      <path d="M65 147C55 86 197 68 146 25C106 -7 62 47 119 98C143 119 168 114 176 141" stroke="#6b3a8f" strokeWidth="26" />
      <path d="M65 147C55 86 197 68 146 25C106 -7 62 47 119 98C143 119 168 114 176 141" stroke="#c94f82" strokeWidth="16" />
      <path d="M65 147C55 86 197 68 146 25C106 -7 62 47 119 98C143 119 168 114 176 141" stroke="#efa093" strokeWidth="5" />
    </>
  );
}

function LongShadow() {
  return (
    <>
      <path d="M240 35Q207 21 163 52T85 85Q39 87 0 110V180H240Z" fill="#f16c59" stroke="none" />
      <path d="M131 120L35 198H127L145 121 139 115Z" fill="#5b222d" stroke="none" />
      <g fill="#242433" stroke="#242433">
        <circle cx="138" cy="44" r="10" />
        <path d="M126 68Q126 55 138 57Q151 58 150 71L149 90 126 91Z" />
        <path d="M133 92L128 120M143 91L146 119M126 64L121 87M149 66L154 87" strokeWidth="7" />
      </g>
      <path d="M132 56L138 62 143 56M138 62L138 77" strokeWidth="2.5" />
      <path d="M106 44C94 25 115 16 118 32C123 4 149 10 147 25Q177 6 169 37" strokeDasharray="2 8" />
    </>
  );
}

function Dispersing() {
  return (
    <>
      <path d="M135 43Q74 20 14 89Q69 154 143 122" strokeWidth="6" />
      <path d="M125 52C72 28 43 108 95 126Q109 132 125 125L125 102H143V81H130Z" fill="#fff2d4" />
      <path d="M119 74Q90 65 92 91Q94 111 118 104L119 93H127L127 86H118Z" fill="currentColor" />
      <circle cx="103" cy="84" r="4" stroke="none" fill="#fff6dc" />
      <g stroke="none">
        {[[146, 37], [169, 46], [144, 59], [168, 82], [180, 22], [154, 89], [146, 105], [169, 116], [192, 51], [151, 136], [197, 92], [211, 130], [198, 19], [218, 68], [183, 145]].map(([x, y], i) => (
          <rect key={i} x={x} y={y} width={x < 160 ? 13 : 8} height={x < 160 ? 13 : 8} transform={`rotate(${(x - 145) / 2} ${x} ${y})`} fill={i % 3 === 0 ? '#fff1c4' : 'currentColor'} />
        ))}
      </g>
    </>
  );
}

function Flight() {
  return (
    <>
      <path d="M-5 63H42Q37 53 54 48Q58 29 76 38Q89 28 98 49Q111 47 111 63H127" />
      <path d="M129 57L115 46 122 42 137 46 153 33 130 19 139 13 169 24 190 14Q206 6 211 14Q215 22 194 30L176 39 169 70 159 75 157 48 137 58 132 72 124 74Z" fill="#8cc3da" />
      <path d="M10 139H67Q90 121 93 78Q100 121 118 139H141Q141 115 154 114Q145 89 169 85Q185 79 191 102Q209 115 191 139H238M78 139Q93 115 106 139M79 122H108M85 104H102" stroke="#ae4e36" />
      <path d="M8 154H231M163 151V115L177 99M163 132L154 124M47 149V120Q46 107 36 107Q23 109 28 123Q11 134 31 141" stroke="#307456" />
      <path d="M128 84Q113 95 99 86M123 138H137" strokeWidth="3" strokeDasharray="2 8" />
    </>
  );
}
