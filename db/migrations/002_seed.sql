-- Isi awal. Hanya dijalankan sekali (saat profil belum ada) agar data yang dihapus admin tidak muncul lagi.
DO $$
DECLARE
    hubungi BIGINT;
    layanan BIGINT;
    medsos  BIGINT;
    info    BIGINT;
BEGIN
    IF EXISTS (SELECT 1 FROM profile) THEN
        RETURN;
    END IF;

    INSERT INTO profile (id, name, bio, logo, whatsapp, wa_message)
    VALUES (1, 'Floknet', 'Mitra teknologi untuk sekolah digital', '/logo.png', '6281181110076',
            'Halo Floknet, saya ingin berkonsultasi.');

    INSERT INTO link_groups (name, sort_order) VALUES ('Hubungi Kami', 1) RETURNING id INTO hubungi;
    INSERT INTO link_groups (name, sort_order) VALUES ('Layanan dan Produk', 2) RETURNING id INTO layanan;
    INSERT INTO link_groups (name, sort_order) VALUES ('Media Sosial', 3) RETURNING id INTO medsos;
    INSERT INTO link_groups (name, sort_order) VALUES ('Informasi', 4) RETURNING id INTO info;

    INSERT INTO links (group_id, slug, title, subtitle, url, icon, is_featured, is_published, sort_order) VALUES
        (hubungi, 'konsultasi-whatsapp', 'Konsultasi Gratis via WhatsApp', 'Balasan pada jam kerja', 'https://wa.me/6281181110076', 'whatsapp', true, true, 1),
        (hubungi, 'email', 'Kirim email ke Floknet', 'admin@floknet.id', 'mailto:admin@floknet.id', 'mail', false, true, 2),
        (layanan, 'paket-layanan', 'Lihat paket layanan sekolah', 'Internet dan aplikasi sekolah', 'https://floknet.id/paket', 'monitor', false, true, 3),
        (medsos, 'instagram', 'Instagram Floknet', '', 'https://instagram.com/', 'instagram', false, false, 4),
        (medsos, 'youtube', 'YouTube Floknet', '', 'https://youtube.com/', 'youtube', false, false, 5),
        (info, 'website', 'Kunjungi website floknet.id', 'Profil perusahaan', 'https://floknet.id', 'globe', false, true, 6);

    -- Akun sosial dibuat nonaktif: isi URL resmi lewat admin lalu aktifkan.
    INSERT INTO socials (platform, url, sort_order, is_published) VALUES
        ('instagram', 'https://instagram.com/', 1, false),
        ('youtube', 'https://youtube.com/', 2, false),
        ('pinterest', 'https://pinterest.com/', 3, false);
END $$;
