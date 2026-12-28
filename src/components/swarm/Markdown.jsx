// Markdown for answers and documents. Loaded on demand.
//
// Fast while streaming: the text is split into blocks and a finished block is
// never parsed again (lib/blocks.js).
// Safe with text from web pages: raw HTML is shown as text, links must be
// http(s) or mailto, and a picture is only ever a link. Drawing one would send
// its address, and any private note hidden in it, without a click.

import { memo, useMemo, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import CopyBtn from './CopyBtn';
import { definitionsIn, healTail, parseTable, splitBlocks, splitRow } from './lib/blocks';
import { hostOf, safeLink } from './lib/format';

const textOf = (node) => (node.type === 'text' ? node.value : (node.children || []).map(textOf).join(''));

function SafeLink({ href, children }) {
  const url = safeLink(href);
  return url ? <a href={url} target="_blank" rel="noopener noreferrer nofollow">{children}</a> : <span>{children}</span>;
}

const CodeBlock = memo(function CodeBlock({ text, lang, open }) {
  return (
    <figure className="sw-code">
      <figcaption>
        <span>{lang || 'text'}</span>
        {!open && <CopyBtn compact text={text} label="Copy code" />}
      </figcaption>
      <pre className="show-scrollbar" tabIndex={0}><code>{text}</code></pre>
    </figure>
  );
});

const COMPONENTS = {
  a: SafeLink,
  img: () => null,   // never reached: noPictures has made it a link
  pre: ({ node }) => {
    const code = node.children[0];
    const lang = code?.properties?.className?.[0]?.replace('language-', '');
    return <CodeBlock text={textOf(node).replace(/\n$/, '')} lang={lang} />;
  },
  // Headings inside an answer sit under the page's own heading.
  h1: ({ children }) => <h3 data-level="1">{children}</h3>,
  h2: ({ children }) => <h4 data-level="2">{children}</h4>,
  h3: ({ children }) => <h5 data-level="3">{children}</h5>,
  h4: ({ children }) => <h6 data-level="4">{children}</h6>,
};

// Bare links and ~~strikethrough~~, which plain CommonMark leaves as text.
const EXTRAS = /(https?:\/\/[^\s<>]+[^\s<>.,;:!?'")\]}])|~~(?=\S)([^~]+?)~~/g;
function extras() {
  const walk = (node) => {
    if (!node.children || node.tagName === 'a' || node.tagName === 'code') return;
    node.children = node.children.flatMap((child) => {
      if (child.type !== 'text' || !/https?:|~~/.test(child.value)) { walk(child); return child; }
      const out = [];
      let from = 0;
      for (const m of child.value.matchAll(EXTRAS)) {
        if (m.index > from) out.push({ type: 'text', value: child.value.slice(from, m.index) });
        out.push(m[1]
          ? { type: 'element', tagName: 'a', properties: { href: m[1] }, children: [{ type: 'text', value: m[1] }] }
          : { type: 'element', tagName: 'del', properties: {}, children: [{ type: 'text', value: m[2] }] });
        from = m.index + m[0].length;
      }
      if (from < child.value.length) out.push({ type: 'text', value: child.value.slice(from) });
      return out;
    });
  };
  return walk;
}

// ![alt](address) → [alt](address), or just the alt text inside another link.
function noPictures() {
  const walk = (node, inLink) => {
    node.children = node.children?.map((child) => {
      if (child.tagName !== 'img') { walk(child, inLink || child.tagName === 'a'); return child; }
      const { src, alt } = child.properties;
      const label = { type: 'text', value: alt || hostOf(src) || 'picture' };
      return inLink ? label : { type: 'element', tagName: 'a', properties: { href: src }, children: [label] };
    });
  };
  return (tree) => walk(tree, false);
}
const PLUGINS = [noPictures, extras];
const keepUrl = (url) => url;   // SafeLink decides

const Parsed = memo(function Parsed({ text, components = COMPONENTS }) {
  return <ReactMarkdown components={components} rehypePlugins={PLUGINS} urlTransform={keepUrl}>{text}</ReactMarkdown>;
});

const CELL = { ...COMPONENTS, p: ({ children }) => children };
const cellContent = (text) => (/[*_`[\]<~\\&]|:\/\//.test(text) ? <Parsed text={text} components={CELL} /> : text);

const Row = memo(function Row({ line, align }) {
  const cells = splitRow(line);
  return <tr>{align.map((a, i) => <td key={i} style={{ textAlign: a }}>{cellContent(cells[i] || '')}</td>)}</tr>;
});

function Table({ text }) {
  const { head, align: rule, rows } = parseTable(text);
  const key = head.map((_, i) => rule[i] || 'left').join();
  const align = useMemo(() => key.split(','), [key]);
  return (
    <div className="sw-table show-scrollbar" tabIndex={0} role="group" aria-label="Table">
      <table>
        <thead><tr>{head.map((h, i) => <th key={i} style={{ textAlign: align[i] }}>{cellContent(h)}</th>)}</tr></thead>
        <tbody>{rows.map((line, i) => <Row key={i} line={line} align={align} />)}</tbody>
      </table>
    </div>
  );
}

const Block = memo(function Block({ block, live, definitions }) {
  if (block.kind === 'code') return <CodeBlock text={block.text} lang={block.lang} open={live && block.open} />;
  if (block.kind === 'table') return <Table text={block.text} />;
  const text = live ? healTail(block.text) : block.text;
  return <Parsed text={definitions ? `${text}\n\n${definitions}` : text} />;
});

export default function Markdown({ text, live = false }) {
  const previous = useRef(null);
  const { blocks } = useMemo(() => { previous.current = splitBlocks(text, previous.current); return previous.current; }, [text]);
  const definitions = useMemo(() => (live ? '' : definitionsIn(text)), [text, live]);
  return (
    <div className="sw-prose" data-live={live || undefined}>
      {blocks.map((block, i) => (
        <div key={block.key} className="sw-block">
          <Block block={block} live={live && i === blocks.length - 1} definitions={definitions} />
        </div>
      ))}
    </div>
  );
}
