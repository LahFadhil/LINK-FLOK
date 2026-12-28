package httpapi

import "testing"

func TestValidURL(t *testing.T) {
	ok := []string{"https://floknet.id/paket", "mailto:admin@floknet.id", "tel:+6281181110076"}
	bad := []string{"", "http://floknet.id", "javascript:alert(1)", "data:text/html,x", "https://", "//floknet.id", "https://a@evil.com", "https://floknet.id/a b"}
	for _, u := range ok {
		if !validURL(u) {
			t.Errorf("seharusnya diterima: %q", u)
		}
	}
	for _, u := range bad {
		if validURL(u) {
			t.Errorf("seharusnya ditolak: %q", u)
		}
	}
}

func TestWithWAMessage(t *testing.T) {
	got := withWAMessage("https://wa.me/628123", "Halo Floknet")
	if got != "https://wa.me/628123?text=Halo%20Floknet" {
		t.Errorf("hasil: %s", got)
	}
	for _, keep := range []string{"https://wa.me/628123?text=Hai", "https://floknet.id"} {
		if withWAMessage(keep, "Halo") != keep {
			t.Errorf("tidak boleh diubah: %s", keep)
		}
	}
}

func TestNormalizePhone(t *testing.T) {
	for in, want := range map[string]string{"0811-8111-0076": "6281181110076", "+62 811 8111 0076": "6281181110076"} {
		if got := normalizePhone(in); got != want {
			t.Errorf("%s -> %s, ingin %s", in, got, want)
		}
	}
}

func TestSlugifyDanCSV(t *testing.T) {
	if got := slugify("  Konsultasi Gratis via WhatsApp! "); got != "konsultasi-gratis-via-whatsapp" {
		t.Errorf("slug: %s", got)
	}
	if csvSafe("=1+1") != "'=1+1" || csvSafe("aman") != "aman" {
		t.Error("csvSafe salah")
	}
}
