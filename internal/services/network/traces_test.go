package network

import "testing"

func TestGroupTraces(t *testing.T) {
	got := groupTraces([]string{
		"202.12.29.205:443", "193.0.6.139:443", "193.0.6.139:80", "[2001:67c:2e8:22::1]:443",
		"192.168.1.10:22", "[fe80::1%eth0]:5353", "not an address",
	})
	if len(got) != 2 || got[0].Country != "NL" || got[0].Count != 3 || got[1].Country != "AU" || got[1].Count != 1 {
		t.Fatalf("groupTraces = %+v", got)
	}
	if len(got[0].Addresses) != 2 || got[0].Addresses[0] != "193.0.6.139" {
		t.Fatalf("addresses = %v", got[0].Addresses)
	}
}
