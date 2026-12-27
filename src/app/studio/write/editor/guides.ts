/** 기본 틀의 안내를 빈 칸에 흐리게 보여 줍니다. 안내는 글자가 아니라 블록에 붙은 표시라서 복사되거나 발행되지 않습니다. */
import { Extension } from '@tiptap/react';
import { Plugin } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

export const Guides = Extension.create({
  name: 'guides',
  addGlobalAttributes: () => [{ types: ['paragraph', 'heading', 'codeBlock', 'accordionTitle'], attributes: { guide: { default: null, rendered: false, keepOnSplit: false } } }],
  addProseMirrorPlugins: () => [
    new Plugin({
      props: {
        decorations(state) {
          const out: Decoration[] = [];
          state.doc.descendants((node, pos) => {
            if (!node.isTextblock) return true;
            if (node.attrs.guide && !node.childCount && node.type.name !== 'heading' && node.type.name !== 'accordionTitle') out.push(Decoration.node(pos, pos + node.nodeSize, { class: 'ed-guide', 'data-guide': node.attrs.guide, style: `--guide: ${JSON.stringify(node.attrs.guide)}` }));
            return false;
          });
          return out.length ? DecorationSet.create(state.doc, out) : null;
        },
      },
    }),
  ],
});
