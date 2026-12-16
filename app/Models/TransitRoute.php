<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TransitRoute extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'name',
        'origin',
        'destination',
        'fare',
        'color_hex',
        'operating_hours',
        'service_type',
        'is_active',
    ];

    public function stops(): HasMany
    {
        return $this->hasMany(BusStop::class)->orderBy('sequence_order');
    }

    public function buses(): HasMany
    {
        return $this->hasMany(Bus::class);
    }

    public function tickets(): HasMany
    {
        return $this->hasMany(DigitalTicket::class);
    }
}

