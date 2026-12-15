<?php

namespace App\Enums;

enum SourceType: string
{
    case Website = 'website';
    case Book = 'book';
    case Article = 'article';
    case Journal = 'journal';
    case Other = 'other';
}
