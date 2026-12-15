import type { AdminMedia } from '../../lib/adminApi'
import { mediaLabel } from './cms'
import { INPUT } from './ui'

/** Picks one image from the media library; shows a thumbnail of the selection. */
export function MediaSelect({
  id,
  value,
  media,
  onChange,
}: {
  id: string
  value: number | null
  media: AdminMedia[]
  onChange: (id: number | null) => void
}) {
  const selected = media.find((m) => m.id === value)
  return (
    <div className="flex items-start gap-3">
      <select
        id={id}
        className={INPUT}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
      >
        <option value="">— Không có —</option>
        {media.map((m) => (
          <option key={m.id} value={m.id}>
            {mediaLabel(m)}
          </option>
        ))}
      </select>
      {selected && <img src={selected.url} alt="" className="h-16 w-24 shrink-0 rounded object-cover" />}
    </div>
  )
}
