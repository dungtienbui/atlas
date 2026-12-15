import { useQuery } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useNavigate } from '../../app/navigation'
import { AppLink } from '../../app/AppLink'
import { placePath } from '../../app/publicLinks'
import { adminApi, fieldErrors, type AdminPlace, type PlaceInput } from '../../lib/adminApi'
import { adminPaths } from './adminRoutes'
import { slugify } from './cms'
import { useAllMedia, useCategories, useRegions } from './lookups'
import { MediaSelect } from './MediaSelect'
import { BUTTON, formatDateTime } from './styles'
import { ErrorBanner, Field, INPUT, PageTitle, StatusBadge } from './ui'
import { useAdminMutation } from './useContentActions'

const PLACE_FIELDS = ['region_id', 'cover_media_id', 'name', 'slug', 'short_description', 'address', 'latitude', 'longitude', 'category_ids']

/** Place form: create, edit, publish/unpublish and delete (Work Item 00006). */
export function PlaceEditor({ id }: { id: number | null }) {
  const place = useQuery({
    queryKey: ['admin', 'places', 'one', id],
    queryFn: ({ signal }) => adminApi.getPlace(id!, signal),
    enabled: id !== null,
  })

  if (id !== null && place.isPending) return <p className="text-sm text-slate-600">Đang tải…</p>
  // Only when nothing was loaded: a failed background refetch must not discard unsaved edits.
  if (id !== null && !place.data) return <ErrorBanner error={place.error} />

  return <PlaceForm key={place.data?.data.id ?? 'new'} place={place.data?.data ?? null} />
}

interface FormState {
  region_id: string
  cover_media_id: number | null
  name: string
  slug: string
  short_description: string
  address: string
  latitude: string
  longitude: string
  category_ids: number[]
}

function toState(place: AdminPlace | null): FormState {
  return {
    region_id: place ? String(place.region_id) : '',
    cover_media_id: place?.cover_media_id ?? null,
    name: place?.name ?? '',
    slug: place?.slug ?? '',
    short_description: place?.short_description ?? '',
    address: place?.address ?? '',
    latitude: place ? String(place.latitude) : '',
    longitude: place ? String(place.longitude) : '',
    category_ids: place?.category_ids ?? [],
  }
}

function toInput(state: FormState): PlaceInput {
  return {
    region_id: Number(state.region_id),
    cover_media_id: state.cover_media_id,
    name: state.name.trim(),
    slug: state.slug.trim(),
    short_description: state.short_description.trim(),
    address: state.address.trim() || null,
    latitude: Number(state.latitude),
    longitude: Number(state.longitude),
    category_ids: state.category_ids,
  }
}

function PlaceForm({ place }: { place: AdminPlace | null }) {
  const navigate = useNavigate()
  const [state, setState] = useState(() => toState(place))
  const [slugTouched, setSlugTouched] = useState(place !== null)
  const regions = useRegions()
  const categories = useCategories()
  const media = useAllMedia()

  const save = useAdminMutation(
    (input: PlaceInput) => (place ? adminApi.updatePlace(place.id, input) : adminApi.createPlace(input)),
    (result) => {
      if (!place) navigate(adminPaths.place(result.data.id))
    },
  )
  const publish = useAdminMutation(() => (place!.status === 'published' ? adminApi.unpublishPlace(place!.id) : adminApi.publishPlace(place!.id)))
  const remove = useAdminMutation(
    () => adminApi.deletePlace(place!.id),
    () => navigate(adminPaths.places()),
    ['admin', 'places', 'one', place?.id],
  )

  const errors = { ...fieldErrors(save.error), ...fieldErrors(publish.error) }
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setState((s) => ({ ...s, [key]: value }))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    save.mutate(toInput(state))
  }

  const placeCategories = categories.data?.data.filter((c) => c.applies_to !== 'article') ?? []

  return (
    <>
      <PageTitle
        actions={
          place && (
            <>
              {place.status === 'published' && (
                <a href={placePath(place.slug)} target="_blank" rel="noreferrer" className={BUTTON.secondary}>
                  Xem công khai
                </a>
              )}
              <AppLink href={adminPaths.articles(place.id)} className={BUTTON.secondary}>
                Bài viết của địa điểm
              </AppLink>
            </>
          )
        }
      >
        {place ? place.name : 'Thêm địa điểm'}
      </PageTitle>
      {place && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-white p-3 text-sm">
          <StatusBadge status={place.status} />
          <span className="text-slate-600">Xuất bản lần đầu: {formatDateTime(place.published_at)}</span>
          <span className="text-slate-600">Cập nhật: {formatDateTime(place.updated_at)}</span>
          <div className="ml-auto flex gap-2">
            <button type="button" className={BUTTON.primary} disabled={publish.isPending} onClick={() => publish.mutate(undefined)}>
              {place.status === 'published' ? 'Gỡ xuất bản' : 'Xuất bản'}
            </button>
            <button
              type="button"
              className={BUTTON.danger}
              disabled={remove.isPending}
              onClick={() => {
                if (window.confirm(`Xóa địa điểm "${place.name}"? Chỉ xóa được khi không còn bài viết.`)) remove.mutate(undefined)
              }}
            >
              Xóa
            </button>
          </div>
        </div>
      )}
      <ErrorBanner error={publish.error ?? remove.error} shownFields={PLACE_FIELDS} />

      <form onSubmit={submit} className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4 md:grid-cols-2">
        <Field label="Tên" htmlFor="place-name" errors={errors.name}>
          <input
            id="place-name"
            required
            maxLength={255}
            className={INPUT}
            value={state.name}
            onChange={(e) => {
              set('name', e.target.value)
              if (!slugTouched) set('slug', slugify(e.target.value))
            }}
          />
        </Field>
        <Field label="Slug" htmlFor="place-slug" errors={errors.slug} hint="Chữ thường không dấu, nối bằng gạch ngang. Tránh đổi sau khi xuất bản.">
          <input
            id="place-slug"
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            className={`${INPUT} font-mono`}
            value={state.slug}
            onChange={(e) => (setSlugTouched(true), set('slug', e.target.value))}
          />
        </Field>
        <Field label="Khu vực" htmlFor="place-region" errors={errors.region_id}>
          <select id="place-region" required className={INPUT} value={state.region_id} onChange={(e) => set('region_id', e.target.value)}>
            <option value="">— Chọn khu vực —</option>
            {regions.data?.data.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.level})
              </option>
            ))}
          </select>
        </Field>
        <Field label="Địa chỉ" htmlFor="place-address" errors={errors.address}>
          <input id="place-address" maxLength={255} className={INPUT} value={state.address} onChange={(e) => set('address', e.target.value)} />
        </Field>
        <div className="md:col-span-2">
          <Field label="Mô tả ngắn" htmlFor="place-short" errors={errors.short_description} hint={`${state.short_description.length}/255 ký tự`}>
            <textarea
              id="place-short"
              required
              maxLength={255}
              rows={2}
              className={INPUT}
              value={state.short_description}
              onChange={(e) => set('short_description', e.target.value)}
            />
          </Field>
        </div>
        <Field label="Vĩ độ (latitude)" htmlFor="place-lat" errors={errors.latitude}>
          <input id="place-lat" required type="number" step="any" min={-90} max={90} className={INPUT} value={state.latitude} onChange={(e) => set('latitude', e.target.value)} />
        </Field>
        <Field label="Kinh độ (longitude)" htmlFor="place-lng" errors={errors.longitude}>
          <input id="place-lng" required type="number" step="any" min={-180} max={180} className={INPUT} value={state.longitude} onChange={(e) => set('longitude', e.target.value)} />
        </Field>
        <div className="md:col-span-2">
          <Field label="Ảnh bìa" htmlFor="place-cover" errors={errors.cover_media_id} hint="Ảnh dùng cho nội dung đã xuất bản phải có credit và license.">
            <MediaSelect id="place-cover" value={state.cover_media_id} media={media.data?.items ?? []} onChange={(v) => set('cover_media_id', v)} />
          </Field>
        </div>
        <fieldset className="md:col-span-2">
          <legend className="text-sm font-medium text-slate-800">Danh mục</legend>
          <div className="mt-1 flex flex-wrap gap-3">
            {placeCategories.map((c) => (
              <label key={c.id} className="flex items-center gap-1.5 text-sm">
                <input
                  type="checkbox"
                  checked={state.category_ids.includes(c.id)}
                  onChange={(e) =>
                    set('category_ids', e.target.checked ? [...state.category_ids, c.id] : state.category_ids.filter((x) => x !== c.id))
                  }
                />
                {c.name}
              </label>
            ))}
          </div>
          {errors.category_ids?.map((m) => <p key={m} className="text-xs text-red-700">{m}</p>)}
        </fieldset>
        <div className="flex flex-col gap-2 md:col-span-2">
          <ErrorBanner error={save.error} shownFields={PLACE_FIELDS} />
          {save.isSuccess && place && <p className="text-sm text-emerald-800">Đã lưu.</p>}
          <div>
            <button type="submit" className={BUTTON.primary} disabled={save.isPending}>
              {save.isPending ? 'Đang lưu…' : place ? 'Lưu thay đổi' : 'Tạo bản nháp'}
            </button>
          </div>
        </div>
      </form>
    </>
  )
}
