<?php

namespace Tests\Feature;

use Tests\TestCase;

class HealthCheckTest extends TestCase
{
    public function test_health_returns_ok_when_database_is_reachable(): void
    {
        $this->getJson('/api/v1/health')
            ->assertOk()
            ->assertExactJson([
                'data' => [
                    'status' => 'ok',
                    'database' => 'ok',
                ],
            ]);
    }

    public function test_health_returns_503_when_database_is_unreachable(): void
    {
        // Point the default connection at a port where nothing listens.
        config([
            'database.default' => 'mysql',
            'database.connections.mysql.host' => '127.0.0.1',
            'database.connections.mysql.port' => 1,
        ]);

        $this->getJson('/api/v1/health')
            ->assertStatus(503)
            ->assertExactJson(['message' => 'Database unreachable.']);
    }

    public function test_cors_allows_the_configured_frontend_origin(): void
    {
        config(['cors.allowed_origins' => ['http://localhost:5173']]);

        $this->withHeaders(['Origin' => 'http://localhost:5173'])
            ->getJson('/api/v1/health')
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5173');
    }
}
