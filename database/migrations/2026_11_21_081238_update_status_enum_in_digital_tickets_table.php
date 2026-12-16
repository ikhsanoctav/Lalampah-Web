<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement("ALTER TABLE digital_tickets DROP CONSTRAINT IF EXISTS digital_tickets_status_check");
        DB::statement("ALTER TABLE digital_tickets ADD CONSTRAINT digital_tickets_status_check CHECK (status::text = ANY (ARRAY['active'::character varying, 'in_trip'::character varying, 'used'::character varying, 'expired'::character varying]::text[]))");
    }

    public function down(): void
    {
        DB::statement("ALTER TABLE digital_tickets DROP CONSTRAINT IF EXISTS digital_tickets_status_check");
        DB::statement("ALTER TABLE digital_tickets ADD CONSTRAINT digital_tickets_status_check CHECK (status::text = ANY (ARRAY['active'::character varying, 'used'::character varying, 'expired'::character varying]::text[]))");
    }
};
