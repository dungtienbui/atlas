<?php

namespace Database\Seeders;

use App\Enums\ArticleMediaRole;
use App\Enums\ArticleType;
use App\Enums\PublishStatus;
use App\Enums\SourceType;
use App\Models\Article;
use App\Models\Category;
use App\Models\Media;
use App\Models\Place;
use App\Models\Region;
use App\Models\Source;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Development sample data: three Ho Chi Minh City places with overview and
 * detail articles, in both draft and published states.
 *
 * Coordinates are approximate and sources, media and text are placeholders.
 * Real content is written in Work Item 00024. Runs only in local and testing.
 */
class SampleContentSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {
            $admin = User::firstOrCreate(
                ['email' => 'test@example.com'],
                ['name' => 'Test User', 'password' => 'password'],
            );
            $hcm = Region::where('slug', 'ho-chi-minh')->firstOrFail();
            $categories = Category::pluck('id', 'slug');

            $source = Source::create([
                'title' => 'Nguồn mẫu: giới thiệu di tích TP.HCM',
                'source_type' => SourceType::Website,
                'url' => 'https://example.org/atlas-sample-source',
                'publisher' => 'Atlas (dữ liệu mẫu)',
            ]);
            $book = Source::create([
                'title' => 'Sách mẫu về kiến trúc Sài Gòn',
                'source_type' => SourceType::Book,
                'publisher' => 'Atlas (dữ liệu mẫu)',
            ]);

            $cover = Media::create([
                'disk' => 'public',
                'path' => 'media/sample/cover.jpg',
                'original_name' => 'cover.jpg',
                'mime_type' => 'image/jpeg',
                'size' => 250_000,
                'alt_text' => 'Ảnh mẫu',
                'width' => 1600,
                'height' => 900,
                'credit' => 'Atlas (ảnh mẫu)',
                'license' => 'CC BY 4.0',
                'uploaded_by' => $admin->id,
            ]);
            $inline = Media::create([
                'disk' => 'public',
                'path' => 'media/sample/inline.jpg',
                'original_name' => 'inline.jpg',
                'mime_type' => 'image/jpeg',
                'size' => 180_000,
                'alt_text' => 'Ảnh minh họa mẫu',
                'width' => 1200,
                'height' => 800,
                'credit' => 'Atlas (ảnh mẫu)',
                'license' => 'CC BY 4.0',
                'uploaded_by' => $admin->id,
            ]);

            $places = [
                [
                    'slug' => 'dinh-doc-lap',
                    'name' => 'Dinh Độc Lập',
                    'short_description' => 'Công trình kiến trúc hiện đại do Ngô Viết Thụ thiết kế (dữ liệu mẫu).',
                    'address' => '135 Nam Kỳ Khởi Nghĩa, TP. Hồ Chí Minh',
                    'latitude' => 10.7770,
                    'longitude' => 106.6953,
                    'status' => PublishStatus::Published,
                    'categories' => ['history', 'architecture'],
                    'details' => [
                        ['kien-truc-ngo-viet-thu', 'Kiến trúc của Ngô Viết Thụ', PublishStatus::Published],
                        ['su-kien-30-4-1975', 'Sự kiện 30/4/1975', PublishStatus::Draft],
                    ],
                ],
                [
                    'slug' => 'nha-tho-duc-ba-sai-gon',
                    'name' => 'Nhà thờ Đức Bà Sài Gòn',
                    'short_description' => 'Nhà thờ chính tòa xây bằng gạch đỏ cuối thế kỷ XIX (dữ liệu mẫu).',
                    'address' => '01 Công xã Paris, TP. Hồ Chí Minh',
                    'latitude' => 10.7798,
                    'longitude' => 106.6990,
                    'status' => PublishStatus::Published,
                    'categories' => ['architecture', 'culture'],
                    'details' => [
                        ['qua-trinh-xay-dung', 'Quá trình xây dựng và vật liệu', PublishStatus::Published],
                    ],
                ],
                [
                    'slug' => 'cho-ben-thanh',
                    'name' => 'Chợ Bến Thành',
                    'short_description' => 'Khu chợ biểu tượng ở trung tâm thành phố (dữ liệu mẫu, đang nháp).',
                    'address' => 'Lê Lợi, TP. Hồ Chí Minh',
                    'latitude' => 10.7725,
                    'longitude' => 106.6980,
                    'status' => PublishStatus::Draft,
                    'categories' => ['culture', 'history'],
                    'details' => [
                        ['lich-su-cho', 'Lịch sử chợ qua các thời kỳ', PublishStatus::Draft],
                    ],
                ],
            ];

            foreach ($places as $data) {
                $published = $data['status'] === PublishStatus::Published;

                $place = Place::create([
                    'region_id' => $hcm->id,
                    'cover_media_id' => $cover->id,
                    'name' => $data['name'],
                    'slug' => $data['slug'],
                    'short_description' => $data['short_description'],
                    'address' => $data['address'],
                    'latitude' => $data['latitude'],
                    'longitude' => $data['longitude'],
                    'status' => $data['status'],
                    'published_at' => $published ? now() : null,
                    'created_by' => $admin->id,
                    'updated_by' => $admin->id,
                ]);
                $place->categories()->attach($categories->only($data['categories'])->values());

                $overview = $this->article($place, $admin, [
                    'slug' => $data['slug'].'-tong-quan',
                    'title' => $data['name'],
                    'article_type' => ArticleType::Overview,
                    'status' => $data['status'],
                    'content' => "## Giới thiệu\n\n{$data['name']} là địa điểm mẫu của Atlas [@{$source->id}].\n\n"
                        ."![Ảnh minh họa mẫu](media:{$inline->id})\n\n"
                        ."## Lịch sử tóm tắt\n\nNội dung mẫu.\n\n## Điểm nổi bật\n\n- Nội dung mẫu.",
                ]);
                $overview->categories()->attach($categories->only($data['categories'])->values());
                $overview->sources()->attach([$source->id]);
                $overview->media()->attach($inline->id, [
                    'role' => ArticleMediaRole::Inline,
                    'position' => 0,
                    'caption' => 'Ảnh mẫu',
                ]);

                foreach ($data['details'] as [$topic, $title, $status]) {
                    $detail = $this->article($place, $admin, [
                        'slug' => $data['slug'].'-'.$topic,
                        'title' => $title,
                        'article_type' => ArticleType::Detail,
                        'status' => $status,
                        'content' => "## Bối cảnh\n\nNội dung mẫu [@{$book->id}, tr. 12].\n\n"
                            ."## Phần chính\n\nNội dung mẫu.\n\n## Tóm lại\n\nNội dung mẫu.",
                    ]);
                    $detail->categories()->attach($categories->only([$data['categories'][0]])->values());
                    $detail->sources()->attach([$book->id]);
                }
            }
        });
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function article(Place $place, User $admin, array $attributes): Article
    {
        $published = $attributes['status'] === PublishStatus::Published;

        return Article::create([
            'place_id' => $place->id,
            'excerpt' => 'Bài viết mẫu về '.$place->name.' dùng cho môi trường phát triển.',
            'published_at' => $published ? now() : null,
            'created_by' => $admin->id,
            'updated_by' => $admin->id,
            ...$attributes,
        ]);
    }
}
