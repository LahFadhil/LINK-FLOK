package db

import (
	"context"
	"embed"
	"fmt"
	"io/fs"
	"sort"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

//go:embed migrations/*.sql
var migrations embed.FS

// Connect membuka pool koneksi dan menunggu database siap (retry).
func Connect(ctx context.Context, url string) (*pgxpool.Pool, error) {
	cfg, err := pgxpool.ParseConfig(url)
	if err != nil {
		return nil, fmt.Errorf("DATABASE_URL tidak valid: %w", err)
	}
	// Semua waktu dibaca dan ditulis dalam zona Asia/Jakarta.
	cfg.ConnConfig.RuntimeParams["timezone"] = "Asia/Jakarta"

	var lastErr error
	for attempt := 0; attempt < 30; attempt++ {
		pool, err := pgxpool.NewWithConfig(ctx, cfg)
		if err == nil {
			pingCtx, cancel := context.WithTimeout(ctx, 3*time.Second)
			err = pool.Ping(pingCtx)
			cancel()
			if err == nil {
				return pool, nil
			}
			pool.Close()
		}
		lastErr = err
		select {
		case <-ctx.Done():
			return nil, ctx.Err()
		case <-time.After(time.Second):
		}
	}
	return nil, fmt.Errorf("gagal terhubung ke database: %w", lastErr)
}

// Migrate menjalankan semua file SQL di folder migrations secara berurutan.
// Tidak ada tabel versi migrasi, jadi setiap file wajib idempoten.
func Migrate(ctx context.Context, pool *pgxpool.Pool) error {
	entries, err := fs.ReadDir(migrations, "migrations")
	if err != nil {
		return err
	}
	names := make([]string, 0, len(entries))
	for _, e := range entries {
		if !e.IsDir() {
			names = append(names, e.Name())
		}
	}
	sort.Strings(names)
	for _, name := range names {
		sqlBytes, err := migrations.ReadFile("migrations/" + name)
		if err != nil {
			return err
		}
		if _, err := pool.Exec(ctx, string(sqlBytes)); err != nil {
			return fmt.Errorf("migrasi %s gagal: %w", name, err)
		}
	}
	return nil
}

// SeedAdmin membuat akun Super Admin awal bila username belum ada.
// Password yang sudah diganti lewat panel admin tidak akan ditimpa.
func SeedAdmin(ctx context.Context, pool *pgxpool.Pool, username, email, hash string) error {
	_, err := pool.Exec(ctx,
		`INSERT INTO admin_users (username, email, password_hash, role) VALUES ($1, $2, $3, 'super_admin')
		 ON CONFLICT DO NOTHING`,
		username, email, hash,
	)
	return err
}
