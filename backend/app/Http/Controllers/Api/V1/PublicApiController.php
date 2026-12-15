<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Concerns\RespondsWithPagination;
use App\Http\Controllers\Controller;

/**
 * Shared helpers for the public read-only API.
 */
abstract class PublicApiController extends Controller
{
    use RespondsWithPagination;
}
