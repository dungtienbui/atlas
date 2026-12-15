import { useState } from 'react'
import type { ApiImage } from '../../lib/api'

/** "Ảnh: {credit} · {license}" (Content Model Spec 1.0, D3). */
function creditLine(image: ApiImage): string {
  return `Ảnh: ${image.credit} · ${image.license}`
}

interface CreditedImageProps {
  image: ApiImage
  caption?: string | null
  /** Classes of the image box, such as its aspect ratio. */
  imageClassName?: string
  loading?: 'lazy' | 'eager'
}

/**
 * Image with its caption and credit line. A broken image becomes a
 * placeholder and keeps the caption (UI Specification 1.0, §5).
 */
export function CreditedImage({ image, caption, imageClassName = '', loading = 'lazy' }: CreditedImageProps) {
  const [failed, setFailed] = useState(false)
  const credit = creditLine(image)

  return (
    <figure className="m-0 flex flex-col gap-1.5">
      {failed ? (
        <div
          role="img"
          aria-label={image.alt_text ?? caption ?? 'Ảnh không tải được'}
          className={`w-full rounded-xl bg-slate-200 ${imageClassName || 'aspect-video'}`}
        />
      ) : (
        <img
          src={image.url}
          alt={image.alt_text ?? ''}
          width={image.width ?? undefined}
          height={image.height ?? undefined}
          loading={loading}
          onError={() => setFailed(true)}
          className={`h-auto w-full rounded-xl bg-slate-200 object-cover ${imageClassName}`}
        />
      )}
      <figcaption className="text-xs text-slate-600">
        {caption && <span className="block text-sm text-slate-700">{caption}</span>}
        {image.source_url ? (
          <a
            href={image.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
          >
            {credit}
          </a>
        ) : (
          credit
        )}
      </figcaption>
    </figure>
  )
}
