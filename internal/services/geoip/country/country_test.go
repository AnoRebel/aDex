package country

import (
	"net/netip"
	"testing"
)

func TestLookup(t *testing.T) {
	if _, err := load(); err != nil {
		t.Fatal(err)
	}
	for ip, want := range map[string]string{
		"193.0.6.139":        "NL", // RIPE NCC
		"202.12.29.205":      "AU", // APNIC
		"41.59.1.1":          "TZ",
		"2001:67c:2e8:22::1": "NL",
		"::ffff:193.0.6.139": "NL",
		"127.0.0.1":          "",
		"10.1.2.3":           "",
		"192.168.1.1":        "",
		"169.254.1.1":        "",
		"fe80::1":            "",
		"fd00::1":            "",
		"0.0.0.0":            "",
		"255.255.255.255":    "",
	} {
		place, ok := Lookup(netip.MustParseAddr(ip))
		if place.Code != want || ok != (want != "") {
			t.Errorf("Lookup(%s) = %q, %v; want %q", ip, place.Code, ok, want)
		}
	}
	nl, _ := Lookup(netip.MustParseAddr("193.0.6.139"))
	if nl.Latitude < 50 || nl.Latitude > 54 || nl.Longitude < 3 || nl.Longitude > 8 {
		t.Errorf("Netherlands placed at %v, %v", nl.Latitude, nl.Longitude)
	}
}

func TestDecodeRejectsDamage(t *testing.T) {
	if _, err := decode(packed[:len(packed)/2]); err == nil {
		t.Error("accepted a truncated table")
	}
}
