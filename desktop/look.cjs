// 그림 속 글자가 어디에 있는지 이 Mac에서 읽습니다. 그림은 밖으로 나가지 않습니다.
// macOS에 들어 있는 글자 인식(Vision)을 osascript 로 부릅니다. 따로 설치할 것이 없고 허락도 묻지 않습니다.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

/** 줄마다 띄어쓰기로 나눈 낱말과 그 자리를 적어 냅니다. 자리는 그림의 왼쪽 위에서 잰 0~1 입니다. */
const SCRIPT = `
ObjC.import('Vision'); ObjC.import('Foundation');
function run(argv) {
  const request = $.VNRecognizeTextRequest.alloc.init;
  request.recognitionLevel = 0;
  request.usesLanguageCorrection = false;
  request.recognitionLanguages = $(['ko-KR', 'en-US']);
  const handler = $.VNImageRequestHandler.alloc.initWithURLOptions($.NSURL.fileURLWithPath(argv[0]), $());
  const error = Ref();
  if (!handler.performRequestsError($([request]), error)) throw new Error(ObjC.unwrap(error[0].localizedDescription));
  const box = b => [b.origin.x, 1 - b.origin.y - b.size.height, b.origin.x + b.size.width, 1 - b.origin.y];
  const lines = [];
  for (let i = 0; i < request.results.count; i++) {
    const line = request.results.objectAtIndex(i);
    const top = line.topCandidates(1);
    if (!top.count) continue;
    const found = top.objectAtIndex(0);
    const text = ObjC.unwrap(found.string);
    const whole = box(line.boundingBox);
    const words = [...text.matchAll(/\\S+/g)].map(m => {
      const part = found.boundingBoxForRangeError($.NSMakeRange(m.index, m[0].length), null);
      return { text: m[0], box: part.isNil() ? whole : box(part.boundingBox) };
    });
    if (words.length) lines.push({ box: whole, words });
  }
  return JSON.stringify(lines);
}`;

/** 읽지 못하면 null. 그때는 AI가 눈으로 짚은 자리를 씁니다. */
async function read(bytes, signal) {
  if (process.platform !== 'darwin' || !(bytes instanceof Uint8Array) || !bytes.length || bytes.length > 40_000_000) return null;
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), '6log-look-'));
  const file = path.join(dir, 'image.png');
  try {
    await fs.promises.writeFile(file, bytes, { mode: 0o600 });
    const out = await new Promise((resolve, reject) => {
      const child = spawn('/usr/bin/osascript', ['-l', 'JavaScript', '-', file], { signal, timeout: 40_000, stdio: ['pipe', 'pipe', 'pipe'] });
      let text = '';
      let why = '';
      child.stdout.setEncoding('utf8').on('data', chunk => { text += chunk; });
      child.stderr.setEncoding('utf8').on('data', chunk => { why += chunk; });
      child.once('error', reject);
      child.once('close', code => (code ? reject(new Error(why.slice(0, 300) || 'osascript')) : resolve(text)));
      child.stdin.on('error', () => {});
      child.stdin.end(SCRIPT);
    });
    return JSON.parse(out);
  } catch (error) {
    console.error('그림 속 글자를 읽지 못했습니다.', error.message);
    return null;
  } finally {
    await fs.promises.rm(dir, { recursive: true, force: true });
  }
}

module.exports = { read };
