/**
 * Deterministic YAML 1.2 Frontmatter & Structural XML Parsers
 *
 * Dependency justification (`yaml` npm package):
 * Hand-rolled line-splitting YAML parsers fail on YAML 1.2 comments (`#`), multiline flow
 * sequences (`[\n  Read,\n  Grep\n]`), block chomping indicators (`|-`, `>-`), document end
 * markers (`...`), and duplicate key overrides (`tools: [Read]` followed by `tools: [Bash]`).
 * We use the zero-dependency ISC-licensed `yaml` package with `{ uniqueKeys: true }` to enforce
 * spec-compliant YAML 1.2 parsing and reject duplicate-key shadowing attacks.
 */
import YAML from 'yaml';

export function parseYamlFrontmatter(rawText) {
  if (typeof rawText !== 'string') {
    return { ok: false, data: {}, body: '', error: 'Input is not a string' };
  }

  // Strip UTF-8 BOM and leading blank lines before frontmatter delimiter
  const cleaned = rawText.replace(/^\uFEFF/, '');
  const lines = cleaned.split(/\r?\n/);

  let startIdx = 0;
  while (startIdx < lines.length && lines[startIdx].trim() === '') {
    startIdx++;
  }

  if (lines[startIdx]?.trim() !== '---') {
    return { ok: false, data: {}, body: cleaned.trim(), error: 'Missing opening --- frontmatter delimiter' };
  }

  let endIdx = -1;
  for (let i = startIdx + 1; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (trimmed === '---' || trimmed === '...') {
      endIdx = i;
      break;
    }
  }
  if (endIdx === -1) {
    return { ok: false, data: {}, body: '', error: 'Missing closing --- or ... frontmatter delimiter' };
  }

  const fmText = lines.slice(startIdx + 1, endIdx).join('\n');
  const body = lines.slice(endIdx + 1).join('\n').trim();

  const doc = YAML.parseDocument(fmText, {
    uniqueKeys: true,
    strict: true,
  });

  if (doc.errors && doc.errors.length > 0) {
    return {
      ok: false,
      data: {},
      body: '',
      error: doc.errors.map((e) => e.message).join('; '),
    };
  }

  const parsed = doc.toJS();
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, data: {}, body: '', error: 'Frontmatter did not parse to a YAML mapping object' };
  }

  return { ok: true, data: parsed, body, error: null };
}

function stripQuotes(s) {
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  return s;
}

export function normalizeStringList(val) {
  if (Array.isArray(val)) {
    return val
      .map((v) => (typeof v === 'string' ? v.trim() : ''))
      .filter(Boolean);
  }
  if (typeof val === 'string' && val.trim()) {
    return val
      .split(',')
      .map((s) => stripQuotes(s.trim()))
      .filter(Boolean);
  }
  return [];
}

/**
 * Masks XML comments (`<!-- ... -->`) and CDATA sections (`<![CDATA[ ... ]]>`) with spaces
 * of identical length so character positions remain aligned while preventing tags inside
 * comments or CDATA from masquerading as structural XML elements.
 */
export function maskXmlCommentsAndCdata(xmlText) {
  if (typeof xmlText !== 'string') return '';
  return xmlText
    .replace(/<!--[\s\S]*?-->/g, (m) => ' '.repeat(m.length))
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, (m) => ' '.repeat(m.length));
}

/**
 * Finds the closing `>` of an XML opening tag starting at `openPos`, ignoring any `>`
 * characters inside single-quoted or double-quoted attribute values.
 */
function findOpenTagEnd(maskedText, openPos) {
  let inQuote = null;
  for (let i = openPos + 1; i < maskedText.length; i++) {
    const ch = maskedText[i];
    if (inQuote) {
      if (ch === inQuote) inQuote = null;
    } else if (ch === '"' || ch === "'") {
      inQuote = ch;
    } else if (ch === '>') {
      return i;
    } else if (ch === '<') {
      // Malformed unclosed opening tag before another `<`
      return -1;
    }
  }
  return -1;
}

/**
 * Parses an XML element by matching opening `<tag ...>` and closing `</tag>` pairs
 * case-insensitively after masking XML comments and CDATA blocks and respecting quoted attributes.
 */
export function extractXmlTag(xmlText, targetTagName) {
  if (typeof xmlText !== 'string') return null;
  const masked = maskXmlCommentsAndCdata(xmlText);
  const lowerXml = masked.toLowerCase();
  const lowerTag = targetTagName.toLowerCase();

  let searchStart = 0;
  while (searchStart < lowerXml.length) {
    const openPos = lowerXml.indexOf(`<${lowerTag}`, searchStart);
    if (openPos === -1) return null;

    const afterNameChar = lowerXml[openPos + 1 + lowerTag.length];
    if (
      afterNameChar !== '>' &&
      afterNameChar !== '/' &&
      afterNameChar !== ' ' &&
      afterNameChar !== '\t' &&
      afterNameChar !== '\r' &&
      afterNameChar !== '\n'
    ) {
      searchStart = openPos + 1;
      continue;
    }

    const openTagEnd = findOpenTagEnd(masked, openPos);
    if (openTagEnd === -1) return null;

    // Self-closing tag <tag/> has no closing tag or inner content.
    // Continue searching in case a decorative self-closing tag precedes a closed <tag>...</tag> element.
    if (masked[openTagEnd - 1] === '/') {
      const fallbackSelfClosing = {
        found: true,
        closed: false,
        openPos,
        openTagEnd,
        closeTagStart: openTagEnd,
        closePos: openTagEnd + 1,
        innerText: '',
      };
      const laterOpen = lowerXml.indexOf(`<${lowerTag}`, openTagEnd + 1);
      if (laterOpen === -1) {
        return fallbackSelfClosing;
      }
      searchStart = openTagEnd + 1;
      continue;
    }

    const closeRx = new RegExp(`</${lowerTag}\\s*>`, 'gi');
    // Track nesting depth in case same-named tag appears inside
    let depth = 1;
    let cursor = openTagEnd + 1;
    let matchedClosePos = -1;
    let matchedCloseEnd = -1;

    while (cursor < lowerXml.length) {
      const nextOpen = lowerXml.indexOf(`<${lowerTag}`, cursor);
      closeRx.lastIndex = cursor;
      const closeMatch = closeRx.exec(lowerXml);
      const nextClose = closeMatch ? closeMatch.index : -1;
      if (nextClose === -1) break;

      if (nextOpen !== -1 && nextOpen < nextClose) {
        const chAfter = lowerXml[nextOpen + 1 + lowerTag.length];
        if (chAfter === '>' || chAfter === ' ' || chAfter === '\t' || chAfter === '\r' || chAfter === '\n') {
          const nestedEnd = findOpenTagEnd(masked, nextOpen);
          if (nestedEnd !== -1 && masked[nestedEnd - 1] !== '/') {
            depth++;
          }
          cursor = nestedEnd !== -1 ? nestedEnd + 1 : nextOpen + 1;
          continue;
        }
      }

      depth--;
      if (depth === 0) {
        matchedClosePos = nextClose;
        matchedCloseEnd = closeMatch.index + closeMatch[0].length;
        break;
      }
      cursor = closeMatch.index + closeMatch[0].length;
    }

    if (matchedClosePos === -1) {
      return { found: true, closed: false, openPos, openTagEnd, closeTagStart: -1, closePos: -1, innerText: '' };
    }

    // Inner text comes from masked so comments/CDATA inside don't fake nested tags,
    // while preserving real text content
    const innerText = masked.slice(openTagEnd + 1, matchedClosePos).trim();
    return {
      found: true,
      closed: true,
      openPos,
      openTagEnd,
      closeTagStart: matchedClosePos,
      closePos: matchedCloseEnd,
      innerText,
    };
  }
  return null;
}

/**
 * Counts how many top-level/closed occurrences of `<targetTagName>...</targetTagName>` exist in `xmlText`.
 */
export function countXmlTagOccurrences(xmlText, targetTagName) {
  if (typeof xmlText !== 'string') return 0;
  const masked = maskXmlCommentsAndCdata(xmlText).toLowerCase();
  const lowerTag = targetTagName.toLowerCase();
  const rx = new RegExp(`</${lowerTag}\\s*>`, 'gi');
  const matches = masked.match(rx);
  return matches ? matches.length : 0;
}

/**
 * Checks that a list of extracted XML tag nodes are all closed and mutually non-overlapping
 * (no tag is nested inside another tag in the list).
 */
export function areDisjointXmlSiblings(nodes) {
  if (!Array.isArray(nodes) || nodes.some((n) => !n || !n.closed)) return false;
  const sorted = [...nodes].sort((a, b) => a.openPos - b.openPos);
  for (let i = 0; i < sorted.length - 1; i++) {
    if (sorted[i].closePos > sorted[i + 1].openPos) {
      return false;
    }
  }
  return true;
}
