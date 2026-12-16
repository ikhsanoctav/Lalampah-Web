<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CampaignBanner extends Model
{
    use HasFactory;

    protected $fillable = [
        'placement',
        'badge_text',
        'tag',
        'title',
        'description',
        'target_route_code',
        'bg_color_start',
        'bg_color_end',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }
}
