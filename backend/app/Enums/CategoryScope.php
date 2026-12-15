<?php

namespace App\Enums;

/**
 * Which entities a category may classify (categories.applies_to).
 */
enum CategoryScope: string
{
    case Place = 'place';
    case Article = 'article';
    case Both = 'both';
}
