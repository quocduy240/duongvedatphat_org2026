import { Fragment, type ReactNode } from 'react';
import { stripVideoTimelineBlock } from '../domain/videoChapters';
import { LotusMark } from './BuddhistMotifs';

interface EditorialMarkdownProps {
  markdown: string;
  dropCap?: boolean;
  className?: string;
}

/**
 * Safely renders inline **bold**, *italic*, and [label](https://...) using
 * pure React nodes — zero dangerouslySetInnerHTML.
 */
export function renderEditorialInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*\n]+\*|\[[^\]]+\]\(https:\/\/[^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={`b-${match.index}`} className="font-semibold text-[#2A1E17]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={`i-${match.index}`} className="italic text-[#4A1715]">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\((https:\/\/[^)]+)\)$/.exec(token);
      if (linkMatch) {
        nodes.push(
          <a
            key={`a-${match.index}`}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#6E2220] underline underline-offset-4 decoration-[#C9963B] hover:text-[#965310] transition-colors font-medium"
          >
            {linkMatch[1]}
          </a>
        );
      }
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

export function EditorialMarkdown({
  markdown,
  dropCap = false,
  className = '',
}: EditorialMarkdownProps) {
  const rawBlocks = stripVideoTimelineBlock(markdown)
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  let renderedFirstParagraph = false;

  return (
    <div className={`space-y-5 text-base leading-[1.82] text-[#3F2F26] max-w-[65ch] ${className}`}>
      {rawBlocks.map((block, idx) => {
        // Section heading: ### ...
        if (block.startsWith('### ')) {
          const headingText = block.replace(/^###\s+/, '').trim();
          return (
            <h3
              key={`h-${idx}`}
              className="pt-3 font-serif text-xl sm:text-2xl font-semibold text-[#2A1E17] leading-snug"
            >
              {renderEditorialInline(headingText)}
            </h3>
          );
        }

        // Pull quote: > ... (Museum Editorial: subtle top & bottom hairline rules, NO thick left accent bar)
        if (block.startsWith('> ')) {
          const quoteText = block
            .split('\n')
            .map((line) => line.replace(/^>\s?/, '').trim())
            .join(' ');
          return (
            <blockquote
              key={`q-${idx}`}
              className="my-7 py-5 px-2 sm:px-4 border-t border-b border-[#E4D9C8] text-center"
            >
              <LotusMark className="w-5 h-5 text-[#B86B1A] mx-auto mb-2.5 opacity-80" />
              <p className="font-serif italic text-lg sm:text-xl leading-relaxed text-[#4A1715]">
                {renderEditorialInline(quoteText)}
              </p>
            </blockquote>
          );
        }

        // Unordered list: lines starting with "- "
        const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
        if (lines.length > 0 && lines.every((l) => l.startsWith('- '))) {
          return (
            <ul key={`ul-${idx}`} className="space-y-3 pl-1">
              {lines.map((line, liIdx) => (
                <li key={`li-${idx}-${liIdx}`} className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-[0.65rem] w-1.5 h-1.5 rounded-full bg-[#B86B1A] shrink-0"
                  />
                  <span>{renderEditorialInline(line.slice(2).trim())}</span>
                </li>
              ))}
            </ul>
          );
        }

        // Standard paragraph (with optional editorial drop cap on the opening paragraph)
        const applyDropCap = dropCap && !renderedFirstParagraph && !block.startsWith('**');
        if (!renderedFirstParagraph) {
          renderedFirstParagraph = true;
        }

        return (
          <Fragment key={`p-${idx}`}>
            <p
              className={
                applyDropCap
                  ? 'first-letter:font-serif first-letter:text-[3.25rem] first-letter:font-semibold first-letter:text-[#6E2220] first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:leading-[0.82]'
                  : ''
              }
            >
              {renderEditorialInline(block.replace(/\n/g, ' '))}
            </p>
          </Fragment>
        );
      })}
    </div>
  );
}
