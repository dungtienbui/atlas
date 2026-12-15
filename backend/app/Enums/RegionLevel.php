<?php

namespace App\Enums;

enum RegionLevel: string
{
    case Country = 'country';
    case Province = 'province';
    case District = 'district';
}
