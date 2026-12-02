/**
 * Lenient JSON reader for community level files.
 *
 * Community editors (Timesair Disorderly Flow, Gardendless, hand-edited files)
 * frequently ship JSON with `#`/`//` comments, trailing commas and stray
 * whitespace.  `JSON.parse` rejects all of that, so imports would fail on files
 * the game itself accepts.  This module strips those constructs while keeping
 * string contents untouched.
 */

type State = 'normal' | 'string' | 'escape';

/** Remove `#`/`//` line comments and trailing commas outside of strings. */
export function stripJsonNoise(text: string): string {
  const out: string[] = [];
  let state: State = 'normal';
  let pendingComma = -1; // index in `out` of a comma that might be trailing

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (state === 'string') {
      out.push(ch);
      if (ch === '\\') state = 'escape';
      else if (ch === '"') state = 'normal';
      continue;
    }
    if (state === 'escape') {
      out.push(ch);
      state = 'string';
      continue;
    }

    // Normal state -------------------------------------------------------
    if (ch === '"') {
      state = 'string';
      pendingComma = -1;
      out.push(ch);
      continue;
    }

    if (ch === '#') {
      // `#` comments run to the end of the line (Timesair style).
      while (i < text.length && text[i] !== '\n') i += 1;
      out.push('\n');
      continue;
    }

    if (ch === '/' && text[i + 1] === '/') {
      while (i < text.length && text[i] !== '\n') i += 1;
      out.push('\n');
      continue;
    }

    if (ch === '/' && text[i + 1] === '*') {
      i += 2;
      while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) i += 1;
      i += 1;
      out.push(' ');
      continue;
    }

    if (ch === ',') {
      pendingComma = out.length;
      out.push(ch);
      continue;
    }

    if (ch === '}' || ch === ']') {
      if (pendingComma >= 0) {
        out[pendingComma] = ' ';
        pendingComma = -1;
      }
      out.push(ch);
      continue;
    }

    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      out.push(ch);
      continue;
    }

    pendingComma = -1;
    out.push(ch);
  }

  return out.join('');
}

/** Parse community JSON; throws the original parse error when unrecoverable. */
export function parseJsonLoose(text: string): unknown {
  let cleaned = stripJsonNoise(text.replace(/^\uFEFF/, ''));
  // Hand-edited files often leave an empty value behind (`"Number":  ,`).
  cleaned = cleaned.replace(/:(\s*)([,}\]])/g, ': null$1$2');
  // Common typos inside object literals.
  cleaned = cleaned.replace(/\b(ture|Ture|TURE)\b/g, 'true').replace(/\b(flase|fasle|Fasle)\b/g, 'false');
  try {
    return JSON.parse(cleaned);
  } catch (first) {
    // Last resort: quote bare keys such as `{ Name: "x" }`.
    const quoted = cleaned.replace(/([{,]\s*)([A-Za-z_][A-Za-z0-9_]*)\s*:/g, '$1"$2":');
    try {
      return JSON.parse(quoted);
    } catch {
      throw first;
    }
  }
}
