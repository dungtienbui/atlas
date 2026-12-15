<?php

namespace Tests\Feature\Api\Admin;

use App\Models\Article;
use App\Models\Media;
use App\Models\Place;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminMediaTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('public');
        Sanctum::actingAs(User::factory()->create());
    }

    private function png(string $name = 'photo.png'): UploadedFile
    {
        // 1x1 PNG.
        $bytes = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=');

        return UploadedFile::fake()->createWithContent($name, $bytes);
    }

    public function test_uploads_image_and_reads_dimensions(): void
    {
        $response = $this->post('/api/v1/admin/media', [
            'file' => $this->png(),
            'credit' => 'Tác giả',
            'license' => 'CC BY 4.0',
        ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('data.mime_type', 'image/png')
            ->assertJsonPath('data.width', 1)
            ->assertJsonPath('data.credit', 'Tác giả');

        $media = Media::findOrFail($response->json('data.id'));
        Storage::disk('public')->assertExists($media->path);
    }

    public function test_rejects_file_whose_content_is_not_an_image(): void
    {
        $fake = UploadedFile::fake()->createWithContent('evil.jpg', '<?php echo "hi";');

        $this->post('/api/v1/admin/media', ['file' => $fake], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('file');
    }

    public function test_rejects_file_over_5_mb(): void
    {
        $big = UploadedFile::fake()->create('big.jpg', 6000, 'image/jpeg');

        $this->post('/api/v1/admin/media', ['file' => $big], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('file');
    }

    public function test_updates_metadata(): void
    {
        $media = Media::factory()->unlicensed()->create();

        $this->putJson("/api/v1/admin/media/{$media->id}", ['credit' => 'A', 'license' => 'CC0'])
            ->assertOk()
            ->assertJsonPath('data.license', 'CC0');
    }

    public function test_cannot_remove_license_from_media_used_by_published_content(): void
    {
        $media = Media::factory()->create();
        Place::factory()->published()->create(['cover_media_id' => $media->id]);

        $this->putJson("/api/v1/admin/media/{$media->id}", ['license' => null])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('license');
    }

    public function test_delete_is_blocked_while_in_use(): void
    {
        $cover = Media::factory()->create();
        Place::factory()->create(['cover_media_id' => $cover->id]);
        $attached = Media::factory()->create();
        Article::factory()->create()->media()->attach($attached);

        $this->deleteJson("/api/v1/admin/media/{$cover->id}")->assertConflict();
        $this->deleteJson("/api/v1/admin/media/{$attached->id}")->assertConflict();

        $free = Media::factory()->create();
        Storage::disk('public')->put($free->path, 'x');
        $this->deleteJson("/api/v1/admin/media/{$free->id}")->assertNoContent();
        Storage::disk('public')->assertMissing($free->path);
    }
}
