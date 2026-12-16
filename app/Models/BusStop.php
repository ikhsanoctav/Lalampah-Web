<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BusStop extends Model
{
    use HasFactory;

    protected $fillable = [
        'transit_route_id',
        'name',
        'latitude',
        'longitude',
        'sequence_order',
        'has_shelter',
    ];

    protected $appends = [
        'lat',
        'lng',
    ];

    public function getLatAttribute(): ?float
    {
        return $this->latitude !== null ? (float) $this->latitude : null;
    }

    public function getLngAttribute(): ?float
    {
        return $this->longitude !== null ? (float) $this->longitude : null;
    }

    public function route(): BelongsTo
    {
        return $this->belongsTo(TransitRoute::class, 'transit_route_id');
    }
}

