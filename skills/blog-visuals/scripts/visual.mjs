#!/usr/bin/env node
// 블로그 그림 도구 명령줄. 어떤 AI 도구(Claude Code, Codex, Cursor 등)든 이 명령으로 같은 검사와 그림을 얻습니다.
// 실행: node skills/blog-visuals/scripts/visual.mjs <명령> ...  (블로그 저장소 뿌리에서, Node 22.18 이상)
import { register } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '../../..');
const SKILL = path.resolve(here, '..');
register(pathToFileURL(path.join(ROOT, 'design-system/scripts/hook.mjs')).href);
register(pathToFileURL(path.join(here, 'hook.mjs')).href);

const v = await import(pathToFileURL(path.join(ROOT, 'design-system/visuals/index.ts')).href);
const { DOODLES } = await import(pathToFileURL(path.join(ROOT, 'src/lib/doodles.ts')).href);
const matter = (await import(pathToFileURL(path.join(ROOT, 'node_modules/gray-matter/index.js')).href)).default;

const args = process.argv.slice(2);
const cmd = args.shift();
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  if (i < 0) return fallback;
  const val = args[i + 1];
  args.splice(i, val && !val.startsWith('--') ? 2 : 1);
  return val && !val.startsWith('--') ? val : true;
};
const read = (p) => (p === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(path.resolve(p), 'utf8'));
const DOODLE_JSON = path.join(ROOT, 'src/data/doodles.json');
const DS = path.join(ROOT, 'design-system');
const TEMPLATES = path.join(DS, 'templates');

// 돌려쓰기 검사에 쓰는 낙서 모음: 블로그의 낙서 전부와 디자인 시스템의 틀. 틀을 그대로 내도 걸립니다.
const templateDoodles = Object.fromEntries(
  fs
    .readdirSync(TEMPLATES)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(TEMPLATES, f), 'utf8')))
    .filter((j) => j.strokes)
    .map((j) => [j.name, j.strokes.map(v.toStroke)]),
);
const LIBRARY = { ...templateDoodles, ...DOODLES };
const doodleOptions = (update) => ({ existing: Object.keys(LIBRARY), library: LIBRARY, update });

function posts() {
  const dir = path.join(ROOT, 'content/posts');
  const walk = (d) =>
    fs.existsSync(d)
      ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.md') ? [path.join(d, e.name)] : []))
      : [];
  return walk(dir).map((file) => {
    const { data, content } = matter(fs.readFileSync(file, 'utf8'));
    return { file, slug: path.basename(file, '.md').normalize('NFC'), data, body: content };
  });
}

function print(issues) {
  console.log(v.formatIssues(issues));
  if (v.hasErrors(issues)) process.exitCode = 1;
}

const isDoodle = (text) => /"strokes"\s*:/.test(text);

const commands = {
  /** 설계도 하나를 검사합니다. 썸네일 낙서인지 본문 그림인지 스스로 알아봅니다. */
  check() {
    const text = read(args[0] ?? '-');
    if (isDoodle(text)) {
      const r = v.checkDoodle(v.extractJson(text) ?? text, doodleOptions(Boolean(flag('update', false))));
      print(r.issues);
    } else {
      print(v.checkSketch(v.extractJson(text) ?? text).issues);
    }
  },

  /** 글 하나를 검사합니다: 본문의 ```sketch 블록, 썸네일 낙서가 다른 글과 겹치는지, 시리즈 앞 글과 색이 겹치는지 */
  'check-post'() {
    const file = path.resolve(args[0]);
    const all = posts();
    const me = all.find((p) => p.file === file) ?? { file, ...matter(read(file)), body: matter(read(file)).content, slug: path.basename(file, '.md') };
    const issues = [];
    const blocks = [...me.body.matchAll(/```sketch\s*\n([\s\S]*?)```/g)];
    blocks.forEach((m, i) => {
      for (const issue of v.checkSketch(m[1]).issues) issues.push({ ...issue, message: `그림 ${i + 1}: ${issue.message}` });
    });
    for (const [where, text] of [['제목', me.data.title ?? ''], ['요약', me.data.description ?? '']]) issues.push(...v.checkText(String(text), where));
    const motif = me.data.motif;
    if (!motif && !me.data.photo) issues.push({ level: 'warn', code: 'no-motif', message: '썸네일 낙서(motif)도 사진(photo)도 없습니다. 이 글만의 낙서를 그려 주세요.' });
    if (motif && !DOODLES[motif]) issues.push({ level: 'error', code: 'unknown-motif', message: `motif "${motif}" 낙서가 없습니다. add-doodle 로 먼저 더해 주세요.` });
    if (motif) {
      const others = all.filter((p) => p.file !== me.file && p.data.motif === motif);
      if (others.length) issues.push({ level: 'warn', code: 'motif-reused', message: `motif "${motif}" 를 다른 글 ${others.length}개도 씁니다. 글마다 새 낙서를 그리는 것이 이 블로그의 원칙입니다.` });
    }
    if (me.data.series) {
      const siblings = all.filter((p) => p.file !== me.file && p.data.series === me.data.series);
      const near = siblings
        .filter((p) => me.data.seriesOrder == null || Math.abs((p.data.seriesOrder ?? 0) - me.data.seriesOrder) <= 1)
        .filter((p) => p.data.color && p.data.color === me.data.color);
      if (me.data.color && near.length) issues.push({ level: 'warn', code: 'series-color', message: `바로 앞뒤 시리즈 글과 색(${me.data.color})이 같습니다. 시리즈 글은 회차마다 색을 바꿉니다.` });
    }
    console.log(`그림 ${blocks.length}개를 봤습니다.`);
    print(issues);
  },

  /** 설계도를 SVG(또는 PNG) 파일로 그립니다. */
  async render() {
    const text = read(args[0] ?? '-');
    const out = flag('out');
    const theme = flag('theme', 'dark');
    const category = flag('category', 'article');
    const activity = Boolean(flag('activity', false));
    const bare = Boolean(flag('bare', false));
    let svg;
    if (isDoodle(text)) {
      const r = v.checkDoodle(v.extractJson(text) ?? text, { update: true });
      if (!r.strokes) return print(r.issues);
      svg = activity
        ? v.activitySvg({ strokes: r.strokes, size: flag('size', 'list'), theme })
        : v.thumbnailSvg({ strokes: r.strokes, seed: r.draft.name, category, color: r.draft.color, shape: flag('shape', 'card'), bare, theme, standalone: true });
    } else {
      const r = v.checkSketch(v.extractJson(text) ?? text);
      if (!r.spec) return print(r.issues);
      svg = v.sketchSvg(r.spec, { theme, category, seed: r.spec.caption });
    }
    if (!out) return void process.stdout.write(svg + '\n');
    if (String(out).endsWith('.png')) {
      const sharp = (await import(pathToFileURL(path.join(ROOT, 'node_modules/sharp/dist/index.mjs')).href)).default;
      await sharp(Buffer.from(svg), { density: 144 }).png().toFile(out);
    } else fs.writeFileSync(out, svg);
    console.log(`${out} 에 그렸습니다.`);
  },

  /** AI에게 줄 요청 글을 만듭니다. 스킬을 못 읽는 도구나 API로 부탁할 때 씁니다. */
  prompt() {
    const kind = args.shift();
    if (kind === 'thumbnail') {
      const file = path.resolve(args[0]);
      const all = posts();
      const me = all.find((p) => p.file === file);
      const { data, content } = me ?? matter(read(file));
      const siblings = data.series ? all.filter((p) => p.data.series === data.series && p.file !== file).sort((a, b) => (a.data.seriesOrder ?? 0) - (b.data.seriesOrder ?? 0) || String(a.data.date).localeCompare(String(b.data.date))) : [];
      const p = v.thumbnailPrompt({
        title: data.title,
        description: data.description,
        category: data.category,
        tags: data.tags,
        body: (me?.body ?? content).slice(0, 2400),
        series: data.series ? { name: data.series, siblings: siblings.map((s) => ({ title: s.data.title, motif: s.data.motif, color: s.data.color })) } : undefined,
        usedMotifs: Object.keys(DOODLES),
      });
      console.log(`=== system ===\n${p.system}\n=== user ===\n${p.user}`);
    } else if (kind === 'sketch') {
      const context = flag('context') ?? read(args[0] ?? '-');
      const p = v.sketchPrompt({ context: String(context), kind: flag('kind'), hint: flag('hint') });
      console.log(`=== system ===\n${p.system}\n=== user ===\n${p.user}`);
    } else {
      console.log('prompt thumbnail <글.md> 또는 prompt sketch --context "문단"');
      process.exitCode = 1;
    }
  },

  /** 검사를 통과한 낙서를 src/data/doodles.json 에 더하고, --post 를 주면 글 앞머리에 motif 와 color 를 적습니다. */
  'add-doodle'() {
    const text = read(args[0] ?? '-');
    const update = Boolean(flag('update', false));
    const post = flag('post');
    const r = v.checkDoodle(v.extractJson(text) ?? text, doodleOptions(update));
    if (v.hasErrors(r.issues)) return print(r.issues);
    const current = fs.existsSync(DOODLE_JSON) ? fs.readFileSync(DOODLE_JSON, 'utf8') : '{}';
    const builtIn = !JSON.parse(current || '{}')[r.draft.name] && DOODLES[r.draft.name];
    if (builtIn) {
      console.log(`"${r.draft.name}" 는 src/lib/doodles.ts 에 있는 기본 낙서라 여기서 바꾸지 않습니다. 새 이름을 지어 주세요.`);
      process.exitCode = 1;
      return;
    }
    fs.writeFileSync(DOODLE_JSON, v.upsertDoodle(current, r.draft.name, v.toEntry(r.draft)));
    console.log(`src/data/doodles.json 에 "${r.draft.name}" 낙서를 더했습니다.`);
    if (post) {
      const file = path.resolve(String(post));
      const src = fs.readFileSync(file, 'utf8');
      const m = src.match(/^---\n([\s\S]*?)\n---/);
      if (!m) return console.log('글 앞머리(---)를 찾지 못해 motif 는 직접 적어 주세요.');
      let head = m[1];
      const set = (key, val) => {
        if (!val) return;
        head = new RegExp(`^${key}:.*$`, 'm').test(head) ? head.replace(new RegExp(`^${key}:.*$`, 'm'), `${key}: ${val}`) : `${head}\n${key}: ${val}`;
      };
      set('motif', r.draft.name);
      set('color', r.draft.color);
      fs.writeFileSync(file, src.replace(m[0], `---\n${head}\n---`));
      console.log(`${path.relative(ROOT, file)} 앞머리에 motif${r.draft.color ? ', color' : ''} 를 적었습니다. 본문은 건드리지 않았습니다.`);
    }
    if (r.issues.length) print(r.issues);
  },

  /** 어떤 낙서를 어느 글이 쓰는지 봅니다. */
  motifs() {
    const use = new Map();
    for (const p of posts()) if (p.data.motif) use.set(p.data.motif, [...(use.get(p.data.motif) ?? []), p.slug]);
    for (const name of Object.keys(DOODLES).sort()) console.log(`${name.padEnd(16)} ${use.get(name)?.length ?? 0}  ${(use.get(name) ?? []).slice(0, 3).join(', ')}`);
  },

  /** 디자인 시스템의 틀(design-system/templates)을 보여 주거나 새 파일로 꺼냅니다. 틀은 뼈대라 내용은 글에 맞게 새로 채웁니다. */
  frame() {
    const name = args[0];
    const files = fs.readdirSync(TEMPLATES).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''));
    if (!name || !files.includes(name)) {
      console.log(`틀: ${files.join(', ')}\n쓰는 법: frame <틀 이름> [--out 새파일.json]`);
      process.exitCode = name ? 1 : 0;
      return;
    }
    const body = fs.readFileSync(path.join(TEMPLATES, `${name}.json`), 'utf8');
    const out = flag('out');
    if (!out) return void process.stdout.write(body);
    fs.writeFileSync(path.resolve(String(out)), body);
    console.log(`${out} 에 ${name} 틀을 꺼냈습니다. 이름, 장면 설명, 획(또는 글자)을 글에 맞게 모두 새로 채워 주세요.`);
  },

  /** design-system/visuals/prompts.ts 의 지침을 skills/blog-visuals/prompts/*.md 로 다시 뽑습니다. */
  prompts() {
    const files = { 'thumbnail.md': v.THUMBNAIL_GUIDE, 'sketch.md': v.SKETCH_GUIDE, 'image-model.md': v.IMAGE_MODEL_GUIDE };
    const dir = path.join(SKILL, 'prompts');
    fs.mkdirSync(dir, { recursive: true });
    const head = '<!-- 이 파일은 design-system/visuals/prompts.ts 에서 뽑았습니다. 고칠 때는 그 파일을 고친 뒤 `node skills/blog-visuals/scripts/visual.mjs prompts --write` 를 실행합니다. -->\n\n';
    const write = Boolean(flag('write', false));
    let stale = false;
    for (const [name, body] of Object.entries(files)) {
      const p = path.join(dir, name);
      const next = head + body.trimEnd() + '\n';
      const same = fs.existsSync(p) && fs.readFileSync(p, 'utf8') === next;
      if (write) fs.writeFileSync(p, next);
      else if (!same) stale = true;
    }
    if (stale) {
      console.log('prompts/*.md 가 prompts.ts 와 다릅니다. --write 로 다시 뽑아 주세요.');
      process.exitCode = 1;
    } else console.log('prompts/*.md 가 최신입니다.');
  },
};

if (!commands[cmd]) {
  console.log(`쓰는 법: node skills/blog-visuals/scripts/visual.mjs <명령>

  frame [틀 이름] [--out 새파일.json]   디자인 시스템의 틀 보기, 꺼내기 (thumbnail, activity, flow, layers, compare, cycle, graph, bars)
  check <파일.json|->            낙서나 본문 그림 설계도 검사 (--update: 기존 낙서 고치기)
  check-post <글.md>             글 속 그림, 낙서 중복, 시리즈 색 검사
  render <파일.json> [--out a.svg|a.png] [--theme dark|light] [--category article|study|journal|review]
                                 [--shape card|wide|cover|square] [--bare] [--activity --size list|detail]
  prompt thumbnail <글.md>       AI에게 줄 썸네일 요청 글
  prompt sketch --context "문단" [--kind flow]
  add-doodle <파일.json> [--post 글.md]   낙서를 src/data/doodles.json 에 더하고 글에 motif 적기
  motifs                         낙서별로 쓰는 글 수
  prompts [--write]              prompts/*.md 를 prompts.ts 에서 다시 뽑기`);
  process.exitCode = cmd ? 1 : 0;
} else {
  await commands[cmd]();
}
