import type { ArticleType } from '../../lib/api'

/** Markdown templates (Content Model Specification 1.0, §5). */
export const ARTICLE_TEMPLATES: Record<ArticleType, string> = {
  overview: `## Giới thiệu

2–3 đoạn: địa điểm là gì, ở đâu, vì sao đáng tìm hiểu.

## Lịch sử tóm tắt

Các mốc chính, 1–2 đoạn hoặc danh sách mốc thời gian.

## Điểm nổi bật

- 3–5 ý: kiến trúc, hiện vật, sự kiện, giá trị văn hóa…

## Tìm hiểu thêm

1–2 câu dẫn sang các chủ đề chuyên sâu.
`,
  detail: `## Bối cảnh

Vấn đề hoặc câu hỏi bài viết trả lời, liên hệ với địa điểm.

## Phần nội dung 1

## Phần nội dung 2

## Tóm lại

2–4 câu tổng kết ý chính.
`,
}

/** Suggested slug (Content Model Specification 1.0, D4). */
export function suggestArticleSlug(type: ArticleType, placeSlug: string, topicSlug: string): string {
  if (!placeSlug) return topicSlug
  if (type === 'overview') return `${placeSlug}-tong-quan`
  return topicSlug ? `${placeSlug}-${topicSlug}` : placeSlug
}
