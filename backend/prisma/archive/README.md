# Archived PostgreSQL migration

`postgresql-20261115120000_init/migration.sql` is the original PostgreSQL
initial migration from Stage 3.

It is kept only as a backup of the pre-MySQL work and **must not be applied to
the MySQL database**. Prisma only reads the `prisma/migrations/` directory, so
files under `prisma/archive/` are ignored by `prisma migrate deploy`.

The active MySQL baseline lives in `prisma/migrations/`.
