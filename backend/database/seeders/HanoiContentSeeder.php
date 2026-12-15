<?php

namespace Database\Seeders;

use App\Enums\ArticleType;
use App\Enums\RegionLevel;
use App\Enums\SourceType;
use App\Models\Region;

/**
 * Hà Nội trial content (Notion Work Item "Thử nội dung Hà Nội: 5 địa điểm
 * và 5 Overview"): 5 places, 5 overviews, 11 sources.
 *
 * Hà Nội is outside the approved MVP scope (Ho Chi Minh City only), so the
 * ha-noi region is created here rather than in RegionSeeder, and this seeder
 * runs only in local and testing. Article bodies live in
 * database/seeders/content/hanoi/{slug}.md and cite sources by draft code ([@H1]).
 * The texts are unedited drafts without images. Coordinates and addresses are
 * approximate. Safe to run more than once.
 */
class HanoiContentSeeder extends CityContentSeeder
{
    public const CONTENT_DIR = __DIR__.'/content/hanoi';

    public const REGION_SLUG = 'ha-noi';

    /**
     * Source list for the Hà Nội drafts, keyed by draft code.
     *
     * @var array<string, array{title: string, type: SourceType, url: string, publisher: string, published_at: ?string}>
     */
    public const SOURCES = [
        'H1' => ['title' => 'Văn Miếu - Quốc Tử Giám: trường đại học cổ nhất Việt Nam', 'type' => SourceType::Article, 'url' => 'https://tuoitre.vn/van-mieu---quoc-tu-giam-truong-dai-hoc-co-nhat-viet-nam-327456.htm', 'publisher' => 'Tuổi Trẻ (Tiến Thành)', 'published_at' => '2009-07-21'],
        'H2' => ['title' => "950 years of Quoc Tu Giam: preserving Vietnam's educational heritage", 'type' => SourceType::Article, 'url' => 'https://en.vietnamplus.vn/950-years-of-quoc-tu-giam-preserving-vietnams-educational-heritage-post355511.vnp', 'publisher' => 'VietnamPlus', 'published_at' => '2026-11-19'],
        'H3' => ['title' => 'Hoàng thành Thăng Long', 'type' => SourceType::Website, 'url' => 'https://nhandan.vn/special/hoang-thanh-Thang-Long/index.html', 'publisher' => 'Nhân Dân (trang chuyên đề)', 'published_at' => null],
        'H4' => ['title' => 'Thành cổ Hà Nội xứng tầm di sản văn hóa thế giới', 'type' => SourceType::Article, 'url' => 'https://vov.vn/ha-noi-ngan-nam/thanh-co-ha-noi-xung-tam-di-san-van-hoa-the-gioi-134774.vov', 'publisher' => 'VOV (Nhóm PV)', 'published_at' => '2010-02-08'],
        'H5' => ['title' => 'Ngoc Son Temple and Hoan Kiem Lake', 'type' => SourceType::Website, 'url' => 'https://thanglong.chinhphu.vn/english/ngoc-son-temple-and-hoan-kiem-lake-110195.htm', 'publisher' => 'Cổng thông tin Thăng Long – Hà Nội (thanglong.chinhphu.vn)', 'published_at' => '2010-07-01'],
        'H6' => ['title' => 'Tên gọi ít người biết của Hồ Gươm', 'type' => SourceType::Article, 'url' => 'https://znews.vn/ten-goi-it-nguoi-biet-cua-ho-guom-post1452131.html', 'publisher' => 'Znews (trích sách "Cổ tích và thắng cảnh Hà Nội" của Doãn Kế Thiện, NXB Kim Đồng)', 'published_at' => '2024-01-01'],
        'H7' => ['title' => 'Long Bien – the bridge connecting past and present', 'type' => SourceType::Article, 'url' => 'https://hanoitimes.vn/long-bien-the-bridge-connecting-past-and-present-18477.html', 'publisher' => 'Hanoi Times', 'published_at' => null],
        'H8' => ['title' => "Long Bien Bridge, a priceless part of Hanoi's history", 'type' => SourceType::Article, 'url' => 'https://vietnamnet.vn/en/long-bien-bridge-a-priceless-part-of-hanoi-s-history-2074980.html', 'publisher' => 'VietNamNet (nguồn Nhân Dân)', 'published_at' => '2022-10-29'],
        'H9' => ['title' => 'Hồ tự nhiên nào có diện tích lớn nhất Hà Nội?', 'type' => SourceType::Article, 'url' => 'https://vietnamnet.vn/ho-tu-nhien-nao-co-dien-tich-lon-nhat-ha-noi-2149494.html', 'publisher' => 'VietNamNet (Thúy Nga)', 'published_at' => '2023-06-01'],
        'H10' => ['title' => 'Hồ Tây Hà Nội: trải nghiệm nét thơ mộng giữa lòng thủ đô', 'type' => SourceType::Article, 'url' => 'https://baolamdong.vn/ho-tay-ha-noi-trai-nghiem-net-tho-mong-giua-long-thu-do-400576.html', 'publisher' => 'Báo Lâm Đồng', 'published_at' => '2025-11-06'],
        'H11' => ['title' => 'Tran Quoc, a sacred pagoda of the high society', 'type' => SourceType::Article, 'url' => 'https://vietnamnet.vn/en/tran-quoc-a-sacred-pagoda-of-the-high-society-E179667.html', 'publisher' => 'VietNamNet (nguồn Vietnam Heritage)', 'published_at' => '2017-06-03'],
    ];

    /**
     * Places and their articles. Article content is read from CONTENT_DIR/{slug}.md.
     *
     * @var array<string, array{name: string, short_description: string, address: string, latitude: float, longitude: float, categories: list<string>, articles: list<array{slug: string, title: string, type: ArticleType, excerpt: string, categories: list<string>}>}>
     */
    public const PLACES = [
        'van-mieu-quoc-tu-giam' => [
            'name' => 'Văn Miếu – Quốc Tử Giám',
            'short_description' => 'Văn Miếu dựng năm 1070, Quốc Tử Giám lập năm 1076, nơi còn 82 bia tiến sĩ được UNESCO ghi danh Di sản tư liệu thế giới.',
            'address' => '58 Quốc Tử Giám, Hà Nội',
            'latitude' => 21.0285,
            'longitude' => 105.8355,
            'categories' => ['history', 'culture', 'architecture'],
            'articles' => [
                ['slug' => 'van-mieu-quoc-tu-giam-tong-quan', 'title' => 'Văn Miếu – Quốc Tử Giám', 'type' => ArticleType::Overview, 'categories' => ['history', 'culture', 'architecture'],
                    'excerpt' => 'Dựng năm 1070 và mở trường năm 1076, Văn Miếu – Quốc Tử Giám còn giữ 82 bia tiến sĩ ghi tên người đỗ đạt từ năm 1484 đến năm 1780.'],
            ],
        ],
        'hoang-thanh-thang-long' => [
            'name' => 'Hoàng thành Thăng Long',
            'short_description' => 'Trung tâm quyền lực của kinh đô Thăng Long từ năm 1010, với khu khảo cổ 18 Hoàng Diệu; Di sản văn hóa thế giới năm 2010.',
            'address' => '19C Hoàng Diệu, Hà Nội',
            'latitude' => 21.0352,
            'longitude' => 105.8403,
            'categories' => ['history', 'architecture'],
            'articles' => [
                ['slug' => 'hoang-thanh-thang-long-tong-quan', 'title' => 'Hoàng thành Thăng Long', 'type' => ArticleType::Overview, 'categories' => ['history', 'architecture'],
                    'excerpt' => 'Từ lần dời đô năm 1010 đến hầm chỉ huy D67, Hoàng thành Thăng Long giữ dấu tích khoảng 13 thế kỷ dưới lòng đất và trên mặt đất.'],
            ],
        ],
        'ho-hoan-kiem' => [
            'name' => 'Hồ Hoàn Kiếm',
            'short_description' => 'Hồ giữa trung tâm Hà Nội gắn với truyền thuyết trả gươm của Lê Lợi, có Tháp Rùa, cầu Thê Húc và đền Ngọc Sơn.',
            'address' => 'Phố Đinh Tiên Hoàng, Hà Nội',
            'latitude' => 21.0287,
            'longitude' => 105.8524,
            'categories' => ['history', 'culture', 'geography'],
            'articles' => [
                ['slug' => 'ho-hoan-kiem-tong-quan', 'title' => 'Hồ Hoàn Kiếm', 'type' => ArticleType::Overview, 'categories' => ['history', 'culture', 'geography'],
                    'excerpt' => 'Từ hồ Lục Thủy đến Hồ Gươm: truyền thuyết trả gươm, Tháp Rùa, đền Ngọc Sơn và con rùa lớn được tìm thấy trong hồ năm 1967.'],
            ],
        ],
        'cau-long-bien' => [
            'name' => 'Cầu Long Biên',
            'short_description' => 'Cây cầu thép bắc qua sông Hồng, hoàn thành năm 1902 với tên Paul Doumer, bị bom đánh trúng nhiều lần trong chiến tranh.',
            'address' => 'Cầu Long Biên, Hà Nội',
            'latitude' => 21.0430,
            'longitude' => 105.8590,
            'categories' => ['history', 'architecture'],
            'articles' => [
                ['slug' => 'cau-long-bien-tong-quan', 'title' => 'Cầu Long Biên', 'type' => ArticleType::Overview, 'categories' => ['history', 'architecture'],
                    'excerpt' => 'Cây cầu thép đầu tiên ở Việt Nam, khởi công năm 1898, từng mang tên Paul Doumer và bị bom đánh trúng 14 lần trong chiến tranh.'],
            ],
        ],
        'ho-tay' => [
            'name' => 'Hồ Tây',
            'short_description' => 'Hồ nước ngọt tự nhiên lớn nhất Hà Nội, rộng hơn 500 ha, hình thành từ dòng chảy cũ của sông Hồng, bên hồ có chùa Trấn Quốc.',
            'address' => 'Đường Thanh Niên, Hà Nội',
            'latitude' => 21.0560,
            'longitude' => 105.8190,
            'categories' => ['geography', 'nature', 'culture'],
            'articles' => [
                ['slug' => 'ho-tay-tong-quan', 'title' => 'Hồ Tây', 'type' => ArticleType::Overview, 'categories' => ['geography', 'nature', 'culture'],
                    'excerpt' => 'Hồ nước ngọt tự nhiên lớn nhất Hà Nội, có nhiều tên gọi qua các thời và có chùa Trấn Quốc, ngôi chùa hơn 1.500 năm tuổi bên hồ.'],
            ],
        ],
    ];

    protected function region(): Region
    {
        $vietnam = Region::where('slug', 'viet-nam')->firstOrFail();

        return Region::updateOrCreate(
            ['slug' => self::REGION_SLUG],
            [
                'parent_id' => $vietnam->id,
                'name' => 'Hà Nội',
                'level' => RegionLevel::Province,
                'center_latitude' => 21.0285,
                'center_longitude' => 105.8542,
                'default_zoom' => 13,
            ],
        );
    }

    protected function contentDir(): string
    {
        return self::CONTENT_DIR;
    }

    protected function sources(): array
    {
        return self::SOURCES;
    }

    protected function places(): array
    {
        return self::PLACES;
    }
}
