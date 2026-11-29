import { describe, expect, it } from 'vitest'
import { parseNoteText } from '@/features/notes/note-text'

describe('parseNoteText', () => {
  it('keeps plain text as one part', () => {
    expect(parseNoteText('Hort fragen')).toEqual([{ type: 'text', text: 'Hort fragen' }])
  })

  it('turns Markdown links into links', () => {
    expect(parseNoteText('Siehe [Anmeldung](https://example.org/a?b=1) bis März')).toEqual([
      { type: 'text', text: 'Siehe ' },
      { type: 'link', text: 'Anmeldung', href: 'https://example.org/a?b=1' },
      { type: 'text', text: ' bis März' },
    ])
  })

  it('links bare URLs without trailing punctuation', () => {
    expect(parseNoteText('Infos: https://example.org/ferien.')).toEqual([
      { type: 'text', text: 'Infos: ' },
      { type: 'link', text: 'https://example.org/ferien', href: 'https://example.org/ferien' },
      { type: 'text', text: '.' },
    ])
  })

  it('links addresses that start with www.', () => {
    expect(parseNoteText('Hort: www.example.org/hort, bitte')).toEqual([
      { type: 'text', text: 'Hort: ' },
      { type: 'link', text: 'www.example.org/hort', href: 'https://www.example.org/hort' },
      { type: 'text', text: ', bitte' },
    ])
  })

  it('never links other schemes', () => {
    expect(parseNoteText('[x](javascript:alert(1))')).toEqual([
      { type: 'text', text: '[x](javascript:alert(1))' },
    ])
  })
})
