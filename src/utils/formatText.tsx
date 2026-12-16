import React, { useState } from 'react';

interface FormattedTextProps {
  text: string;
  accentColor: string;
  onOpenLink?: (url: string) => void;
  onClickTag?: (tag: string) => void;
}

const SpoilerSpan: React.FC<{ children: string }> = ({ children }) => {
  const [revealed, setRevealed] = useState(false);
  return (
    <span
      onClick={(e) => {
        e.stopPropagation();
        setRevealed((r) => !r);
      }}
      title="Tap to reveal spoiler"
      className={`cursor-pointer rounded px-1 transition-all ${
        revealed ? 'bg-white/10' : 'bg-slate-600/80 text-transparent blur-[3px] select-none'
      }`}
    >
      {children}
    </span>
  );
};

// Safe React-element tokenizer: supports **bold**, *italic*, __underline__, ~~strike~~, `code`, ||spoiler||, #hashtag, @mention, and https:// links
// Never uses dangerouslySetInnerHTML.
export const FormattedText: React.FC<FormattedTextProps> = ({
  text,
  accentColor,
  onOpenLink,
  onClickTag,
}) => {
  if (!text) return null;

  const lines = text.split('\n');
  const TOKEN_REGEX =
    /(\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|\|\|[^|]+\|\||`[^`]+`|\*[^*\n]+\*|https?:\/\/[^\s<>]+|#[a-zA-Z0-9_\u0600-\u06FF]+|@[a-zA-Z0-9_]+)/g;

  const renderLine = (line: string, lineIdx: number) => {
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    TOKEN_REGEX.lastIndex = 0;

    while ((match = TOKEN_REGEX.exec(line)) !== null) {
      if (match.index > lastIndex) {
        parts.push(line.slice(lastIndex, match.index));
      }
      const token = match[0];
      const key = `${lineIdx}-${match.index}`;

      if (token.startsWith('**') && token.endsWith('**')) {
        parts.push(
          <strong key={key} className="font-bold">
            {token.slice(2, -2)}
          </strong>
        );
      } else if (token.startsWith('__') && token.endsWith('__')) {
        parts.push(
          <span key={key} className="underline">
            {token.slice(2, -2)}
          </span>
        );
      } else if (token.startsWith('~~') && token.endsWith('~~')) {
        parts.push(
          <span key={key} className="line-through opacity-75">
            {token.slice(2, -2)}
          </span>
        );
      } else if (token.startsWith('||') && token.endsWith('||')) {
        parts.push(<SpoilerSpan key={key}>{token.slice(2, -2)}</SpoilerSpan>);
      } else if (token.startsWith('`') && token.endsWith('`')) {
        parts.push(
          <code
            key={key}
            className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-[12px] text-sky-300"
          >
            {token.slice(1, -1)}
          </code>
        );
      } else if (token.startsWith('*') && token.endsWith('*')) {
        parts.push(
          <em key={key} className="italic">
            {token.slice(1, -1)}
          </em>
        );
      } else if (token.startsWith('http://') || token.startsWith('https://')) {
        parts.push(
          <button
            key={key}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenLink?.(token);
            }}
            className="inline underline decoration-dotted underline-offset-2 cursor-pointer"
            style={{ color: accentColor }}
          >
            {token}
          </button>
        );
      } else if (token.startsWith('#') || token.startsWith('@')) {
        parts.push(
          <button
            key={key}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClickTag?.(token);
            }}
            className="inline font-medium hover:underline cursor-pointer"
            style={{ color: accentColor }}
          >
            {token}
          </button>
        );
      } else {
        parts.push(token);
      }

      lastIndex = match.index + token.length;
    }

    if (lastIndex < line.length) {
      parts.push(line.slice(lastIndex));
    }

    return parts;
  };

  return (
    <>
      {lines.map((line, i) => (
        <React.Fragment key={i}>
          {renderLine(line, i)}
          {i < lines.length - 1 && <br />}
        </React.Fragment>
      ))}
    </>
  );
};
