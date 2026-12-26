/** 코드 블록 오른쪽 위의 언어 고르기와 복사 단추 */
import type { Editor } from '@tiptap/core';
import type { Node as PMNode } from '@tiptap/pm/model';
import type { NodeView, ViewMutationRecord } from '@tiptap/pm/view';

/** 글에 적는 이름과 화면에 보일 이름. 블로그가 색을 칠할 수 있는 언어만 둡니다. */
export const LANGUAGES: [string, string][] = [
  ['typescript', 'TypeScript'], ['tsx', 'TSX'], ['javascript', 'JavaScript'], ['jsx', 'JSX'], ['java', 'Java'], ['kotlin', 'Kotlin'],
  ['python', 'Python'], ['bash', 'Bash'], ['json', 'JSON'], ['yaml', 'YAML'], ['html', 'HTML'], ['css', 'CSS'], ['scss', 'SCSS'],
  ['sql', 'SQL'], ['graphql', 'GraphQL'], ['http', 'HTTP'], ['diff', 'Diff'], ['markdown', 'Markdown'], ['go', 'Go'], ['rust', 'Rust'],
  ['swift', 'Swift'], ['c', 'C'], ['cpp', 'C++'], ['csharp', 'C#'], ['php', 'PHP'], ['ruby', 'Ruby'], ['docker', 'Dockerfile'], ['text', '일반 글'],
];
const SHORT: Record<string, string> = { ts: 'typescript', js: 'javascript', py: 'python', sh: 'bash', shell: 'bash', yml: 'yaml', md: 'markdown', txt: 'text', kt: 'kotlin' };
export const languageLabel = (lang: string) => LANGUAGES.find(([id]) => id === (SHORT[lang] ?? lang))?.[1] ?? lang;

export class PlainCode implements NodeView {
  dom = document.createElement('div');
  contentDOM = document.createElement('code');
  private select = document.createElement('select');
  private bar = document.createElement('div');
  private timer = 0;

  constructor(private node: PMNode, private editor: Editor, private getPos: () => number | undefined, private stays: (node: PMNode) => boolean) {
    this.dom.className = 'ed-code';
    const pre = document.createElement('pre');
    pre.append(this.contentDOM);
    this.bar.className = 'ed-code-bar';
    this.bar.contentEditable = 'false';
    this.select.setAttribute('aria-label', '코드 언어');
    this.select.title = '코드 언어';
    this.select.append(new Option('언어 자동', ''), ...LANGUAGES.map(([id, label]) => new Option(label, id)));
    this.select.addEventListener('change', () => {
      const pos = this.getPos();
      if (pos == null) return;
      const { state, view } = this.editor;
      view.dispatch(state.tr.setNodeMarkup(pos, undefined, { ...this.node.attrs, language: this.select.value || null }));
      view.focus();
    });
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.textContent = '복사';
    copy.setAttribute('aria-live', 'polite');
    copy.addEventListener('mousedown', (e) => e.preventDefault());
    copy.addEventListener('click', () => {
      const say = (text: string) => {
        copy.textContent = text;
        window.clearTimeout(this.timer);
        this.timer = window.setTimeout(() => { copy.textContent = '복사'; }, 1600);
      };
      navigator.clipboard.writeText(this.node.textContent).then(() => say('복사했어요'), () => say('복사하지 못했어요'));
    });
    this.bar.append(this.select, copy);
    this.dom.append(this.bar, pre);
    this.show();
  }

  private show() {
    const lang = String(this.node.attrs.language ?? '');
    this.contentDOM.className = lang ? `language-${lang}` : '';
    // 목록에 없는 이름이나 ts 같은 줄임말은 적힌 그대로 보여 주고, 직접 고르기 전에는 바꾸지 않습니다.
    if (![...this.select.options].some((o) => o.value === lang)) this.select.append(new Option(languageLabel(lang), lang));
    this.select.value = lang;
  }

  update(node: PMNode) {
    if (node.type !== this.node.type || !this.stays(node)) return false;
    this.node = node;
    this.show();
    return true;
  }
  stopEvent(e: Event) {
    return this.bar.contains(e.target as Node);
  }
  ignoreMutation(m: ViewMutationRecord) {
    return !this.contentDOM.contains(m.target);
  }
  destroy() {
    window.clearTimeout(this.timer);
  }
}
