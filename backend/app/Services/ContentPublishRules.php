<?php

namespace App\Services;

use App\Enums\ArticleMediaRole;
use App\Models\Article;
use App\Models\Media;
use App\Models\Place;
use Illuminate\Validation\ValidationException;

/**
 * Conditions for publishing content (Content Model Specification 1.0, §4;
 * docs/api/openapi.yaml adminPublishPlace / adminPublishArticle). They are
 * also checked when an already published item is updated, so a published
 * item cannot be edited into a state that could not have been published.
 */
class ContentPublishRules
{
    /** Inline image reference `media:{id}` in Markdown image syntax. */
    private const MEDIA_REFERENCE = '/!\[[^\]]*\]\(\s*media:(\d+)\s*(?:"[^"]*")?\s*\)/';

    /** Citation `[@{id}]` or `[@{id}, locator]`; same pattern as Article::sourcesInCitationOrder(). */
    private const CITATION = '/\[@(\d+)(?:\s*,[^\]]*)?\]/';

    /**
     * @throws ValidationException
     */
    public function assertPlaceCanPublish(Place $place): void
    {
        $errors = [];

        if ($place->region_id === null || ! $place->region()->exists()) {
            $errors['region_id'][] = 'A published place needs a region.';
        }

        if (trim((string) $place->short_description) === '') {
            $errors['short_description'][] = 'A published place needs a short description.';
        }

        $lat = $place->latitude;
        $lng = $place->longitude;
        if (! is_numeric($lat) || ! is_numeric($lng) || abs((float) $lat) > 90 || abs((float) $lng) > 180) {
            $errors['latitude'][] = 'A published place needs valid coordinates.';
        }

        $cover = $place->coverMedia;
        if ($cover !== null && ! $this->isLicensed($cover)) {
            $errors['cover_media_id'][] = 'The cover image needs a credit and a license.';
        }

        $this->throwIfAny($errors);
    }

    /**
     * @throws ValidationException
     */
    public function assertArticleCanPublish(Article $article): void
    {
        $article->loadMissing(['place', 'coverMedia', 'sources', 'media']);
        $errors = [];

        if ($article->place === null) {
            $errors['place_id'][] = 'The article needs a place that is not deleted.';
        }

        if (trim((string) $article->excerpt) === '') {
            $errors['excerpt'][] = 'A published article needs an excerpt.';
        }

        $content = (string) $article->content;
        if (trim($content) === '') {
            $errors['content'][] = 'A published article needs content.';
        }

        if ($article->sources->isEmpty()) {
            $errors['source_ids'][] = 'A published article needs at least one source.';
        }

        if ($article->coverMedia !== null && ! $this->isLicensed($article->coverMedia)) {
            $errors['cover_media_id'][] = 'The cover image needs a credit and a license.';
        }

        foreach ($article->media as $media) {
            if (! $this->isLicensed($media)) {
                $errors['media'][] = "Media {$media->id} needs a credit and a license.";
            }
        }

        // D3: every media:{id} reference points to media attached with role inline.
        $inlineIds = $article->media
            ->filter(fn (Media $media) => $media->pivot->role === ArticleMediaRole::Inline)
            ->pluck('id')
            ->all();
        preg_match_all(self::MEDIA_REFERENCE, $content, $mediaMatches);
        foreach (array_unique(array_map('intval', $mediaMatches[1])) as $id) {
            if (! in_array($id, $inlineIds, true)) {
                $errors['content'][] = "Image media:{$id} is not attached to the article as an inline image.";
            }
        }

        // D2: every [@id] citation references one of the article's sources.
        $sourceIds = $article->sources->pluck('id')->all();
        preg_match_all(self::CITATION, $content, $citationMatches);
        foreach (array_unique(array_map('intval', $citationMatches[1])) as $id) {
            if (! in_array($id, $sourceIds, true)) {
                $errors['content'][] = "Citation [@{$id}] does not match any source of the article.";
            }
        }

        $this->throwIfAny($errors);
    }

    private function isLicensed(Media $media): bool
    {
        return trim((string) $media->credit) !== '' && trim((string) $media->license) !== '';
    }

    /**
     * @param  array<string, list<string>>  $errors
     *
     * @throws ValidationException
     */
    private function throwIfAny(array $errors): void
    {
        if ($errors !== []) {
            throw ValidationException::withMessages($errors);
        }
    }
}
