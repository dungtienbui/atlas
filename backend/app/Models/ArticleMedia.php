<?php

namespace App\Models;

use App\Enums\ArticleMediaRole;
use Illuminate\Database\Eloquent\Relations\Pivot;

/**
 * Pivot row of article_media: role, position and caption of a media item in an article.
 */
class ArticleMedia extends Pivot
{
    protected $table = 'article_media';

    protected function casts(): array
    {
        return [
            'role' => ArticleMediaRole::class,
            'position' => 'integer',
        ];
    }
}
