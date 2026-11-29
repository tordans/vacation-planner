export type NoteTextPart =
  | { type: 'text'; text: string }
  | { type: 'link'; text: string; href: string }

/**
 * `[label](https://…)`, a bare `https://…` or a bare `www.…`; trailing punctuation stays outside
 * a bare link.
 */
const LINK_PATTERN =
  /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)|((?:https?:\/\/|www\.)[^\s<>]*[^\s<>.,;:!?)\]'"])/g

/**
 * Splits note text into plain text and links: addresses are linked automatically, Markdown links
 * keep their label. Nothing else of Markdown is understood, nothing is ever rendered as HTML, and
 * only http(s) and mailto links are allowed.
 */
export function parseNoteText(text: string): NoteTextPart[] {
  const parts: NoteTextPart[] = []
  let last = 0
  for (const match of text.matchAll(LINK_PATTERN)) {
    if (match.index > last) parts.push({ type: 'text', text: text.slice(last, match.index) })
    const [whole, label, labelledHref, bareHref] = match
    parts.push(
      label !== undefined && labelledHref !== undefined
        ? { type: 'link', text: label, href: labelledHref }
        : {
            type: 'link',
            text: bareHref!,
            href: bareHref!.startsWith('www.') ? `https://${bareHref}` : bareHref!,
          },
    )
    last = match.index + whole.length
  }
  if (last < text.length) parts.push({ type: 'text', text: text.slice(last) })
  return parts
}
