<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\ArticleMediaRole;
use App\Enums\ArticleType;
use App\Enums\PublishStatus;
use App\Http\Controllers\Concerns\RespondsWithPagination;
use App\Http\Controllers\Controller;
use App\Http\Requests\V1\Admin\AdminListRequest;
use App\Http\Requests\V1\Admin\ArticleRequest;
use App\Http\Resources\V1\Admin\AdminArticleResource;
use App\Models\Article;
use App\Services\ContentPublishRules;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * CMS management of articles (FR06, AC07). Contract: docs/api/openapi.yaml (tag: Admin Articles).
 * Articles are always created as draft; status changes only via publish/unpublish.
 */
class ArticleController extends Controller
{
    use RespondsWithPagination;

    private const RELATIONS = ['categories:id', 'sources:id', 'media'];

    private const PIVOT_FIELDS = ['category_ids', 'source_ids', 'media'];

    public function __construct(private readonly ContentPublishRules $rules) {}

    /** GET /api/v1/admin/articles */
    public function index(AdminListRequest $request): JsonResponse
    {
        $query = Article::query()->with(self::RELATIONS);

        if ($placeId = $request->validated('place_id')) {
            $query->where('place_id', $placeId);
        }

        if ($type = $request->validated('type')) {
            $query->where('article_type', $type);
        }

        if ($status = $request->validated('status')) {
            $query->where('status', $status);
        }

        if ($pattern = $request->likePattern()) {
            $query->where('title', 'like', $pattern);
        }

        $articles = $query->orderByDesc('updated_at')->orderByDesc('id')->paginate($request->perPage());

        return $this->paginated($request, $articles, AdminArticleResource::class);
    }

    /** POST /api/v1/admin/articles */
    public function store(ArticleRequest $request): JsonResponse
    {
        $data = $request->validated();
        $this->assertSingleOverview($data, null);

        $article = DB::transaction(function () use ($request, $data) {
            $userId = $request->user()?->id;
            $article = Article::create([
                ...Arr::except($data, self::PIVOT_FIELDS),
                'status' => PublishStatus::Draft,
                'created_by' => $userId,
                'updated_by' => $userId,
            ]);
            $this->syncRelations($article, $data);

            return $article;
        });

        return (new AdminArticleResource($article->load(self::RELATIONS)))->response()->setStatusCode(201);
    }

    /** GET /api/v1/admin/articles/{id} — any status, used for the CMS preview. */
    public function show(int $id): AdminArticleResource
    {
        return new AdminArticleResource(Article::with(self::RELATIONS)->findOrFail($id));
    }

    /** PUT /api/v1/admin/articles/{id} */
    public function update(ArticleRequest $request, int $id): AdminArticleResource
    {
        $article = Article::findOrFail($id);
        $data = $request->validated();
        $this->assertSingleOverview($data, $article->id);

        DB::transaction(function () use ($request, $article, $data) {
            $article->update([
                ...Arr::except($data, self::PIVOT_FIELDS),
                'updated_by' => $request->user()?->id,
            ]);
            $this->syncRelations($article, $data);

            // Edits to a published article take effect immediately (Content Model 1.0, §4),
            // so they must keep it publishable; the transaction rolls back otherwise.
            if ($article->status === PublishStatus::Published) {
                $this->rules->assertArticleCanPublish($article->refresh());
            }
        });

        return new AdminArticleResource($article->refresh()->load(self::RELATIONS));
    }

    /** DELETE /api/v1/admin/articles/{id} — soft delete; pivot rows are detached in the same transaction. */
    public function destroy(int $id): Response
    {
        $article = Article::findOrFail($id);

        DB::transaction(function () use ($article) {
            $article->categories()->detach();
            $article->sources()->detach();
            $article->media()->detach();
            $article->delete();
        });

        return response()->noContent();
    }

    /** POST /api/v1/admin/articles/{id}/publish */
    public function publish(int $id): AdminArticleResource
    {
        $article = Article::findOrFail($id);
        $this->rules->assertArticleCanPublish($article);

        $article->update([
            'status' => PublishStatus::Published,
            'published_at' => $article->published_at ?? now(),
            'updated_by' => request()->user()?->id,
        ]);

        return new AdminArticleResource($article->load(self::RELATIONS));
    }

    /** POST /api/v1/admin/articles/{id}/unpublish */
    public function unpublish(int $id): AdminArticleResource
    {
        $article = Article::findOrFail($id);
        $article->update([
            'status' => PublishStatus::Draft,
            'updated_by' => request()->user()?->id,
        ]);

        return new AdminArticleResource($article->load(self::RELATIONS));
    }

    /**
     * One live overview per place: a clear 422 before the unique index on
     * overview_place_id would reject the write.
     *
     * @param  array<string, mixed>  $data
     */
    private function assertSingleOverview(array $data, ?int $ignoreId): void
    {
        if ($data['article_type'] !== ArticleType::Overview->value) {
            return;
        }

        $exists = Article::query()
            ->where('place_id', $data['place_id'])
            ->where('article_type', ArticleType::Overview)
            ->when($ignoreId, fn ($query) => $query->whereKeyNot($ignoreId))
            ->exists();

        if ($exists) {
            throw ValidationException::withMessages([
                'article_type' => ['This place already has an overview.'],
            ]);
        }
    }

    /**
     * Fields that are left out keep their current value; `media` replaces the full set.
     *
     * @param  array<string, mixed>  $data
     */
    private function syncRelations(Article $article, array $data): void
    {
        if (array_key_exists('category_ids', $data)) {
            $article->categories()->sync($data['category_ids']);
        }

        if (array_key_exists('source_ids', $data)) {
            $article->sources()->sync($data['source_ids']);
        }

        if (array_key_exists('media', $data)) {
            $article->media()->sync(collect($data['media'])->mapWithKeys(fn (array $item) => [
                $item['media_id'] => [
                    'role' => $item['role'] ?? ArticleMediaRole::Gallery->value,
                    'position' => $item['position'] ?? 0,
                    'caption' => $item['caption'] ?? null,
                ],
            ])->all());
        }
    }
}
