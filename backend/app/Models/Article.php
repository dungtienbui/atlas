<?php

namespace App\Models;

use App\Enums\ArticleType;
use App\Enums\PublishStatus;
use Database\Factories\ArticleFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Collection;

class Article extends Model
{
    /** @use HasFactory<ArticleFactory> */
    use HasFactory, SoftDeletes;

    /**
     * overview_place_id is a generated column and is never written by the app.
     */
    protected $fillable = [
        'place_id',
        'cover_media_id',
        'title',
        'slug',
        'article_type',
        'excerpt',
        'content',
        'status',
        'published_at',
        'created_by',
        'updated_by',
    ];

    protected $attributes = [
        'status' => 'draft',
    ];

    protected function casts(): array
    {
        return [
            'article_type' => ArticleType::class,
            'status' => PublishStatus::class,
            'published_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Place, $this> */
    public function place(): BelongsTo
    {
        return $this->belongsTo(Place::class);
    }

    /** @return BelongsTo<Media, $this> */
    public function coverMedia(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'cover_media_id');
    }

    /** @return BelongsToMany<Category, $this> */
    public function categories(): BelongsToMany
    {
        return $this->belongsToMany(Category::class);
    }

    /** @return BelongsToMany<Source, $this> */
    public function sources(): BelongsToMany
    {
        return $this->belongsToMany(Source::class);
    }

    /** @return BelongsToMany<Media, $this> */
    public function media(): BelongsToMany
    {
        return $this->belongsToMany(Media::class, 'article_media')
            ->using(ArticleMedia::class)
            ->withPivot(['role', 'position', 'caption'])
            ->orderByPivot('position');
    }

    /** @return BelongsTo<User, $this> */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /** @return BelongsTo<User, $this> */
    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    /**
     * Articles visible in the public API: the article and its place are both
     * published and not soft-deleted (Content Model Specification 1.0, D1).
     *
     * @param  Builder<Article>  $query
     */
    public function scopePubliclyVisible(Builder $query): void
    {
        $query->where('status', PublishStatus::Published)
            ->whereHas('place', fn (Builder $place) => $place->published());
    }

    /**
     * Sources in citation order: sources cited in the content, ordered by their
     * first citation marker ("[@" + source id), then uncited sources by title
     * (Content Model Specification 1.0, D2).
     *
     * @return Collection<int, Source>
     */
    public function sourcesInCitationOrder(): Collection
    {
        preg_match_all('/\[@(\d+)(?:\s*,[^\]]*)?\]/', (string) $this->content, $matches);
        $citationRank = array_flip(array_values(array_unique(array_map('intval', $matches[1]))));

        [$cited, $uncited] = $this->sources->partition(
            fn (Source $source) => isset($citationRank[$source->id]),
        );

        return $cited->sortBy(fn (Source $source) => $citationRank[$source->id])
            ->concat($uncited->sortBy('title', SORT_NATURAL | SORT_FLAG_CASE))
            ->values();
    }
}
