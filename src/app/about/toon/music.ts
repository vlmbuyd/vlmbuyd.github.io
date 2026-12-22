/**
 * 이야기에 깔리는 음악. 피아노와 현, 두 겹을 함께 틀고 장면에 따라 현의 크기와 소리의 밝기만 바꿉니다.
 * 곡은 scripts/sound/theme.py 가 만듭니다. 끈 적이 있으면 다음에도 꺼진 채로 시작합니다.
 */
const LOOP = 68.3434693877551; // theme.py 가 알려 주는 한 바퀴의 길이
const PAD = 0.25;
const KEY = 'about-story-sound';
const HIGH = 16000;
/** 어느 화음 위에서도 어울리는 다섯 음 (D5 에서 떨어진 반음 수) */
const NOTES = [-7, -5, -3, 0, 2, 5, 7, 9, 12];

export type Mood = { strings: number; piano?: number; far?: boolean };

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
  on = true;

  constructor() {
    try {
      this.on = localStorage.getItem(KEY) !== 'off';
    } catch {
      /* 저장소를 막아 둔 브라우저에서는 켠 채로 시작합니다 */
    }
  }
  /** 소리 파일을 미리 받습니다. */
  fetch() {
    return (this.loading ??= Promise.all(['theme-piano', 'theme-strings', 'note'].map((n) => fetch(`/about/toon/${n}.m4a`).then((r) => r.arrayBuffer()))));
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
        const s = new AudioBufferSourceNode(ctx, { buffer: buffer as AudioBuffer, loop: true, loopStart: PAD, loopEnd: PAD + LOOP });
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
  }
  /** 화면을 누를 때의 한 음. 누를수록 천천히 올라갔다 내려옵니다. */
  pluck() {
    if (!this.ctx || !this.note || !this.on) return;
    const i = this.step++ % (NOTES.length * 2 - 2);
    const semi = NOTES[i < NOTES.length ? i : NOTES.length * 2 - 2 - i];
    const s = new AudioBufferSourceNode(this.ctx, { buffer: this.note, playbackRate: 2 ** (semi / 12) });
    s.connect(new GainNode(this.ctx, { gain: 0.42 })).connect(this.master);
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
    if (!ctx) return;
    this.master.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    setTimeout(() => ctx.close().catch(() => {}), 1600);
  }
}
