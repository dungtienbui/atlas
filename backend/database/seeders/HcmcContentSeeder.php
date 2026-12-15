<?php

namespace Database\Seeders;

use App\Enums\ArticleType;
use App\Enums\PublishStatus;
use App\Enums\SourceType;
use App\Models\Article;
use App\Models\Category;
use App\Models\Place;
use App\Models\Region;
use App\Models\Source;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Ho Chi Minh City content drafted in Work Item 00024 (Notion
 * "3. Nội dung soạn sẵn"): 9 places, 9 overviews, 12 details, 30 sources.
 *
 * Article bodies live in database/seeders/content/hcmc/{slug}.md and cite
 * sources by draft code ([@S5]); codes are replaced by real source ids here.
 * The texts are unedited drafts and have no images yet. They are published
 * so the UI can be checked locally; this seeder runs only in local and
 * testing. Coordinates and addresses are approximate. Safe to run more than once.
 */
class HcmcContentSeeder extends Seeder
{
    public const CONTENT_DIR = __DIR__.'/content/hcmc';

    /** Draft citation code, e.g. [@S5] or [@S5, tr. 12]. */
    private const CITATION_CODE = '/\[@(S\d+)((?:\s*,[^\]]*)?)\]/';

    /**
     * Shared source list (Notion "2. Nguồn & ảnh"), keyed by draft code.
     *
     * @var array<string, array{title: string, type: SourceType, url: string, publisher: string, published_at: ?string}>
     */
    public const SOURCES = [
        'S1' => ['title' => 'History of the Independence Palace', 'type' => SourceType::Website, 'url' => 'https://dinhdoclap.gov.vn/en/?p=394', 'publisher' => 'Dinh Độc Lập', 'published_at' => null],
        'S2' => ['title' => 'Architecture of the Independence Palace', 'type' => SourceType::Website, 'url' => 'https://dinhdoclap.gov.vn/en/?p=409', 'publisher' => 'Dinh Độc Lập', 'published_at' => null],
        'S3' => ['title' => 'Dinh Độc Lập - điểm đến ngày thống nhất', 'type' => SourceType::Article, 'url' => 'https://vnexpress.net/cam-nang-du-lich-dinh-doc-lap-4875331.html', 'publisher' => 'VnExpress (Tuấn Anh)', 'published_at' => '2025-04-18'],
        'S4' => ['title' => 'Chuyện Dinh Độc Lập, bâng khuâng kiến trúc sư Ngô Viết Thụ', 'type' => SourceType::Article, 'url' => 'https://znews.vn/chuyen-dinh-doc-lap-bang-khuang-kien-truc-su-ngo-viet-thu-post533517.html', 'publisher' => 'Tiền Phong, đăng lại trên Znews (Xuân Ba)', 'published_at' => '2015-04-24'],
        'S5' => ['title' => 'Tên gọi nhà thờ Đức Bà từ bức tượng Đức Mẹ Hòa Bình', 'type' => SourceType::Article, 'url' => 'https://tuoitre.vn/ten-goi-nha-tho-duc-ba-tu-buc-tuong-duc-me-hoa-binh-988690.htm', 'publisher' => 'Tuổi Trẻ (Trần Nhật Vy)', 'published_at' => '2015-10-24'],
        'S6' => ['title' => 'Vì sao có tên gọi Nhà thờ Đức Bà', 'type' => SourceType::Article, 'url' => 'https://vtcnews.vn/vi-sao-co-ten-goi-nha-tho-duc-ba-ar1034128.html', 'publisher' => 'VTC News (Tùy Ý)', 'published_at' => '2026-08-14'],
        'S7' => ['title' => 'The Saigon Central Post Office: Inside a 130-year-old landmark', 'type' => SourceType::Article, 'url' => 'https://vietcetera.com/en/the-saigon-central-post-office-inside-a-130-year-old-landmark-in-saigon', 'publisher' => 'Vietcetera (Phuong Nguyen)', 'published_at' => '2024-12-08'],
        'S8' => ['title' => 'Bài về Bưu điện Trung tâm và ông Dương Văn Ngộ', 'type' => SourceType::Article, 'url' => 'https://dtinews.dantri.com.vn/print/20140501092023913.htm', 'publisher' => 'DTiNews (nguồn TTXVN)', 'published_at' => '2014-05-02'],
        'S9' => ['title' => 'Central Post Office in Saigon: the complete guide', 'type' => SourceType::Website, 'url' => 'https://www.vietnamtourism.com/en/central-post-office-in-saigon-the-complete-guide-to-ho-chi-minh-city-s-colonial-landmark', 'publisher' => 'vietnamtourism.com', 'published_at' => null],
        'S10' => ['title' => 'Chợ Bến Thành 100 tuổi', 'type' => SourceType::Article, 'url' => 'https://tuoitre.vn/cho-ben-thanh-100-tuoi-604743.htm', 'publisher' => 'Tuổi Trẻ (Lam Điền)', 'published_at' => '2014-04-27'],
        'S11' => ['title' => 'Chợ Bến Thành – một biểu tượng của TP.HCM', 'type' => SourceType::Article, 'url' => 'https://www.sggp.org.vn/mot-bieu-tuong-cua-tphcm-post70493.html', 'publisher' => 'Sài Gòn Giải Phóng (Châu Loan)', 'published_at' => '2007-02-07'],
        'S12' => ['title' => "The Saigon Opera House: a history of one of HCMC's most iconic monuments", 'type' => SourceType::Article, 'url' => 'https://vietcetera.com/amp/en/the-saigon-opera-house-a-history-of-one-of-hcmcs-most-iconic-monuments', 'publisher' => 'Vietcetera (Lorne Carr-Ellison)', 'published_at' => '2026-06-12'],
        'S13' => ['title' => 'History of Saigon Opera House', 'type' => SourceType::Website, 'url' => 'https://augustusinsaigon.uni-trier.de/items/show/34', 'publisher' => 'Augustus in Saigon, Đại học Trier (Do Thi Minh Han)', 'published_at' => null],
        'S14' => ['title' => 'Bảo tàng Chứng tích Chiến tranh kỷ niệm 50 năm thành lập', 'type' => SourceType::Article, 'url' => 'https://www.sggp.org.vn/bao-tang-chung-tich-chien-tranh-ky-niem-50-nam-thanh-lap-post811588.html', 'publisher' => 'Sài Gòn Giải Phóng (Thiên Bình)', 'published_at' => '2025-09-04'],
        'S15' => ['title' => 'Nơi lưu giữ ký ức chiến tranh', 'type' => SourceType::Article, 'url' => 'https://nhandan.vn/noi-luu-giu-ky-uc-chien-tranh-post604393.html', 'publisher' => 'Nhân Dân (Quý Quang)', 'published_at' => '2011-10-18'],
        'S16' => ['title' => 'Bí ẩn trong ngôi chùa cầu con nổi tiếng Sài thành', 'type' => SourceType::Article, 'url' => 'https://baophapluat.vn/bi-an-trong-ngoi-chua-cau-con-noi-tieng-sai-thanh-post219178.html', 'publisher' => 'Báo Pháp luật Việt Nam (Phạm Văn, Ngọc Tiến)', 'published_at' => '2016-06-11'],
        'S17' => ['title' => 'Công trình giữa trung tâm TP.HCM, gắn sự kiện lịch sử hơn 100 năm trước', 'type' => SourceType::Article, 'url' => 'https://baovanhoa.vn/du-lich/cong-trinh-giua-trung-tam-tphcm-gan-su-kien-lich-su-hon-100-nam-truoc-234410.html', 'publisher' => 'Báo Văn hóa (Tpthu Phương)', 'published_at' => '2026-06-05'],
        'S18' => ['title' => 'Nguồn gốc tên gọi "Bến Nhà Rồng"', 'type' => SourceType::Article, 'url' => 'https://znews.vn/nguon-goc-ten-goi-ben-nha-rong-post1595414.html', 'publisher' => 'Znews', 'published_at' => '2025-10-21'],
        'S19' => ['title' => 'Từ Sở thú đến Thảo Cầm Viên Sài Gòn', 'type' => SourceType::Article, 'url' => 'https://tuoitre.vn/tu-so-thu-den-thao-cam-vien-sai-gon-1025299.htm', 'publisher' => 'Tuổi Trẻ (Quang Khải)', 'published_at' => '2015-12-22'],
        'S20' => ['title' => 'Thảo Cầm Viên xưa và nay', 'type' => SourceType::Article, 'url' => 'https://vnexpress.net/thao-cam-vien-xua-va-nay-4144995.html', 'publisher' => 'VnExpress (Tâm Linh)', 'published_at' => '2020-08-15'],
        'S21' => ['title' => 'The first tank entering the Independence Palace', 'type' => SourceType::Website, 'url' => 'https://dinhdoclap.gov.vn/en/?p=442', 'publisher' => 'Dinh Độc Lập (lời kể của Vũ Đăng Toàn)', 'published_at' => '2018-03-23'],
        'S22' => ['title' => 'Thời khắc lịch sử xe tăng húc đổ cổng Dinh Độc Lập', 'type' => SourceType::Article, 'url' => 'https://daibieunhandan.vn/thoi-khac-lich-su-xe-tang-huc-do-cong-dinh-doc-lap-10371074.html', 'publisher' => 'Đại biểu Nhân dân (Ng. Phương)', 'published_at' => '2025-04-30'],
        'S23' => ['title' => 'Palais Norodom: A Palace Without Purpose', 'type' => SourceType::Article, 'url' => 'https://saigoneer.com/saigon-heritage/2418-palais-norodom-a-palace-without-purpose', 'publisher' => 'Saigoneer (Tim Doling)', 'published_at' => '2014-07-30'],
        'S24' => ['title' => "War Remnants Museum Ho Chi Minh City: A Visitor's Guide", 'type' => SourceType::Website, 'url' => 'https://www.vietnamtourism.com/en/war-remnants-museum-ho-chi-minh-city-a-visitor-s-guide', 'publisher' => 'vietnamtourism.com', 'published_at' => null],
        'S25' => ['title' => 'Bảo tàng Chứng tích Chiến tranh đổi mới không gian trưng bày cảm xúc', 'type' => SourceType::Article, 'url' => 'https://nhandan.vn/trung-bay-nhung-buc-anh-cham-den-trai-tim-post990044.html', 'publisher' => 'Nhân Dân', 'published_at' => '2026-09-21'],
        'S26' => ['title' => 'Đủ món ăn vặt ở chợ Bến Thành', 'type' => SourceType::Article, 'url' => 'https://vnexpress.net/du-mon-an-vat-o-cho-ben-thanh-2307071.html', 'publisher' => 'VnExpress (Khánh Hòa)', 'published_at' => '2012-10-03'],
        'S27' => ['title' => 'Bài về Nhà thờ Đức Bà Sài Gòn', 'type' => SourceType::Article, 'url' => 'https://dtinews.dantri.com.vn/print/20111018123624000.htm', 'publisher' => 'DTiNews (nguồn VOV)', 'published_at' => '2011-10-18'],
        'S28' => ['title' => 'Bài về các lần trùng tu Nhà hát Thành phố', 'type' => SourceType::Website, 'url' => 'https://augustusinsaigon.uni-trier.de/items/show/51', 'publisher' => 'Augustus in Saigon, Đại học Trier (Nguyễn Đỗ Nguyễn)', 'published_at' => null],
        'S29' => ['title' => 'From Botany Institute to Amusement Park: The Evolution of Thao Cam Vien Sai Gon', 'type' => SourceType::Article, 'url' => 'https://saigoneer.com/saigon-heritage/15943-from-botany-institute-to-amusement-park-the-evolution-of-thao-cam-vien-sai-gon', 'publisher' => 'Saigoneer (Brian Letwin)', 'published_at' => '2019-03-16'],
        'S30' => ['title' => 'Jade Emperor Pagoda in Ho Chi Minh City: history, halls and honest visitor guide', 'type' => SourceType::Website, 'url' => 'https://www.vietnamtourism.com/en/jade-emperor-pagoda-in-ho-chi-minh-city-history-halls', 'publisher' => 'vietnamtourism.com', 'published_at' => null],
    ];

    /**
     * Places and their articles. Article content is read from CONTENT_DIR/{slug}.md.
     * Categories are limited to the five MVP categories (CategorySeeder).
     *
     * @var array<string, array{name: string, short_description: string, address: string, latitude: float, longitude: float, categories: list<string>, articles: list<array{slug: string, title: string, type: ArticleType, excerpt: string, categories: list<string>}>}>
     */
    public const PLACES = [
        'dinh-doc-lap' => [
            'name' => 'Dinh Độc Lập',
            'short_description' => 'Dinh thự do Ngô Viết Thụ thiết kế trên nền dinh Norodom cũ, nơi kết thúc chiến tranh ngày 30/4/1975.',
            'address' => '135 Nam Kỳ Khởi Nghĩa, TP. Hồ Chí Minh',
            'latitude' => 10.7770,
            'longitude' => 106.6953,
            'categories' => ['history', 'architecture'],
            'articles' => [
                ['slug' => 'dinh-doc-lap-tong-quan', 'title' => 'Dinh Độc Lập', 'type' => ArticleType::Overview, 'categories' => ['history', 'architecture'],
                    'excerpt' => 'Từ dinh Toàn quyền Norodom thời Pháp đến công trình hiện đại của Ngô Viết Thụ, nơi hai chiếc xe tăng húc cổng sáng 30/4/1975.'],
                ['slug' => 'dinh-doc-lap-kien-truc-ngo-viet-thu', 'title' => 'Kiến trúc của Ngô Viết Thụ', 'type' => ArticleType::Detail, 'categories' => ['architecture'],
                    'excerpt' => 'Cách kiến trúc sư Ngô Viết Thụ ghép chữ Hán, đốt trúc và ngôn ngữ hiện đại vào mặt tiền của Dinh Độc Lập.'],
                ['slug' => 'dinh-doc-lap-trua-30-4-1975', 'title' => 'Trưa 30/4/1975', 'type' => ArticleType::Detail, 'categories' => ['history'],
                    'excerpt' => 'Hai chiếc xe tăng, hai cánh cổng và một lá cờ: buổi trưa 30/4/1975 ở Dinh Độc Lập qua lời kể của những người có mặt.'],
                ['slug' => 'dinh-doc-lap-dinh-norodom', 'title' => 'Dinh Norodom (1868–1962)', 'type' => ArticleType::Detail, 'categories' => ['history', 'architecture'],
                    'excerpt' => 'Dinh thự tân Baroque từng đứng trên khu đất Dinh Độc Lập: được xây quá lớn, ít khi dùng tới và bị phá bỏ sau năm 1962.'],
            ],
        ],
        'nha-tho-duc-ba-sai-gon' => [
            'name' => 'Nhà thờ Đức Bà Sài Gòn',
            'short_description' => 'Nhà thờ gạch đỏ xây từ 1877 đến 1880, mang tên gọi quen thuộc từ tượng Đức Mẹ Hòa Bình đặt năm 1959.',
            'address' => '01 Công xã Paris, TP. Hồ Chí Minh',
            'latitude' => 10.7798,
            'longitude' => 106.6990,
            'categories' => ['architecture', 'culture'],
            'articles' => [
                ['slug' => 'nha-tho-duc-ba-sai-gon-tong-quan', 'title' => 'Nhà thờ Đức Bà Sài Gòn', 'type' => ArticleType::Overview, 'categories' => ['architecture', 'culture'],
                    'excerpt' => 'Nhà thờ gạch đỏ xây từ 1877 đến 1880 bằng vật liệu chở từ Pháp, mang tên gọi quen thuộc từ bức tượng Đức Mẹ Hòa Bình đặt năm 1959.'],
                ['slug' => 'nha-tho-duc-ba-sai-gon-xay-dung-vat-lieu', 'title' => 'Quá trình xây dựng và vật liệu', 'type' => ArticleType::Detail, 'categories' => ['architecture', 'history'],
                    'excerpt' => 'Gạch Marseille, kính màu Chartres và hai tháp chuông thêm sau 15 năm: Nhà thờ Đức Bà được dựng và giữ gìn ra sao.'],
            ],
        ],
        'buu-dien-trung-tam-sai-gon' => [
            'name' => 'Bưu điện Trung tâm Sài Gòn',
            'short_description' => 'Bưu điện xây từ 1886 đến 1891 với sảnh vòm sắt và hai tấm bản đồ vẽ tay, vẫn đang hoạt động.',
            'address' => '02 Công xã Paris, TP. Hồ Chí Minh',
            'latitude' => 10.7799,
            'longitude' => 106.6999,
            'categories' => ['architecture', 'history'],
            'articles' => [
                ['slug' => 'buu-dien-trung-tam-sai-gon-tong-quan', 'title' => 'Bưu điện Trung tâm Sài Gòn', 'type' => ArticleType::Overview, 'categories' => ['architecture', 'history'],
                    'excerpt' => 'Tòa bưu điện xây từ 1886 đến 1891, có sảnh vòm sắt, hai tấm bản đồ điện tín cũ và một người viết thư thuê từng ngồi đó hơn hai mươi năm.'],
                ['slug' => 'buu-dien-trung-tam-sai-gon-kien-truc-noi-that', 'title' => 'Kiến trúc và trang trí nội thất', 'type' => ArticleType::Detail, 'categories' => ['architecture'],
                    'excerpt' => 'Vì kèo sắt, mái vòm kính, hai tấm bản đồ vẽ tay và những quầy gỗ: bên trong sảnh lớn của Bưu điện Trung tâm Sài Gòn.'],
            ],
        ],
        'cho-ben-thanh' => [
            'name' => 'Chợ Bến Thành',
            'short_description' => 'Ngôi chợ có từ trước thời Pháp bên rạch Bến Nghé, dời về vị trí hiện nay và khánh thành năm 1914.',
            'address' => 'Lê Lợi, TP. Hồ Chí Minh',
            'latitude' => 10.7725,
            'longitude' => 106.6980,
            'categories' => ['culture', 'history'],
            'articles' => [
                ['slug' => 'cho-ben-thanh-tong-quan', 'title' => 'Chợ Bến Thành', 'type' => ArticleType::Overview, 'categories' => ['culture', 'history'],
                    'excerpt' => 'Ngôi chợ có từ trước khi người Pháp tới, từng đứng bên bờ rạch Bến Nghé, rồi dời về vị trí hiện nay và khánh thành năm 1914.'],
                ['slug' => 'cho-ben-thanh-lich-su', 'title' => 'Lịch sử chợ qua các thời kỳ', 'type' => ArticleType::Detail, 'categories' => ['history'],
                    'excerpt' => 'Từ ngôi chợ bên bờ sông bị cháy nhiều lần đến công trình mới khánh thành năm 1914 trên nền một ao lấp: lịch sử chợ Bến Thành.'],
                ['slug' => 'cho-ben-thanh-am-thuc', 'title' => 'Ẩm thực trong chợ', 'type' => ArticleType::Detail, 'categories' => ['culture'],
                    'excerpt' => 'Bún suông, hủ tiếu bò viên, bánh tráng trộn: những món ăn quen thuộc trong khu ẩm thực chợ Bến Thành và nguồn gốc của chúng.'],
            ],
        ],
        'nha-hat-thanh-pho' => [
            'name' => 'Nhà hát Thành phố',
            'short_description' => 'Nhà hát kiểu Pháp khánh thành năm 1900, từng là trụ sở Hạ nghị viện rồi trở lại làm nhà hát.',
            'address' => '07 Công trường Lam Sơn, TP. Hồ Chí Minh',
            'latitude' => 10.7767,
            'longitude' => 106.7031,
            'categories' => ['architecture', 'culture'],
            'articles' => [
                ['slug' => 'nha-hat-thanh-pho-tong-quan', 'title' => 'Nhà hát Thành phố', 'type' => ArticleType::Overview, 'categories' => ['architecture', 'culture'],
                    'excerpt' => 'Nhà hát khánh thành năm 1900 theo mẫu Petit Palais ở Paris, từng là trụ sở Hạ nghị viện rồi trở lại làm nhà hát sau năm 1975.'],
                ['slug' => 'nha-hat-thanh-pho-kien-truc-trung-tu', 'title' => 'Phong cách kiến trúc và các lần trùng tu', 'type' => ArticleType::Detail, 'categories' => ['architecture'],
                    'excerpt' => 'Mặt tiền kiểu Pháp, những năm làm trụ sở nghị viện và ba đợt trùng tu cuối thế kỷ 20: Nhà hát Thành phố đã lấy lại diện mạo ra sao.'],
            ],
        ],
        'bao-tang-chung-tich-chien-tranh' => [
            'name' => 'Bảo tàng Chứng tích Chiến tranh',
            'short_description' => 'Bảo tàng thành lập năm 1975, lưu giữ hơn 20.000 tài liệu, hiện vật và phim về chiến tranh ở Việt Nam.',
            'address' => '28 Võ Văn Tần, TP. Hồ Chí Minh',
            'latitude' => 10.7795,
            'longitude' => 106.6921,
            'categories' => ['history'],
            'articles' => [
                ['slug' => 'bao-tang-chung-tich-chien-tranh-tong-quan', 'title' => 'Bảo tàng Chứng tích Chiến tranh', 'type' => ArticleType::Overview, 'categories' => ['history'],
                    'excerpt' => 'Bảo tàng thành lập bốn tháng sau khi chiến tranh kết thúc, lưu giữ hơn 20.000 tài liệu, hiện vật và phim về chiến tranh ở Việt Nam.'],
                ['slug' => 'bao-tang-chung-tich-chien-tranh-chuyen-de', 'title' => 'Các chuyên đề trưng bày', 'type' => ArticleType::Detail, 'categories' => ['history'],
                    'excerpt' => 'Từ khu trưng bày máy bay, xe tăng ngoài trời đến các bộ ảnh của phóng viên chiến trường: các chuyên đề chính tại Bảo tàng Chứng tích Chiến tranh.'],
            ],
        ],
        'chua-ngoc-hoang' => [
            'name' => 'Chùa Ngọc Hoàng',
            'short_description' => 'Ngôi chùa của người Hoa ở Đa Kao, nay là Phước Hải tự, nổi tiếng với tượng giấy bồi và điện thờ cầu con.',
            'address' => '73 Mai Thị Lựu, TP. Hồ Chí Minh',
            'latitude' => 10.7922,
            'longitude' => 106.6980,
            'categories' => ['culture', 'architecture'],
            'articles' => [
                ['slug' => 'chua-ngoc-hoang-tong-quan', 'title' => 'Chùa Ngọc Hoàng', 'type' => ArticleType::Overview, 'categories' => ['culture', 'architecture'],
                    'excerpt' => 'Ngôi chùa ở Đa Kao, dựng khoảng 1892–1900, nổi tiếng với gần 100 pho tượng giấy bồi và điện thờ Kim Hoa thánh mẫu.'],
                ['slug' => 'chua-ngoc-hoang-tin-nguong-tuong-tho', 'title' => 'Tín ngưỡng và tượng thờ', 'type' => ArticleType::Detail, 'categories' => ['culture'],
                    'excerpt' => 'Ngọc Hoàng, Nam Tào, Bắc Đẩu, Kim Hoa Thánh Mẫu và mười hai Bà Mụ: những vị được thờ trong ngôi chùa đầu thế kỷ 20 ở Đa Kao.'],
            ],
        ],
        'ben-nha-rong' => [
            'name' => 'Bến Nhà Rồng',
            'short_description' => 'Tòa nhà của hãng tàu Pháp xây năm 1863 bên cảng Sài Gòn, nơi Nguyễn Tất Thành lên tàu ra đi năm 1911.',
            'address' => '01 Nguyễn Tất Thành, TP. Hồ Chí Minh',
            'latitude' => 10.7681,
            'longitude' => 106.7068,
            'categories' => ['history', 'geography'],
            'articles' => [
                ['slug' => 'ben-nha-rong-tong-quan', 'title' => 'Bến Nhà Rồng', 'type' => ArticleType::Overview, 'categories' => ['history', 'geography'],
                    'excerpt' => 'Tòa nhà của một hãng tàu Pháp xây năm 1863, nơi Nguyễn Tất Thành lên tàu Amiral Latouche-Tréville ngày 5/6/1911.'],
                ['slug' => 'ben-nha-rong-thuong-cang-sai-gon', 'title' => 'Nhà Rồng và thương cảng Sài Gòn', 'type' => ArticleType::Detail, 'categories' => ['history', 'geography'],
                    'excerpt' => 'Tòa nhà có đôi rồng trên mái từng là trụ sở hãng tàu biển Pháp và đứng giữa thương cảng Sài Gòn suốt hơn một thế kỷ.'],
            ],
        ],
        'thao-cam-vien-sai-gon' => [
            'name' => 'Thảo Cầm Viên Sài Gòn',
            'short_description' => 'Vườn bách thảo lập năm 1864, nay là vườn thú và một trong những mảng xanh lớn nhất trung tâm thành phố.',
            'address' => '02 Nguyễn Bỉnh Khiêm, TP. Hồ Chí Minh',
            'latitude' => 10.7875,
            'longitude' => 106.7053,
            'categories' => ['nature', 'history'],
            'articles' => [
                ['slug' => 'thao-cam-vien-sai-gon-tong-quan', 'title' => 'Thảo Cầm Viên Sài Gòn', 'type' => ArticleType::Overview, 'categories' => ['nature', 'history'],
                    'excerpt' => 'Khởi đầu năm 1864 là một vườn bách thảo để thuần hóa cây trồng, Thảo Cầm Viên nay có khoảng 2.500 cây và hơn 1.300 cá thể động vật.'],
                ['slug' => 'thao-cam-vien-sai-gon-vuon-bach-thao', 'title' => 'Vườn bách thảo và thực vật', 'type' => ArticleType::Detail, 'categories' => ['nature', 'history'],
                    'excerpt' => 'Trước khi nổi tiếng vì vườn thú, Thảo Cầm Viên là một vườn bách thảo, nơi nhà thực vật học Louis Pierre gây dựng một bộ sưu tập cây nhiệt đới lớn.'],
            ],
        ],
    ];

    public function run(): void
    {
        DB::transaction(function () {
            $hcm = Region::where('slug', 'ho-chi-minh')->firstOrFail();
            $categories = Category::pluck('id', 'slug');

            $sourceIds = [];
            foreach (self::SOURCES as $code => $source) {
                $sourceIds[$code] = Source::updateOrCreate(
                    ['url' => $source['url']],
                    [
                        'title' => $source['title'],
                        'source_type' => $source['type'],
                        'publisher' => $source['publisher'],
                        'published_at' => $source['published_at'],
                        'metadata' => ['draft_code' => $code],
                    ],
                )->id;
            }

            foreach (self::PLACES as $placeSlug => $data) {
                $place = Place::withTrashed()->updateOrCreate(
                    ['slug' => $placeSlug],
                    [
                        'region_id' => $hcm->id,
                        'name' => $data['name'],
                        'short_description' => $data['short_description'],
                        'address' => $data['address'],
                        'latitude' => $data['latitude'],
                        'longitude' => $data['longitude'],
                        'status' => PublishStatus::Published,
                        'published_at' => now(),
                        'deleted_at' => null,
                    ],
                );
                $place->categories()->sync($this->categoryIds($categories->all(), $data['categories']));

                foreach ($data['articles'] as $article) {
                    [$content, $cited] = $this->resolveCitations($this->content($article['slug']), $sourceIds);

                    $model = Article::withTrashed()->updateOrCreate(
                        ['slug' => $article['slug']],
                        [
                            'place_id' => $place->id,
                            'title' => $article['title'],
                            'article_type' => $article['type'],
                            'excerpt' => $article['excerpt'],
                            'content' => $content,
                            'status' => PublishStatus::Published,
                            'published_at' => now(),
                            'deleted_at' => null,
                        ],
                    );
                    $model->categories()->sync($this->categoryIds($categories->all(), $article['categories']));
                    $model->sources()->sync($cited);
                }
            }
        });
    }

    /**
     * Replaces draft codes ([@S5], [@S5, tr. 12]) with source ids ([@17], [@17, tr. 12]).
     *
     * @param  array<string, int>  $sourceIds
     * @return array{0: string, 1: list<int>} content and the ids of the cited sources
     */
    public function resolveCitations(string $content, array $sourceIds): array
    {
        $cited = [];
        $resolved = preg_replace_callback(self::CITATION_CODE, function (array $match) use ($sourceIds, &$cited) {
            $id = $sourceIds[$match[1]] ?? throw new RuntimeException("Unknown source code {$match[1]}.");
            $cited[$id] = $id;

            return "[@{$id}{$match[2]}]";
        }, $content);

        return [$resolved, array_values($cited)];
    }

    private function content(string $slug): string
    {
        $path = self::CONTENT_DIR."/{$slug}.md";
        if (! is_file($path)) {
            throw new RuntimeException("Missing content file {$path}.");
        }

        return trim((string) file_get_contents($path))."\n";
    }

    /**
     * @param  array<string, int>  $categories
     * @param  list<string>  $slugs
     * @return list<int>
     */
    private function categoryIds(array $categories, array $slugs): array
    {
        return array_map(
            fn (string $slug) => $categories[$slug] ?? throw new RuntimeException("Unknown category {$slug}."),
            $slugs,
        );
    }
}
