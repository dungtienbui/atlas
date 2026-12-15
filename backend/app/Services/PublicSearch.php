<?php

namespace App\Services;

use App\Enums\PublishStatus;
use App\Models\Article;
use App\Models\Place;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Query\Builder as QueryBuilder;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Keyword search over published places and articles (Work Item 00028).
 *
 * MySQL: FULLTEXT in boolean mode on the indexes created by the migrations
 * (places: name, short_description, address; articles: title, excerpt, content).
 * The `utf8mb4_unicode_ci` collation ignores tone marks, so "ben thanh" matches
 * "Bến Thành". The collation keeps "đ" apart from "d", so every term containing
 * "d" also searches its "đ" spelling ("duong" finds "đường").
 *
 * Other drivers (SQLite in tests and local dev) and queries whose terms are all
 * shorter than InnoDB's minimum token size fall back to LIKE on the title.
 */
class PublicSearch
{
    /** InnoDB default `innodb_ft_min_token_size`. */
    private const MIN_TOKEN_LENGTH = 3;

    private const SNIPPET_LENGTH = 200;

    /** @return LengthAwarePaginator<int, object> */
    public function search(string $q, string $type, int $perPage): LengthAwarePaginator
    {
        $terms = $this->terms($q);
        $useFullText = DB::connection()->getDriverName() === 'mysql'
            && collect($terms)->contains(fn (string $term) => mb_strlen($term) >= self::MIN_TOKEN_LENGTH);

        $parts = [];
        if ($type !== 'article') {
            $parts[] = $this->placeQuery($q, $terms, $useFullText);
        }
        if ($type !== 'place') {
            $parts[] = $this->articleQuery($q, $terms, $useFullText);
        }

        $union = array_shift($parts);
        foreach ($parts as $part) {
            $union->unionAll($part);
        }

        $paginator = DB::query()
            ->fromSub($union, 'results')
            ->orderByDesc('score')
            ->orderBy('title')
            ->orderBy('type')
            ->paginate($perPage);

        $paginator->getCollection()->transform(fn (object $row) => (object) [
            'type' => $row->type,
            'slug' => $row->slug,
            'title' => $row->title,
            'snippet' => $this->snippet($row, $terms),
            'place_slug' => $row->place_slug,
        ]);

        return $paginator;
    }

    /** @param  list<string>  $terms */
    private function placeQuery(string $q, array $terms, bool $useFullText): QueryBuilder
    {
        $query = Place::query()
            ->published()
            ->select([
                DB::raw("'place' as type"),
                'places.slug',
                'places.name as title',
                'places.short_description as excerpt',
                'places.address as body',
                DB::raw('NULL as place_slug'),
            ]);

        return $this->applyMatch($query, ['places.name', 'places.short_description', 'places.address'], 'places.name', $q, $terms, $useFullText);
    }

    /** @param  list<string>  $terms */
    private function articleQuery(string $q, array $terms, bool $useFullText): QueryBuilder
    {
        // Same visibility rule as Article::publiclyVisible(), written as a join so
        // the parent place slug comes with the row.
        $query = Article::query()
            ->join('places', 'places.id', '=', 'articles.place_id')
            ->where('articles.status', PublishStatus::Published)
            ->where('places.status', PublishStatus::Published)
            ->whereNull('places.deleted_at')
            ->select([
                DB::raw("'article' as type"),
                'articles.slug',
                'articles.title',
                'articles.excerpt',
                'articles.content as body',
                'places.slug as place_slug',
            ]);

        return $this->applyMatch($query, ['articles.title', 'articles.excerpt', 'articles.content'], 'articles.title', $q, $terms, $useFullText);
    }

    /**
     * @param  Builder<covariant \Illuminate\Database\Eloquent\Model>  $query
     * @param  list<string>  $columns
     * @param  list<string>  $terms
     */
    private function applyMatch(Builder $query, array $columns, string $titleColumn, string $q, array $terms, bool $useFullText): QueryBuilder
    {
        if ($useFullText) {
            $match = 'MATCH('.implode(', ', $columns).') AGAINST (? IN BOOLEAN MODE)';
            $against = $this->booleanQuery($terms);

            return $query
                ->selectRaw("$match as score", [$against])
                ->whereRaw($match, [$against])
                ->toBase();
        }

        $like = '%'.addcslashes($q, '%_\\').'%';

        return $query
            ->selectRaw('1 as score')
            ->where($titleColumn, 'like', $like)
            ->toBase();
    }

    /**
     * Words of the query without boolean-mode operators.
     *
     * @return list<string>
     */
    private function terms(string $q): array
    {
        $clean = preg_replace('/[^\p{L}\p{N}]+/u', ' ', mb_strtolower($q)) ?? '';

        return array_values(array_unique(array_filter(explode(' ', $clean), fn (string $term) => $term !== '')));
    }

    /**
     * Every term is required and matches as a prefix: "ben thanh" → "+ben* +thanh*".
     * Terms shorter than the minimum token size are not indexed, so they are left out.
     *
     * @param  list<string>  $terms
     */
    private function booleanQuery(array $terms): string
    {
        $parts = [];
        foreach ($terms as $term) {
            if (mb_strlen($term) < self::MIN_TOKEN_LENGTH) {
                continue;
            }
            $parts[] = str_contains($term, 'd')
                ? '+('.$term.'* '.str_replace('d', 'đ', $term).'*)'
                : '+'.$term.'*';
        }

        return implode(' ', $parts);
    }

    /**
     * Plain-text excerpt around the first matched term, else the start of the excerpt.
     *
     * @param  list<string>  $terms
     */
    private function snippet(object $row, array $terms): string
    {
        $excerpt = $this->plainText((string) $row->excerpt);
        $body = $this->plainText((string) $row->body);

        foreach ([$excerpt, $body] as $text) {
            $position = $this->findTerm($text, $terms);
            if ($position !== null) {
                return $this->cutAround($text, $position);
            }
        }

        return Str::limit($excerpt !== '' ? $excerpt : $body, self::SNIPPET_LENGTH, '…');
    }

    /** @param  list<string>  $terms */
    private function findTerm(string $text, array $terms): ?int
    {
        if ($text === '') {
            return null;
        }

        $folded = $this->fold($text);
        foreach ($terms as $term) {
            $position = mb_strpos($folded, $this->fold($term));
            if ($position !== false) {
                return $position;
            }
        }

        return null;
    }

    private function cutAround(string $text, int $position): string
    {
        $length = mb_strlen($text);
        if ($length <= self::SNIPPET_LENGTH) {
            return $text;
        }

        $start = max(0, min($position - 60, $length - self::SNIPPET_LENGTH));
        $snippet = mb_substr($text, $start, self::SNIPPET_LENGTH);

        return ($start > 0 ? '…' : '').trim($snippet).($start + self::SNIPPET_LENGTH < $length ? '…' : '');
    }

    /** Lowercase and strip Vietnamese diacritics, one character for one character. */
    private function fold(string $text): string
    {
        $lower = mb_strtolower($text);
        if (! class_exists(\Normalizer::class)) {
            return Str::ascii($lower);
        }

        $decomposed = \Normalizer::normalize($lower, \Normalizer::FORM_D);
        $stripped = preg_replace('/\p{Mn}+/u', '', $decomposed === false ? $lower : $decomposed) ?? '';

        return str_replace('đ', 'd', $stripped);
    }

    /** Markdown to a single line of plain text (no HTML, links keep their label). */
    private function plainText(string $markdown): string
    {
        $text = preg_replace('/!\[[^\]]*\]\([^)]*\)/u', ' ', $markdown) ?? '';
        $text = preg_replace('/\[@\d+[^\]]*\]/u', '', $text) ?? '';
        $text = preg_replace('/\[([^\]]*)\]\([^)]*\)/u', '$1', $text) ?? '';
        $text = strip_tags($text);
        $text = preg_replace('/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/mu', '', $text) ?? '';
        $text = preg_replace('/[*_`~]+/u', '', $text) ?? '';

        return trim(preg_replace('/\s+/u', ' ', $text) ?? '');
    }
}
