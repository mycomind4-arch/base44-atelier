import type { ReactNode } from 'react'

/**
 * Renders the lightweight description format the seller editor produces:
 * blank-line separated paragraphs, and lines starting with "- " as bullets.
 */
export function RichText({ text, className }: { text: string; className?: string }) {
  const blocks: ReactNode[] = []
  let bullets: string[] = []

  const flush = (key: string) => {
    if (!bullets.length) return
    blocks.push(
      <ul key={`ul-${key}`}>
        {bullets.map((item, index) => <li key={index}>{item}</li>)}
      </ul>,
    )
    bullets = []
  }

  text.split('\n').forEach((raw, index) => {
    const line = raw.trim()
    if (line.startsWith('- ')) {
      bullets.push(line.slice(2))
      return
    }
    flush(String(index))
    if (line) blocks.push(<p key={`p-${index}`}>{line}</p>)
  })
  flush('end')

  return <div className={`prose-atelier ${className ?? ''}`}>{blocks}</div>
}
