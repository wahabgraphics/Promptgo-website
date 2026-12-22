import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy } from 'lucide-react';

/**
 * Small, safe Markdown renderer for blog posts.
 * Supports headings, paragraphs, bold/italic/inline code, links,
 * ordered/unordered lists, blockquotes, horizontal rules and fenced
 * code blocks with a copy button. Raw HTML in post content is rendered
 * as plain text (never injected), so admin-authored posts cannot inject
 * markup or scripts into the page.
 *
 * A line containing only [[adsterra]] is an ad placement marker inserted
 * from the blog editor. It renders whatever `renderAd` returns (a real
 * BlogAdSlot on the public article, a placeholder in admin preview), or
 * nothing when ads are disabled — the marker text itself is never shown
 * to readers. Markers inside fenced code blocks stay literal code.
 */

export const ADSTERRA_MARKER = '[[adsterra]]';

export const countAdMarkers = (content: string): number =>
  (content.match(/\[\[adsterra\]\]/g) || []).length;

const renderInline = (rawText: string, keyPrefix: string): React.ReactNode[] => {
  const text = rawText.split(ADSTERRA_MARKER).join('');
  const pattern = /(!\[[^\]]*\]\([^)\s]+\)|\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`\n]+`|\[[^\]]+\]\([^)\s]+\))/g;
  const parts = text.split(pattern).filter((p) => p !== '');
  return parts.map((part, i) => {
    const key = `${keyPrefix}-${i}`;
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={key} className="font-bold">
          {renderInline(part.slice(2, -2), key)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={key}>{renderInline(part.slice(1, -1), key)}</em>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={key}
          className="px-1.5 py-0.5 rounded-md bg-zinc-200/70 dark:bg-white/10 font-mono text-[0.85em]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    const imageMatch = part.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (imageMatch) {
      const [, alt, src] = imageMatch;
      if (/^https?:\/\//i.test(src) || src.startsWith('/')) {
        return (
          <img
            key={key}
            src={src}
            alt={alt}
            loading="lazy"
            className="my-4 w-full rounded-2xl border border-zinc-200 dark:border-white/10 object-cover"
          />
        );
      }
      return <React.Fragment key={key}>{alt}</React.Fragment>;
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      if (href.startsWith('/')) {
        return (
          <Link key={key} to={href} className="text-[#2563eb] font-semibold hover:underline">
            {label}
          </Link>
        );
      }
      if (/^https?:\/\//i.test(href)) {
        return (
          <a
            key={key}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#2563eb] font-semibold hover:underline"
          >
            {label}
          </a>
        );
      }
      return <React.Fragment key={key}>{label}</React.Fragment>;
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
};

const CodeBlock: React.FC<{ code: string }> = ({ code }) => {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable (permissions); leave the text selectable.
    }
  };
  return (
    <div className="relative my-5 rounded-2xl bg-zinc-950 border border-zinc-800 overflow-hidden">
      <button
        type="button"
        onClick={handleCopy}
        className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold transition cursor-pointer"
        aria-label="Copy prompt"
      >
        {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
        {copied ? 'Copied' : 'Copy'}
      </button>
      <pre className="p-5 pr-24 overflow-x-auto text-[13px] leading-relaxed text-zinc-100 font-mono whitespace-pre-wrap break-words">
        {code}
      </pre>
    </div>
  );
};

interface MarkdownContentProps {
  content: string;
  isDark?: boolean;
  /** Called once per [[adsterra]] marker line; return null/undefined to hide. */
  renderAd?: () => React.ReactNode;
  /** When true and content has no marker, render one ad after the content. */
  appendAdIfNoMarker?: boolean;
}

export const MarkdownContent: React.FC<MarkdownContentProps> = ({
  content,
  isDark,
  renderAd,
  appendAdIfNoMarker
}) => {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  const textColor = isDark ? 'text-zinc-300' : 'text-zinc-700';
  const headingColor = isDark ? 'text-white' : 'text-zinc-900';

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    const key = `b-${blockKey++}`;

    if (trimmed === '') {
      i++;
      continue;
    }

    // Adsterra placement marker (own line only)
    if (trimmed === ADSTERRA_MARKER) {
      const adNode = renderAd ? renderAd() : null;
      if (adNode) blocks.push(<React.Fragment key={key}>{adNode}</React.Fragment>);
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // closing fence
      blocks.push(<CodeBlock key={key} code={codeLines.join('\n')} />);
      continue;
    }

    // Headings
    const heading = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const text = heading[2];
      const className =
        level === 1
          ? `text-3xl font-black tracking-tight mt-10 mb-4 ${headingColor}`
          : level === 2
            ? `text-2xl font-extrabold tracking-tight mt-10 mb-3 ${headingColor}`
            : level === 3
              ? `text-lg font-bold mt-8 mb-2 ${headingColor}`
              : `text-base font-bold mt-6 mb-2 ${headingColor}`;
      const Tag = (`h${Math.min(level + 1, 4)}`) as 'h2' | 'h3' | 'h4';
      blocks.push(
        <Tag key={key} className={className}>
          {renderInline(text, key)}
        </Tag>
      );
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(<hr key={key} className={`my-8 ${isDark ? 'border-white/10' : 'border-zinc-200'}`} />);
      i++;
      continue;
    }

    // Table: header row, |---|---| separator, then body rows
    if (
      trimmed.startsWith('|') &&
      i + 1 < lines.length &&
      /^\|?[\s:|-]+\|?$/.test(lines[i + 1].trim()) &&
      lines[i + 1].includes('-')
    ) {
      const parseRow = (row: string): string[] =>
        row.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const header = parseRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseRow(lines[i]));
        i++;
      }
      blocks.push(
        <div key={key} className="my-5 overflow-x-auto rounded-2xl border border-zinc-200 dark:border-white/10">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className={isDark ? 'bg-white/5' : 'bg-zinc-50'}>
                {header.map((cell, idx) => (
                  <th key={idx} className={`px-4 py-3 font-bold ${headingColor}`}>
                    {renderInline(cell, `${key}-h-${idx}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className={`border-t ${isDark ? 'border-white/10' : 'border-zinc-100'}`}>
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className={`px-4 py-3 ${textColor}`}>
                      {renderInline(cell, `${key}-${rIdx}-${cIdx}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push(
        <blockquote
          key={key}
          className={`my-5 pl-4 border-l-4 border-[#2563eb] italic ${textColor}`}
        >
          {renderInline(quoteLines.join(' '), key)}
        </blockquote>
      );
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={key} className={`my-4 space-y-2 list-disc pl-6 ${textColor} leading-relaxed`}>
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, `${key}-${idx}`)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ''));
        i++;
      }
      blocks.push(
        <ol key={key} className={`my-4 space-y-2 list-decimal pl-6 ${textColor} leading-relaxed`}>
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, `${key}-${idx}`)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (gather until blank line or block start)
    const paraLines: string[] = [trimmed];
    i++;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (
        next === '' ||
        next.startsWith('```') ||
        /^#{1,4}\s+/.test(next) ||
        /^[-*]\s+/.test(next) ||
        /^\d+[.)]\s+/.test(next) ||
        next.startsWith('|') ||
        next === ADSTERRA_MARKER ||
        next.startsWith('> ')
      ) {
        break;
      }
      paraLines.push(next);
      i++;
    }
    blocks.push(
      <p key={key} className={`my-4 leading-relaxed ${textColor}`}>
        {renderInline(paraLines.join(' '), key)}
      </p>
    );
  }

  if (appendAdIfNoMarker && renderAd && countAdMarkers(content) === 0) {
    const adNode = renderAd();
    if (adNode) blocks.push(<React.Fragment key="ad-end">{adNode}</React.Fragment>);
  }

  return <div className="text-[15px] sm:text-base">{blocks}</div>;
};
