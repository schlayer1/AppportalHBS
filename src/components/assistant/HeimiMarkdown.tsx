import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface HeimiMarkdownProps {
  text: string;
}

function renderInline(text: string): React.ReactNode[] {
  // Split by inline code, bold, and italic tokens while keeping plain text safe (no dangerouslySetInnerHTML)
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded-md bg-hbs-blue-light/80 text-hbs-blue-dark font-mono text-[11.5px] font-semibold"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong key={idx} className="font-bold text-hbs-slate-dark">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length >= 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const CodeBlock: React.FC<{ code: string; lang?: string }> = ({ code, lang }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="my-2 rounded-xl overflow-hidden border border-slate-200/90 bg-slate-900 text-slate-100 shadow-xs">
      <div className="flex items-center justify-between px-3 py-1.5 bg-slate-800/90 border-b border-slate-700/80 text-[11px] text-slate-300">
        <span className="font-mono uppercase tracking-wider text-[10px]">
          {lang || 'Prompt / Text'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-700/80 hover:bg-slate-600 text-white transition-colors"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? 'Kopiert' : 'Kopieren'}</span>
        </button>
      </div>
      <pre className="p-3 text-xs font-mono leading-relaxed whitespace-pre-wrap break-words overflow-x-auto">
        {code}
      </pre>
    </div>
  );
};

export const HeimiMarkdown: React.FC<HeimiMarkdownProps> = ({ text }) => {
  // Split fenced code blocks first
  const segments = text.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2 text-[13.5px] leading-relaxed text-hbs-slate-dark break-words">
      {segments.map((segment, segIdx) => {
        if (segment.startsWith('```') && segment.endsWith('```')) {
          const inner = segment.slice(3, -3);
          const firstNewline = inner.indexOf('\n');
          const lang = firstNewline !== -1 ? inner.slice(0, firstNewline).trim() : '';
          const code = firstNewline !== -1 ? inner.slice(firstNewline + 1).trim() : inner.trim();
          return <CodeBlock key={`code-${segIdx}`} code={code} lang={lang} />;
        }

        const blocks = segment.split(/\n{2,}/).filter((b) => b.trim().length > 0);
        return blocks.map((block, blockIdx) => {
          const lines = block
            .split('\n')
            .map((l) => l.trimEnd())
            .filter((l) => l.trim().length > 0);

          if (lines.length === 0) return null;

          // Bullet list
          const isUnordered = lines.every((l) => /^\s*[-*•]\s+/.test(l));
          if (isUnordered) {
            return (
              <ul key={`ul-${segIdx}-${blockIdx}`} className="space-y-1 pl-4 list-disc marker:text-hbs-blue">
                {lines.map((line, li) => (
                  <li key={li}>{renderInline(line.replace(/^\s*[-*•]\s+/, ''))}</li>
                ))}
              </ul>
            );
          }

          // Ordered list
          const isOrdered = lines.every((l) => /^\s*\d+[.)]\s+/.test(l));
          if (isOrdered) {
            return (
              <ol key={`ol-${segIdx}-${blockIdx}`} className="space-y-1 pl-4 list-decimal marker:text-hbs-blue marker:font-bold">
                {lines.map((line, li) => (
                  <li key={li}>{renderInline(line.replace(/^\s*\d+[.)]\s+/, ''))}</li>
                ))}
              </ol>
            );
          }

          // Heading line(s)
          if (lines.length === 1 && /^#{1,3}\s+/.test(lines[0])) {
            return (
              <h4 key={`h-${segIdx}-${blockIdx}`} className="font-extrabold text-sm text-hbs-blue-dark pt-1">
                {renderInline(lines[0].replace(/^#{1,3}\s+/, ''))}
              </h4>
            );
          }

          return (
            <p key={`p-${segIdx}-${blockIdx}`} className="whitespace-pre-line">
              {lines.map((line, li) => (
                <React.Fragment key={li}>
                  {li > 0 && <br />}
                  {renderInline(line)}
                </React.Fragment>
              ))}
            </p>
          );
        });
      })}
    </div>
  );
};
