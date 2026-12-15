import { useMemo, type ReactNode } from 'react'
import Markdown, { defaultUrlTransform, type Components } from 'react-markdown'
import type { ArticleMedia, Source } from '../../lib/api'
import { citationNumber, linkCitations, mediaId } from './citations'
import { CreditedImage } from './CreditedImage'

interface ArticleMarkdownProps {
  content: string
  sources: Source[]
  media: ArticleMedia[]
}

/** Keeps `media:{id}` image references for the `img` renderer; other URLs get the default safe filter. */
function urlTransform(url: string): string {
  return mediaId(url) !== null ? url : defaultUrlTransform(url)
}

function isExternal(href: string): boolean {
  return /^https?:\/\//i.test(href)
}

/**
 * Article content (UI Specification 1.0, §4.4; Content Model Spec 1.0, D2/D3).
 *
 * - Raw HTML in the Markdown is not rendered (react-markdown's default), so
 *   embedded scripts and tags never run.
 * - `![alt](media:{id})` becomes the article's media with caption and credit.
 * - `[@{source_id}]` becomes a superscript number linking to the source list.
 */
export function ArticleMarkdown({ content, sources, media }: ArticleMarkdownProps) {
  const markdown = useMemo(() => linkCitations(content, sources), [content, sources])

  const components = useMemo<Components>(() => {
    const mediaById = new Map(media.map((item) => [item.media_id, item]))

    return {
      // A paragraph that holds only an image becomes a block, so <figure> is not nested in <p>.
      p: ({ node, children }) => {
        const only = node?.children.length === 1 ? node.children[0] : null
        if (only && only.type === 'element' && only.tagName === 'img') {
          return <div className="my-6">{children}</div>
        }
        return <p className="my-4 leading-7">{children}</p>
      },
      img: ({ src, alt }) => {
        const id = mediaId(typeof src === 'string' ? src : undefined)
        const item = id === null ? undefined : mediaById.get(id)
        if (item) {
          return (
            <CreditedImage image={{ ...item, alt_text: item.alt_text ?? alt ?? null }} caption={item.caption} />
          )
        }
        // Only images attached to the article are shown; other URLs are not loaded.
        return alt ? <span className="text-sm text-slate-500 italic">[Ảnh: {alt}]</span> : null
      },
      a: ({ href, title, children }) => {
        const number = citationNumber(href)
        if (number !== null) {
          const source = sources[number - 1]
          const label = `Nguồn ${number}${title ? `, ${title}` : ''}${source ? `: ${source.title}` : ''}`
          return (
            <sup>
              <a
                href={href}
                title={title ?? source?.title}
                aria-label={label}
                className="rounded px-0.5 font-semibold text-emerald-800 no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
              >
                [{number}]
              </a>
            </sup>
          )
        }
        const external = href !== undefined && isExternal(href)
        return (
          <a
            href={href}
            title={title}
            target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer' : undefined}
            className="font-medium text-emerald-800 underline underline-offset-2 hover:text-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
          >
            {children}
          </a>
        )
      },
      h1: ({ children }) => <h2 className="mt-8 mb-3 text-2xl font-bold text-slate-900">{children}</h2>,
      h2: ({ children }) => <h2 className="mt-8 mb-3 text-2xl font-bold text-slate-900">{children}</h2>,
      h3: ({ children }) => <h3 className="mt-6 mb-2 text-xl font-semibold text-slate-900">{children}</h3>,
      h4: ({ children }) => <h4 className="mt-5 mb-2 text-lg font-semibold text-slate-900">{children}</h4>,
      ul: ({ children }) => <ul className="my-4 list-disc space-y-1 pl-6 leading-7">{children}</ul>,
      ol: ({ children }) => <ol className="my-4 list-decimal space-y-1 pl-6 leading-7">{children}</ol>,
      blockquote: ({ children }) => (
        <blockquote className="my-4 border-l-4 border-emerald-800/40 pl-4 text-slate-700 italic">{children}</blockquote>
      ),
      code: ({ children }) => <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-sm">{children}</code>,
      pre: ({ children }) => <pre className="my-4 overflow-x-auto rounded-lg bg-slate-100 p-4 text-sm">{children}</pre>,
      hr: () => <hr className="my-8 border-slate-200" />,
    } satisfies Components
  }, [media, sources])

  return (
    <div className="text-base text-slate-800">
      <Markdown components={components} urlTransform={urlTransform} skipHtml>
        {markdown}
      </Markdown>
    </div>
  )
}

const SOURCE_TYPE_LABEL: Record<Source['source_type'], string> = {
  website: 'Website',
  book: 'Sách',
  article: 'Bài báo',
  journal: 'Tạp chí',
  other: 'Khác',
}

/** Numbered source list at the end of an article; numbers match the citations. */
export function SourceList({ sources, anchorId }: { sources: Source[]; anchorId: (index: number) => string }) {
  if (sources.length === 0) {
    return <p className="text-sm text-slate-600">Bài viết chưa có nguồn tham khảo.</p>
  }

  return (
    <ol className="flex flex-col gap-2 text-sm text-slate-700">
      {sources.map((source, index) => {
        const details: ReactNode[] = [SOURCE_TYPE_LABEL[source.source_type]]
        if (source.publisher) details.push(source.publisher)
        if (source.published_at) details.push(source.published_at)
        return (
          <li key={source.id} id={anchorId(index)} className="flex scroll-mt-20 gap-2 target:bg-emerald-50">
            <span className="w-8 shrink-0 font-semibold text-slate-900">[{index + 1}]</span>
            <span>
              {source.url ? (
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-emerald-800 underline underline-offset-2 hover:text-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
                >
                  {source.title}
                </a>
              ) : (
                <span className="font-medium text-slate-900">{source.title}</span>
              )}
              <span className="text-slate-600"> · {details.join(' · ')}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}
