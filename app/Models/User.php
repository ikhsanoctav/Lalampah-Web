<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

#[Fillable(['name', 'username', 'nip', 'headunit_pin', 'nik', 'email', 'phone', 'role', 'gender', 'birth_date', 'birth_place', 'main_region', 'sim_number', 'duty_shift', 'passenger_category', 'status', 'operator_name', 'assigned_stop_name', 'avatar_url', 'password'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function digitalTickets(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(DigitalTicket::class);
    }

    public function assignedBus(): \Illuminate\Database\Eloquent\Relations\HasOne
    {
        return $this->hasOne(Bus::class, 'driver_id');
    }
}
