import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useRef, useState, type FormEvent } from 'react'
import { adminApi, fieldErrors, type AdminMedia, type MediaMetadataInput } from '../../lib/adminApi'
import { BUTTON } from './styles'
import { ErrorBanner, Field, INPUT, PageTitle, Pager } from './ui'
import { useAdminMutation } from './useContentActions'

const MAX_BYTES = 5 * 1024 * 1024
const ACCEPT = 'image/jpeg,image/png,image/webp'

const LICENSE_HINT =
  'License chấp nhận: tự chụp, Public domain/CC0, CC BY, CC BY-SA; CC BY-NC tạm dùng. Không dùng CC BY-ND, ảnh báo, ảnh Google, ảnh không rõ nguồn.'

function formatSize(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`
}

/** Media library: upload (JPEG/PNG/WebP ≤ 5 MB), metadata, delete (blocked while in use). */
export function MediaPage() {
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<AdminMedia | null>(null)
  const params = { page, per_page: 24 }
  const media = useQuery({
    queryKey: ['admin', 'media', 'list', params],
    queryFn: ({ signal }) => adminApi.listMedia(params, signal),
    placeholderData: keepPreviousData,
  })
  const remove = useAdminMutation((id: number) => adminApi.deleteMedia(id))

  return (
    <>
      <PageTitle>Ảnh</PageTitle>
      <UploadForm />
      {editing && <MetadataForm key={editing.id} media={editing} onDone={() => setEditing(null)} />}
      <ErrorBanner error={media.error ?? remove.error} />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {media.data?.data.map((m) => {
          const licensed = m.credit?.trim() && m.license?.trim()
          return (
            <li key={m.id} className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-3 text-sm">
              <img src={m.url} alt={m.alt_text ?? ''} className="aspect-video w-full rounded object-cover" loading="lazy" />
              <p className="font-medium text-slate-900">
                #{m.id} · {m.original_name}
              </p>
              <p className="text-slate-600">
                {m.width}×{m.height} · {formatSize(m.size)}
              </p>
              <p className={licensed ? 'text-slate-700' : 'text-amber-800'}>
                {licensed ? `Ảnh: ${m.credit} · ${m.license}` : 'Thiếu credit hoặc license'}
              </p>
              <code className="text-xs text-slate-500">![{m.alt_text ?? 'mô tả'}](media:{m.id})</code>
              <div className="mt-auto flex gap-2">
                <button type="button" className={BUTTON.secondary} onClick={() => setEditing(m)}>
                  Sửa thông tin
                </button>
                <button
                  type="button"
                  className={BUTTON.danger}
                  disabled={remove.isPending}
                  onClick={() => {
                    if (window.confirm(`Xóa ảnh #${m.id}? Không xóa được khi còn được dùng.`)) remove.mutate(m.id)
                  }}
                >
                  Xóa
                </button>
              </div>
            </li>
          )
        })}
      </ul>
      {media.data?.data.length === 0 && <p className="text-sm text-slate-600">Chưa có ảnh nào.</p>}
      {media.data && <Pager page={page} lastPage={media.data.meta.last_page} onPage={setPage} />}
    </>
  )
}

const EMPTY_META: MediaMetadataInput = { alt_text: '', credit: '', license: '', source_url: '' }

function MetaFields({ prefix, state, set, errors }: {
  prefix: string
  state: MediaMetadataInput
  set: (patch: Partial<MediaMetadataInput>) => void
  errors: Record<string, string[]>
}) {
  return (
    <>
      <Field label="Mô tả ảnh (alt)" htmlFor={`${prefix}-alt`} errors={errors.alt_text}>
        <input id={`${prefix}-alt`} maxLength={255} className={INPUT} value={state.alt_text ?? ''} onChange={(e) => set({ alt_text: e.target.value })} />
      </Field>
      <Field label="Credit (tác giả)" htmlFor={`${prefix}-credit`} errors={errors.credit}>
        <input id={`${prefix}-credit`} maxLength={255} className={INPUT} value={state.credit ?? ''} onChange={(e) => set({ credit: e.target.value })} />
      </Field>
      <Field label="License" htmlFor={`${prefix}-license`} errors={errors.license} hint={LICENSE_HINT}>
        <input id={`${prefix}-license`} maxLength={255} placeholder="CC BY-SA 4.0" className={INPUT} value={state.license ?? ''} onChange={(e) => set({ license: e.target.value })} />
      </Field>
      <Field label="Link gốc" htmlFor={`${prefix}-source`} errors={errors.source_url}>
        <input id={`${prefix}-source`} type="url" maxLength={2048} className={INPUT} value={state.source_url ?? ''} onChange={(e) => set({ source_url: e.target.value })} />
      </Field>
    </>
  )
}

function nullable(state: MediaMetadataInput): MediaMetadataInput {
  return {
    alt_text: state.alt_text?.trim() || null,
    credit: state.credit?.trim() || null,
    license: state.license?.trim() || null,
    source_url: state.source_url?.trim() || null,
  }
}

function UploadForm() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [state, setState] = useState(EMPTY_META)
  const [localError, setLocalError] = useState<string | null>(null)
  const upload = useAdminMutation(
    (form: FormData) => adminApi.uploadMedia(form),
    () => {
      setFile(null)
      setState(EMPTY_META)
      if (fileRef.current) fileRef.current.value = ''
    },
  )
  const errors = fieldErrors(upload.error)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!file) return
    if (file.size > MAX_BYTES) {
      setLocalError('Ảnh vượt quá 5 MB.')
      return
    }
    setLocalError(null)
    const form = new FormData()
    form.append('file', file)
    for (const [key, value] of Object.entries(nullable(state))) {
      if (value) form.append(key, value)
    }
    upload.mutate(form)
  }

  return (
    <form onSubmit={submit} className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 md:grid-cols-2">
      <h2 className="text-lg font-semibold md:col-span-2">Tải ảnh lên</h2>
      <div className="md:col-span-2">
        <Field label="Tệp ảnh (JPEG, PNG, WebP, tối đa 5 MB)" htmlFor="upload-file" errors={localError ? [localError, ...(errors.file ?? [])] : errors.file}>
          <input
            ref={fileRef}
            id="upload-file"
            type="file"
            required
            accept={ACCEPT}
            className="text-sm"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </Field>
      </div>
      <MetaFields prefix="upload" state={state} set={(patch) => setState((s) => ({ ...s, ...patch }))} errors={errors} />
      <div className="flex flex-col gap-2 md:col-span-2">
        <ErrorBanner error={upload.error} shownFields={['file', 'alt_text', 'credit', 'license', 'source_url']} />
        {upload.isSuccess && <p className="text-sm text-emerald-800">Đã tải lên.</p>}
        <div>
          <button type="submit" className={BUTTON.primary} disabled={!file || upload.isPending}>
            {upload.isPending ? 'Đang tải…' : 'Tải lên'}
          </button>
        </div>
      </div>
    </form>
  )
}

function MetadataForm({ media, onDone }: { media: AdminMedia; onDone: () => void }) {
  const [state, setState] = useState<MediaMetadataInput>({
    alt_text: media.alt_text ?? '',
    credit: media.credit ?? '',
    license: media.license ?? '',
    source_url: media.source_url ?? '',
  })
  const save = useAdminMutation((input: MediaMetadataInput) => adminApi.updateMedia(media.id, input), onDone)
  const errors = fieldErrors(save.error)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        save.mutate(nullable(state))
      }}
      className="grid gap-3 rounded-lg border border-emerald-200 bg-white p-4 md:grid-cols-2"
    >
      <h2 className="text-lg font-semibold md:col-span-2">Sửa thông tin ảnh #{media.id}</h2>
      <MetaFields prefix="edit" state={state} set={(patch) => setState((s) => ({ ...s, ...patch }))} errors={errors} />
      <div className="flex flex-col gap-2 md:col-span-2">
        <ErrorBanner error={save.error} shownFields={['alt_text', 'credit', 'license', 'source_url']} />
        <div className="flex gap-2">
          <button type="submit" className={BUTTON.primary} disabled={save.isPending}>
            Lưu
          </button>
          <button type="button" className={BUTTON.secondary} onClick={onDone}>
            Hủy
          </button>
        </div>
      </div>
    </form>
  )
}
