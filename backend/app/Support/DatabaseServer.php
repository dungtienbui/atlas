<?php

namespace App\Support;

use Illuminate\Database\Connection;
use Illuminate\Support\Facades\DB;

/**
 * Which MySQL-compatible server the app is talking to.
 *
 * TiDB (e.g. TiDB Cloud Starter) speaks the MySQL protocol and uses Laravel's
 * `mysql` driver, but has no InnoDB FULLTEXT indexes or MATCH ... AGAINST.
 * It reports a server version like "8.0.11-TiDB-v8.5.1".
 */
class DatabaseServer
{
    /** True when the connection uses the mysql driver and InnoDB FULLTEXT is available. */
    public static function supportsInnoDbFullText(?Connection $connection = null): bool
    {
        $connection ??= DB::connection();

        return $connection->getDriverName() === 'mysql' && ! self::isTiDb($connection);
    }

    public static function isTiDb(?Connection $connection = null): bool
    {
        $connection ??= DB::connection();

        return $connection->getDriverName() === 'mysql'
            && str_contains($connection->getServerVersion(), 'TiDB');
    }
}
