import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react'
import { cn } from '@/lib/cn'
import { ImageFrame } from '@/components/ui/primitives'
import { Modal } from '@/components/ui/overlays'

export function Gallery({ images, title }: { images: string[]; title: string }) {
  const [index, setIndex] = useState(0)
  const [lightbox, setLightbox] = useState(false)
  const list = images.length ? images : ['']

  useEffect(() => {
    setIndex(0)
  }, [title])

  const step = (delta: number) => setIndex((prev) => (prev + delta + list.length) % list.length)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (lightbox) return
      if (event.key === 'ArrowRight') step(1)
      if (event.key === 'ArrowLeft') step(-1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lightbox, list.length])

  return (
    <div>
      <div className="relative">
        <ImageFrame src={list[index]} alt={`${title} — image ${index + 1} of ${list.length}`} ratio="aspect-[4/5]" priority />
        <button
          type="button"
          onClick={() => setLightbox(true)}
          className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-sm bg-surface/90 px-2.5 py-1.5 text-caption text-ink shadow-card backdrop-blur transition-colors hover:bg-surface"
        >
          <Maximize2 size={13} /> Expand
        </button>
        {list.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous image"
              className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-pill bg-surface/85 text-ink shadow-card backdrop-blur transition-colors hover:bg-surface"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next image"
              className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-pill bg-surface/85 text-ink shadow-card backdrop-blur transition-colors hover:bg-surface"
            >
              <ChevronRight size={16} />
            </button>
          </>
        )}
      </div>

      {list.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto hide-scrollbar" role="tablist" aria-label="Product images">
          {list.slice(0, 6).map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Show image ${i + 1}`}
              onClick={() => setIndex(i)}
              className={cn(
                'w-16 shrink-0 overflow-hidden rounded-sm border transition-all',
                i === index ? 'border-accent opacity-100' : 'border-line opacity-70 hover:opacity-100',
              )}
            >
              <ImageFrame src={src} alt="" ratio="aspect-square" rounded="rounded-none" />
            </button>
          ))}
        </div>
      )}

      <Modal open={lightbox} onClose={() => setLightbox(false)} title={title} size="lg">
        <div className="relative">
          <ImageFrame src={list[index]} alt={`${title} — enlarged image ${index + 1}`} ratio="aspect-[4/5]" rounded="rounded-sm" />
          {list.length > 1 && (
            <div className="mt-4 flex items-center justify-center gap-4">
              <button type="button" onClick={() => step(-1)} aria-label="Previous image" className="rounded-sm border border-line p-2">
                <ChevronLeft size={16} />
              </button>
              <span className="text-caption text-muted">{index + 1} / {list.length}</span>
              <button type="button" onClick={() => step(1)} aria-label="Next image" className="rounded-sm border border-line p-2">
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}
