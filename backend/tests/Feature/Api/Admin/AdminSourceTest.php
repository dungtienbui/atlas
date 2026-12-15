<?php

namespace Tests\Feature\Api\Admin;

use App\Models\Article;
use App\Models\Source;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminSourceTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Sanctum::actingAs(User::factory()->create());
    }

    public function test_crud_source(): void
    {
        $id = $this->postJson('/api/v1/admin/sources', [
            'title' => 'Giới thiệu Dinh Độc Lập', 'source_type' => 'website', 'url' => 'https://example.org', 'published_at' => '2020-01-02',
        ])->assertCreated()->assertJsonPath('data.published_at', '2020-01-02')->json('data.id');

        $this->getJson('/api/v1/admin/sources?q=dinh')->assertOk()->assertJsonPath('data.0.id', $id);

        $this->putJson("/api/v1/admin/sources/{$id}", ['title' => 'Sách', 'source_type' => 'book'])
            ->assertOk()
            ->assertJsonPath('data.source_type', 'book');

        $this->deleteJson("/api/v1/admin/sources/{$id}")->assertNoContent();
    }

    public function test_website_needs_url(): void
    {
        $this->postJson('/api/v1/admin/sources', ['title' => 'X', 'source_type' => 'website'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('url');
    }

    public function test_delete_is_blocked_while_attached(): void
    {
        $source = Source::factory()->create();
        Article::factory()->create()->sources()->attach($source);

        $this->deleteJson("/api/v1/admin/sources/{$source->id}")->assertConflict();
    }
}
