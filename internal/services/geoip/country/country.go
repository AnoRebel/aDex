// Package country finds the country of an IP address without a network request.
//
// countries.bin.gz is built by scripts/build-country-table.py. It is unpacked
// on the first lookup, so it costs no memory while nothing asks.
package country

import (
	"bytes"
	"compress/gzip"
	_ "embed"
	"encoding/binary"
	"fmt"
	"io"
	"math"
	"net/netip"
	"sort"
	"sync"
)

//go:embed countries.bin.gz
var packed []byte

// Place is a country and the point where a map would label it.
type Place struct {
	Code                string
	Latitude, Longitude float64
}

// table holds sorted range starts and, for each, an index into places. Index 0
// is "nowhere" and fills the gaps between assigned ranges.
type table struct {
	places []Place
	v4     []uint32
	v4At   []uint8
	v6     []uint64 // the top 64 bits
	v6At   []uint8
}

var load = sync.OnceValues(func() (*table, error) { return decode(packed) })

// Lookup returns the country of a public address. ok is false for private,
// loopback and unassigned addresses.
func Lookup(ip netip.Addr) (place Place, ok bool) {
	ip = ip.Unmap()
	if !ip.IsGlobalUnicast() || ip.IsPrivate() {
		return Place{}, false
	}
	t, err := load()
	if err != nil {
		return Place{}, false
	}
	var at uint8
	if ip.Is4() {
		b := ip.As4()
		at = find(t.v4, t.v4At, binary.BigEndian.Uint32(b[:]))
	} else {
		b := ip.As16()
		at = find(t.v6, t.v6At, binary.BigEndian.Uint64(b[:8]))
	}
	if at == 0 || int(at) >= len(t.places) {
		return Place{}, false
	}
	return t.places[at], true
}

func find[T uint32 | uint64](starts []T, at []uint8, v T) uint8 {
	i := sort.Search(len(starts), func(i int) bool { return starts[i] > v })
	if i == 0 {
		return 0
	}
	return at[i-1]
}

func decode(data []byte) (*table, error) {
	zr, err := gzip.NewReader(bytes.NewReader(data))
	if err != nil {
		return nil, err
	}
	var counts [3]uint32
	if err := binary.Read(zr, binary.LittleEndian, &counts); err != nil {
		return nil, fmt.Errorf("country table header: %w", err)
	}
	raw := make([]struct {
		Code     [2]byte
		Lat, Lon float32
	}, counts[0])
	t := &table{
		places: make([]Place, counts[0]+1),
		v4:     make([]uint32, counts[1]), v4At: make([]uint8, counts[1]),
		v6: make([]uint64, counts[2]), v6At: make([]uint8, counts[2]),
	}
	for _, part := range []any{raw, t.v4, t.v4At, t.v6, t.v6At} {
		if err := binary.Read(zr, binary.LittleEndian, part); err != nil {
			return nil, fmt.Errorf("country table: %w", err)
		}
	}
	if _, err := io.Copy(io.Discard, zr); err != nil {
		return nil, fmt.Errorf("country table: %w", err) // also checks the checksum
	}
	for i, r := range raw {
		t.places[i+1] = Place{string(r.Code[:]), round(r.Lat), round(r.Lon)}
	}
	return t, nil
}

func round(v float32) float64 { return math.Round(float64(v)*100) / 100 }
