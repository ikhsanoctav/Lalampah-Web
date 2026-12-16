<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Bus extends Model
{
    use HasFactory;

    protected $fillable = [
        'transit_route_id',
        'plate_number',
        'operator_name',
        'driver_name',
        'driver_id',
        'status',
        'kir_expiry_date',
        'current_lat',
        'current_lng',
        'capacity',
        'current_passengers',
        'sos_triggered_at',
        'sos_reason',
    ];

    protected $casts = [
        'kir_expiry_date' => 'date:Y-m-d',
        'sos_triggered_at' => 'datetime',
    ];

    protected $appends = [
        'payment_qr_code',
    ];

    public function getPaymentQrCodeAttribute(): string
    {
        $route = $this->relationLoaded('route') ? $this->route : ($this->transit_route_id ? TransitRoute::find($this->transit_route_id) : null);
        $fare = $route?->fare ?? 5000;
        $routeCode = $route?->code ?? 'TMB-01';
        $origin = $route?->origin ?: 'Terminal Keberangkatan';
        $destination = $route?->destination ?: 'Terminal Tujuan';
        return "LALAMPAH-BUS:{$this->id}:{$this->plate_number}:{$routeCode}:{$origin}:{$destination}:{$fare}";
    }

    public function driver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'driver_id');
    }

    public function route(): BelongsTo
    {
        return $this->belongsTo(TransitRoute::class, 'transit_route_id');
    }

    public function tickets(): HasMany
    {
        return $this->hasMany(DigitalTicket::class, 'bus_id');
    }
}

