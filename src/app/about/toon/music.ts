/**
 * 이야기에 깔리는 음악과 장면 소리.
 * - 음악은 피아노와 현, 두 겹을 함께 틀고 장면에 따라 현의 크기와 소리의 밝기만 바꿉니다.
 * - 곡은 이야기마다 다릅니다(SONGS). 소개 페이지의 왈츠는 scripts/sound/theme.py, 군대 일기의 느린 걸음은 scripts/sound/march.py 가 만듭니다.
 * - 장면 소리(버스, 전철, 세탁기, 풀벌레)는 음악 밑에 작게 깔립니다. scripts/sound/ambience.py 가 만들고, 그 장이 가까워질 때 하나씩 받습니다.
 * - 끈 적이 있으면 다음에도 꺼진 채로 시작합니다.
 */
/** 파일 이름의 앞말과, 만드는 스크립트가 알려 주는 한 바퀴의 길이. notes 는 누를 때 나는 음(D5 에서 떨어진 반음 수)으로, 그 곡의 어느 화음 위에서도 어울리는 다섯 음입니다. */
const SONGS = {
  theme: { loop: 50.93616780045352, notes: [-7, -5, -3, 0, 2, 5, 7, 9, 12] },
  march: { loop: 54.857142857142854, notes: [-10, -7, -5, -3, 0, 2, 5, 7, 9] },
};
export type Song = keyof typeof SONGS;
const PAD = 0.25;
const AIR = 16; // ambience.py 의 LONG
const QUIET = 0.42; // 장면 소리는 음악보다 훨씬 작습니다
const KEY = 'about-story-sound';
const HIGH = 16000;

export type Air = 'paper' | 'night' | 'washer' | 'desk' | 'crowd' | 'tree' | 'heart' | 'subway' | 'bus';
/** air 는 그 자리에서 들리는 소리와 크기 */
export type Mood = { strings: number; piano?: number; far?: boolean; air?: [Air, number] };
type Bed = { gain: GainNode; source: AudioBufferSourceNode | null; end?: ReturnType<typeof setTimeout> };

export class Music {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private tone!: BiquadFilterNode;
  private piano!: GainNode;
  private strings!: GainNode;
  private note: AudioBuffer | null = null;
  private sources: AudioBufferSourceNode[] = [];
  private loading: Promise<ArrayBuffer[]> | null = null;
  private step = 3;
  private mood: Mood = { strings: 0 };
  private airs = new Map<Air, Promise<ArrayBuffer>>();
  private beds = new Map<Air, Bed>();
  private hush = 1;
  on = true;

  constructor(private song: Song = 'theme') {
    try {
      this.on = localStorage.getItem(KEY) !== 'off';
    } catch {
      /* 저장소를 막아 둔 브라우저에서는 켠 채로 시작합니다 */
    }
  }
  /** 소리 파일을 미리 받습니다. */
  fetch() {
    return (this.loading ??= Promise.all([`${this.song}-piano`, `${this.song}-strings`, 'note'].map((n) => fetch(`/about/toon/${n}.m4a`).then((r) => r.arrayBuffer()))));
  }
  /** 누른 순간에 불러야 브라우저가 소리를 허락합니다. */
  async start() {
    if (this.ctx) return this.wake();
    const ctx = (this.ctx = new AudioContext());
    this.master = new GainNode(ctx, { gain: 0 });
    this.tone = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: HIGH, Q: 0.3 });
    this.piano = new GainNode(ctx, { gain: 1 });
    this.strings = new GainNode(ctx, { gain: this.mood.strings });
    this.piano.connect(this.tone);
    this.strings.connect(this.tone);
    this.tone.connect(this.master).connect(ctx.destination);
    this.wake();
    try {
      const [a, b, note] = await Promise.all((await this.fetch()).map((v) => ctx.decodeAudioData(v)));
      if (ctx.state === 'closed') return;
      this.note = note;
      const at = ctx.currentTime + 0.08;
      this.sources = [[a, this.piano], [b, this.strings]].map(([buffer, to]) => {
        const s = new AudioBufferSourceNode(ctx, { buffer: buffer as AudioBuffer, loop: true, loopStart: PAD, loopEnd: PAD + SONGS[this.song].loop });
        s.connect(to as GainNode);
        s.start(at, PAD);
        return s;
      });
      this.play(this.mood);
      this.master.gain.setTargetAtTime(this.on ? 0.95 : 0, at, 0.9);
    } catch {
      this.loading = null; // 소리를 받지 못해도 이야기는 이어집니다
    }
  }
  wake = () => void this.ctx?.resume().catch(() => {});
  rest = () => void this.ctx?.suspend().catch(() => {});
  /** 장면의 기분. far 는 멀리서 들리는 것처럼 어둡게 */
  play(mood: Mood) {
    this.mood = mood;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.strings.gain.setTargetAtTime(mood.strings, now, 1.4);
    this.piano.gain.setTargetAtTime(mood.piano ?? 1, now, 1);
    this.tone.frequency.setTargetAtTime(mood.far ? 620 : HIGH, now, mood.far ? 0.5 : 0.9);
    this.hush = 1;
    this.breathe();
  }
  /** 다음 장면의 소리를 미리 받아 둡니다. */
  warm(mood?: Mood) {
    const name = mood?.air?.[0];
    if (!name || this.airs.has(name)) return;
    const got = fetch(`/about/toon/amb-${name}.m4a`).then((r) => r.arrayBuffer());
    got.catch(() => this.airs.delete(name));
    this.airs.set(name, got);
  }
  /** 장면이 스스로 소리를 줄이고 키웁니다. 전철이 역에 서거나 떨림이 가라앉을 때 씁니다. */
  level(v: number) {
    if (Math.abs(v - this.hush) < 0.03) return;
    this.hush = v;
    this.breathe(0.25);
    if (this.mood.far && this.ctx) this.tone.frequency.setTargetAtTime(620 + (HIGH - 620) * (1 - v) ** 3, this.ctx.currentTime, 0.4); // 떨림이 가라앉을수록 음악도 가까워집니다
  }
  /** 지금 장면의 소리만 남기고 나머지는 천천히 줄입니다. */
  private breathe(slow = 0.9) {
    const { ctx } = this;
    if (!ctx) return;
    const [name, size] = this.mood.air ?? [];
    for (const [key, bed] of this.beds) {
      if (key === name) continue;
      bed.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.7);
      bed.end ??= setTimeout(() => {
        bed.source?.stop();
        this.beds.delete(key);
      }, 4200);
    }
    if (!name) return;
    let bed = this.beds.get(name);
    if (!bed) {
      const made: Bed = (bed = { gain: new GainNode(ctx, { gain: 0 }), source: null });
      made.gain.connect(this.master);
      this.beds.set(name, made);
      this.warm(this.mood);
      this.airs
        .get(name)!
        .then((v) => ctx.decodeAudioData(v.slice(0)))
        .then((buffer) => {
          if (this.ctx !== ctx || this.beds.get(name) !== made) return;
          made.source = new AudioBufferSourceNode(ctx, { buffer, loop: true, loopStart: PAD, loopEnd: PAD + AIR });
          made.source.connect(made.gain);
          made.source.start(0, PAD + Math.random() * AIR);
        })
        .catch(() => this.beds.delete(name));
    }
    clearTimeout(bed.end);
    bed.end = undefined;
    bed.gain.gain.setTargetAtTime(size! * this.hush * QUIET, ctx.currentTime, slow);
  }
  /** 화면을 누를 때의 한 음. 누를수록 천천히 올라갔다 내려옵니다. */
  pluck(size = 1) {
    if (!this.ctx || !this.note || !this.on) return;
    const { notes: NOTES } = SONGS[this.song];
    const i = this.step++ % (NOTES.length * 2 - 2);
    const semi = NOTES[i < NOTES.length ? i : NOTES.length * 2 - 2 - i];
    const s = new AudioBufferSourceNode(this.ctx, { buffer: this.note, playbackRate: 2 ** (semi / 12) });
    s.connect(new GainNode(this.ctx, { gain: 0.42 * size })).connect(this.master);
    s.start();
  }
  toggle() {
    this.on = !this.on;
    try {
      localStorage.setItem(KEY, this.on ? 'on' : 'off');
    } catch {
      /* 위와 같습니다 */
    }
    this.wake();
    this.master?.gain.setTargetAtTime(this.on ? 0.95 : 0, this.ctx!.currentTime, 0.25);
    return this.on;
  }
  /** 천천히 줄이고 닫습니다. */
  stop() {
    const { ctx } = this;
    this.ctx = null;
    this.beds.forEach((b) => clearTimeout(b.end));
    this.beds.clear();
    if (!ctx) return;
    this.master.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    setTimeout(() => ctx.close().catch(() => {}), 1600);
  }
}
