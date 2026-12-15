<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\PublishStatus;
use App\Http\Controllers\Concerns\RespondsWithPagination;
use App\Http\Controllers\Controller;
use App\Http\Requests\V1\Admin\AdminListRequest;
use App\Http\Requests\V1\Admin\MediaMetadataRequest;
use App\Http\Requests\V1\Admin\MediaUploadRequest;
use App\Http\Resources\V1\Admin\AdminMediaResource;
use App\Models\Article;
use App\Models\Media;
use App\Models\Place;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

/**
 * CMS image upload and metadata. Contract: docs/api/openapi.yaml (tag: Admin Media).
 */
class MediaController extends Controller
{
    use RespondsWithPagination;

    private const DISK = 'public';

    /** GET /api/v1/admin/media — newest first. */
    public function index(AdminListRequest $request): JsonResponse
    {
        $media = Media::query()->orderByDesc('id')->paginate($request->perPage());

        return $this->paginated($request, $media, AdminMediaResource::class);
    }

    /** POST /api/v1/admin/media — JPEG, PNG or WebP up to 5 MB, MIME type read from the content. */
    public function store(MediaUploadRequest $request): JsonResponse
    {
        $file = $request->file('file');
        $mime = (string) $file->getMimeType();
        $size = @getimagesize($file->getRealPath());

        // finfo accepted the type; getimagesize also has to decode the header.
        if ($size === false || ! in_array($size['mime'], MediaUploadRequest::MIME_TYPES, true)) {
            throw ValidationException::withMessages(['file' => ['The file is not a valid image.']]);
        }

        $path = $file->store('media', self::DISK);
        if ($path === false) {
            abort(500, 'The file could not be stored.');
        }

        $media = Media::create([
            ...collect($request->validated())->except('file')->all(),
            'disk' => self::DISK,
            'path' => $path,
            'original_name' => mb_substr($file->getClientOriginalName(), 0, 255),
            'mime_type' => $mime,
            'size' => $file->getSize(),
            'width' => $size[0],
            'height' => $size[1],
            'uploaded_by' => $request->user()?->id,
        ]);

        return (new AdminMediaResource($media))->response()->setStatusCode(201);
    }

    /** PUT /api/v1/admin/media/{id} — only the fields sent are changed. */
    public function update(MediaMetadataRequest $request, int $id): AdminMediaResource
    {
        $media = Media::findOrFail($id);
        $media->fill($request->validated());

        // Published content needs credit + license on every image (Content Model 1.0, §7).
        $unlicensed = trim((string) $media->credit) === '' || trim((string) $media->license) === '';
        if ($unlicensed && $this->usedByPublishedContent($media)) {
            throw ValidationException::withMessages([
                'license' => ['This image is used by published content and needs a credit and a license.'],
            ]);
        }

        $media->save();

        return new AdminMediaResource($media);
    }

    /** DELETE /api/v1/admin/media/{id} — blocked while referenced. */
    public function destroy(int $id): Response|JsonResponse
    {
        $media = Media::findOrFail($id);

        $inUse = Place::withTrashed()->where('cover_media_id', $media->id)->exists()
            || Article::withTrashed()->where('cover_media_id', $media->id)->exists()
            || DB::table('article_media')->where('media_id', $media->id)->exists();

        if ($inUse) {
            return response()->json(['message' => 'This media is still in use.'], 409);
        }

        $media->delete();
        Storage::disk($media->disk)->delete($media->path);

        return response()->noContent();
    }

    private function usedByPublishedContent(Media $media): bool
    {
        return Place::where('status', PublishStatus::Published)->where('cover_media_id', $media->id)->exists()
            || Article::where('status', PublishStatus::Published)
                ->where(fn ($query) => $query
                    ->where('cover_media_id', $media->id)
                    ->orWhereHas('media', fn ($q) => $q->whereKey($media->id)))
                ->exists();
    }
}
