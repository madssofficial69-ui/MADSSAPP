import React from 'react';

interface MarkdownTextProps {
  text: string;
  className?: string;
}

/**
 * Renders safe, rich React JSX from markdown-like AI responses (headings,
 * bold, italic, inline code, fenced code blocks, bullet & numbered lists)
 * without ever using dangerouslySetInnerHTML.
 */
function renderInline(line: string, keyPrefix: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let i = 0;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      tokens.push(line.slice(lastIdx, match.index));
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push(
        <strong key={`${keyPrefix}_b_${i++}`} className="font-bold text-slate-900 dark:text-white">
          {raw.slice(2, -2)}
        </strong>
      );
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push(
        <code
          key={`${keyPrefix}_c_${i++}`}
          className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-indigo-700 dark:text-teal-300 font-mono text-[12px]"
        >
          {raw.slice(1, -1)}
        </code>
      );
    } else if (raw.startsWith('*') && raw.endsWith('*')) {
      tokens.push(
        <em key={`${keyPrefix}_i_${i++}`} className="italic">
          {raw.slice(1, -1)}
        </em>
      );
    }
    lastIdx = match.index + raw.length;
  }

  if (lastIdx < line.length) {
    tokens.push(line.slice(lastIdx));
  }
  return tokens;
}

export function MarkdownText({ text, className = '' }: MarkdownTextProps) {
  if (!text) return null;

  // Split out fenced code blocks first
  const segments = text.split(/(```[\s\S]*?```)/g);

  return (
    <div className={`space-y-2 break-words ${className}`}>
      {segments.map((segment, segIdx) => {
        if (segment.startsWith('```') && segment.endsWith('```')) {
          const inner = segment.slice(3, -3);
          const firstNewline = inner.indexOf('\n');
          const code = firstNewline !== -1 ? inner.slice(firstNewline + 1) : inner;
          return (
            <pre
              key={`code_${segIdx}`}
              className="rounded-xl bg-slate-900 text-slate-100 p-3 text-xs font-mono overflow-x-auto leading-relaxed"
            >
              <code>{code.trimEnd()}</code>
            </pre>
          );
        }

        const lines = segment.split('\n');
        const nodes: React.ReactNode[] = [];
        let listItems: { type: 'ul' | 'ol'; text: string }[] = [];

        const flushList = (keySuffix: string) => {
          if (listItems.length === 0) return;
          const kind = listItems[0].type;
          if (kind === 'ul') {
            nodes.push(
              <ul key={`ul_${segIdx}_${keySuffix}`} className="list-disc pl-5 space-y-1">
                {listItems.map((it, idx) => (
                  <li key={idx}>{renderInline(it.text, `ul_${segIdx}_${keySuffix}_${idx}`)}</li>
                ))}
              </ul>
            );
          } else {
            nodes.push(
              <ol key={`ol_${segIdx}_${keySuffix}`} className="list-decimal pl-5 space-y-1">
                {listItems.map((it, idx) => (
                  <li key={idx}>{renderInline(it.text, `ol_${segIdx}_${keySuffix}_${idx}`)}</li>
                ))}
              </ol>
            );
          }
          listItems = [];
        };

        lines.forEach((rawLine, lineIdx) => {
          const line = rawLine.trimEnd();
          const trimmed = line.trim();
          if (!trimmed) {
            flushList(String(lineIdx));
            return;
          }

          const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
          if (headingMatch) {
            flushList(String(lineIdx));
            nodes.push(
              <p
                key={`h_${segIdx}_${lineIdx}`}
                className="font-display font-bold text-slate-900 dark:text-white pt-1"
              >
                {renderInline(headingMatch[2], `h_${segIdx}_${lineIdx}`)}
              </p>
            );
            return;
          }

          const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
          if (bulletMatch) {
            if (listItems.length > 0 && listItems[0].type !== 'ul') flushList(`pre_${lineIdx}`);
            listItems.push({ type: 'ul', text: bulletMatch[1] });
            return;
          }

          const numMatch = trimmed.match(/^\d+[.)]\s+(.+)$/);
          if (numMatch) {
            if (listItems.length > 0 && listItems[0].type !== 'ol') flushList(`pre_${lineIdx}`);
            listItems.push({ type: 'ol', text: numMatch[1] });
            return;
          }

          flushList(String(lineIdx));
          nodes.push(
            <p key={`p_${segIdx}_${lineIdx}`}>{renderInline(line, `p_${segIdx}_${lineIdx}`)}</p>
          );
        });

        flushList('end');
        return <React.Fragment key={`seg_${segIdx}`}>{nodes}</React.Fragment>;
      })}
    </div>
  );
}
