// Package satellites keeps a copy of the orbits of the brightest satellites,
// published by CelesTrak (https://celestrak.org).
package satellites

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"sync"
	"time"
)

const (
	source = "https://celestrak.org/NORAD/elements/gp.php?GROUP=visual&FORMAT=json"
	// CelesTrak updates every 2 hours, asks for at most one download per
	// update, and blocks clients that keep retrying.
	refreshAfter = 6 * time.Hour
	retryAfter   = 2 * time.Hour
	// Older orbits put a satellite visibly in the wrong place.
	usableFor = 14 * 24 * time.Hour
	maxBytes  = 2 << 20
)

// Store serves the orbits from a file, downloading a new copy when it is old.
type Store struct {
	mu      sync.Mutex
	path    string
	url     string
	client  *http.Client
	lastTry time.Time
}

// NewStore keeps the copy at path. It downloads nothing until Elements is called.
func NewStore(path string) *Store {
	return &Store{path: path, url: source, client: &http.Client{Timeout: 30 * time.Second}}
}

// Elements returns the orbits as CelesTrak's JSON list. If a download fails it
// returns the last copy while that is still usable.
func (s *Store) Elements(ctx context.Context) (string, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	saved, age := s.read()
	if saved != nil && age < refreshAfter {
		return string(saved), nil
	}
	err := errors.New("waiting before the next download")
	if s.lastTry.IsZero() || time.Since(s.lastTry) >= retryAfter {
		s.lastTry = time.Now()
		var fresh []byte
		if fresh, err = s.download(ctx); err == nil {
			// Without a saved copy the next start downloads again; nothing worse.
			_ = s.write(fresh)
			return string(fresh), nil
		}
	}
	if saved != nil && age < usableFor {
		return string(saved), nil
	}
	return "", fmt.Errorf("satellite orbits unavailable: %w", err)
}

// read returns the saved copy and its age, or nil if there is no valid one.
func (s *Store) read() ([]byte, time.Duration) {
	info, err := os.Stat(s.path)
	if err != nil {
		return nil, 0
	}
	data, err := os.ReadFile(s.path)
	if err != nil || check(data) != nil {
		return nil, 0
	}
	return data, time.Since(info.ModTime())
}

func (s *Store) write(data []byte) error {
	tmp := s.path + ".tmp"
	if err := os.WriteFile(tmp, data, 0o600); err != nil {
		return err
	}
	return os.Rename(tmp, s.path)
}

func (s *Store) download(ctx context.Context) ([]byte, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, s.url, nil)
	if err != nil {
		return nil, err
	}
	resp, err := s.client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("server answered %s", resp.Status)
	}
	data, err := io.ReadAll(io.LimitReader(resp.Body, maxBytes))
	if err != nil {
		return nil, err
	}
	return data, check(data)
}

// check rejects anything but a list of orbits; errors arrive as plain text.
func check(data []byte) error {
	var list []struct {
		MeanMotion float64 `json:"MEAN_MOTION"`
	}
	if err := json.Unmarshal(data, &list); err != nil {
		return err
	}
	if len(list) == 0 || list[0].MeanMotion <= 0 {
		return errors.New("no orbits in the answer")
	}
	return nil
}
