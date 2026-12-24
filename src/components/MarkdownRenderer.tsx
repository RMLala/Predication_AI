import type { ReactNode } from 'react';

interface MarkdownRendererProps {
  content: string;
  className?: string;
  pulpitScale?: number;
}

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null = pattern.exec(text);
  let key = 0;

  while (match !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key++} className="font-semibold text-[#14171A] dark:text-[#F0F4F8]">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key++}
          className="font-mono text-[0.9em] px-1.5 py-0.5 rounded bg-[#EEF1F5] dark:bg-[#1E2632] text-[#1E3A5F] dark:text-[#9FC0EC]"
        >
          {token.slice(1, -1)}
        </code>,
      );
    }
    lastIndex = match.index + token.length;
    match = pattern.exec(text);
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

export function MarkdownRenderer({ content, className = '', pulpitScale }: MarkdownRendererProps) {
  const lines = (content || '').split('\n');
  const blocks: ReactNode[] = [];
  let listItems: { ordered: boolean; items: string[] } | null = null;
  let quoteLines: string[] = [];
  let key = 0;

  const flushList = () => {
    if (!listItems) return;
    const { ordered, items } = listItems;
    if (ordered) {
      blocks.push(
        <ol
          key={key++}
          className="my-3 pl-5 list-decimal space-y-1.5 text-[#272E36] dark:text-[#D5DCE4]"
        >
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(item)}
            </li>
          ))}
        </ol>,
      );
    } else {
      blocks.push(
        <ul
          key={key++}
          className="my-3 pl-5 list-disc space-y-1.5 text-[#272E36] dark:text-[#D5DCE4] marker:text-[#1E3A5F]/60 dark:marker:text-[#7DA3D6]/70"
        >
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(item)}
            </li>
          ))}
        </ul>,
      );
    }
    listItems = null;
  };

  const flushQuote = () => {
    if (quoteLines.length === 0) return;
    blocks.push(
      <blockquote
        key={key++}
        className="my-4 px-5 py-4 rounded-lg bg-[#F1F4F8] dark:bg-[#19202B] border border-[#E2E6EB] dark:border-[#26303D] font-display italic text-[#1E3A5F] dark:text-[#C5D8F0] leading-relaxed"
      >
        {quoteLines.map((line, i) => (
          <p key={i} className={i > 0 ? 'mt-2' : ''}>
            {renderInline(line)}
          </p>
        ))}
      </blockquote>,
    );
    quoteLines = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    const trimmed = line.trim();

    if (trimmed.startsWith('>')) {
      flushList();
      quoteLines.push(trimmed.replace(/^>\s?/, ''));
      continue;
    } else {
      flushQuote();
    }

    if (trimmed === '') {
      flushList();
      continue;
    }

    if (/^---+$/.test(trimmed)) {
      flushList();
      blocks.push(
        <hr key={key++} className="my-6 border-0 border-t border-[#E2E6EB] dark:border-[#232B36]" />,
      );
      continue;
    }

    if (trimmed.startsWith('### ')) {
      flushList();
      blocks.push(
        <h3
          key={key++}
          className="mt-5 mb-2 font-sans text-base font-semibold text-[#14171A] dark:text-[#F0F4F8]"
        >
          {renderInline(trimmed.slice(4))}
        </h3>,
      );
      continue;
    }

    if (trimmed.startsWith('## ')) {
      flushList();
      blocks.push(
        <h2
          key={key++}
          className="mt-6 mb-2.5 font-display text-xl font-medium tracking-tight text-[#14171A] dark:text-[#F0F4F8]"
        >
          {renderInline(trimmed.slice(3))}
        </h2>,
      );
      continue;
    }

    if (trimmed.startsWith('# ')) {
      flushList();
      blocks.push(
        <h1
          key={key++}
          className="mt-4 mb-3 font-display text-2xl font-medium tracking-tight text-[#14171A] dark:text-[#F0F4F8]"
        >
          {renderInline(trimmed.slice(2))}
        </h1>,
      );
      continue;
    }

    if (/^[-*•]\s+/.test(trimmed)) {
      if (!listItems || listItems.ordered) {
        flushList();
        listItems = { ordered: false, items: [] };
      }
      listItems.items.push(trimmed.replace(/^[-*•]\s+/, ''));
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      if (!listItems || !listItems.ordered) {
        flushList();
        listItems = { ordered: true, items: [] };
      }
      listItems.items.push(trimmed.replace(/^\d+\.\s+/, ''));
      continue;
    }

    flushList();
    blocks.push(
      <p key={key++} className="my-2.5 leading-relaxed text-[#272E36] dark:text-[#D5DCE4]">
        {renderInline(trimmed)}
      </p>,
    );
  }

  flushList();
  flushQuote();

  const style = pulpitScale ? { fontSize: `${pulpitScale}px`, lineHeight: 1.65 } : undefined;

  return (
    <div className={className} style={style}>
      {blocks}
    </div>
  );
}
