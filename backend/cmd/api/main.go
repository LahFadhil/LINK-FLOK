// Perintah api menjalankan REST API Link Portal Floknet.id.
package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"
	_ "time/tzdata" // zona Asia/Jakarta tersedia tanpa bergantung pada sistem

	"floknet-link-api/internal/auth"
	"floknet-link-api/internal/db"
	"floknet-link-api/internal/httpapi"
)

func env(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func list(s string) []string {
	out := []string{}
	for _, p := range strings.Split(s, ",") {
		if p = strings.TrimSpace(p); p != "" {
			out = append(out, p)
		}
	}
	return out
}

func main() {
	port := env("PORT", "8081")
	dbURL := env("DATABASE_URL", "postgres://floknet_link:floknet_link_dev@127.0.0.1:5435/floknet_link?sslmode=disable")
	jwtSecret := env("JWT_SECRET", "floknet-link-dev-secret-change-me")
	if jwtSecret == "floknet-link-dev-secret-change-me" {
		log.Println("PERINGATAN: JWT_SECRET masih bawaan. Ganti dengan string acak panjang di produksi.")
	}

	cfg := httpapi.Config{
		JWTSecret:      jwtSecret,
		UploadDir:      env("UPLOAD_DIR", "./uploads"),
		CORSOrigins:    list(env("CORS_ORIGINS", "http://localhost:5174,http://localhost:4174")),
		MediaInDB:      env("MEDIA_STORE", "") == "db",
		ClientIPHeader: env("CLIENT_IP_HEADER", ""),
	}
	// Di hosting publik (REQUIRE_SECURE=true) rahasia bawaan ditolak.
	if env("REQUIRE_SECURE", "") == "true" {
		pass := os.Getenv("ADMIN_PASSWORD")
		if len(jwtSecret) < 32 || jwtSecret == "floknet-link-dev-secret-change-me" {
			log.Fatal("JWT_SECRET wajib diisi string acak minimal 32 karakter.")
		}
		if len(pass) < 10 || pass == "admin123" {
			log.Fatal("ADMIN_PASSWORD wajib diisi minimal 10 karakter.")
		}
	}
	if err := os.MkdirAll(cfg.UploadDir, 0o755); err != nil {
		log.Fatalf("folder upload: %v", err)
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	pool, err := db.Connect(ctx, dbURL)
	if err != nil {
		log.Fatalf("database: %v", err)
	}
	defer pool.Close()
	if err := db.Migrate(ctx, pool); err != nil {
		log.Fatalf("migrasi: %v", err)
	}
	hash, err := auth.HashPassword(env("ADMIN_PASSWORD", "admin123"))
	if err != nil {
		log.Fatalf("hash password: %v", err)
	}
	if err := db.SeedAdmin(ctx, pool, env("ADMIN_USERNAME", "admin"), env("ADMIN_EMAIL", "admin@floknet.id"), hash); err != nil {
		log.Fatalf("seed admin: %v", err)
	}
	log.Println("migrasi & seed selesai")

	srv := &http.Server{
		Addr:              ":" + port,
		Handler:           httpapi.New(pool, cfg).Handler(),
		ReadHeaderTimeout: 10 * time.Second,
	}
	go func() {
		log.Printf("API berjalan di port %s", port)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("server: %v", err)
		}
	}()

	<-ctx.Done()
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	_ = srv.Shutdown(shutdownCtx)
}
