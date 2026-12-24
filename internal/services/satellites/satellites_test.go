package satellites

import (
	"context"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
	"time"
)

func TestElements(t *testing.T) {
	const orbits = `[{"MEAN_MOTION":15.5}]`
	requests, status, body := 0, http.StatusOK, orbits
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		requests++
		w.WriteHeader(status)
		_, _ = w.Write([]byte(body))
	}))
	defer server.Close()

	s := NewStore(filepath.Join(t.TempDir(), "satellites.json"))
	s.url = server.URL
	expect := func(step, want string, wantRequests int) {
		t.Helper()
		got, err := s.Elements(context.Background())
		if got != want || (err != nil) != (want == "") || requests != wantRequests {
			t.Fatalf("%s: got %q, %v after %d requests", step, got, err, requests)
		}
	}
	age := func(d time.Duration) {
		then := time.Now().Add(-d)
		if err := os.Chtimes(s.path, then, then); err != nil {
			t.Fatal(err)
		}
	}

	status = http.StatusForbidden
	expect("refused", "", 1)
	expect("no early retry", "", 1)

	status, body, s.lastTry = http.StatusOK, "GP data has not updated", time.Time{}
	expect("not orbits", "", 2)

	body, s.lastTry = orbits, time.Time{}
	expect("download", orbits, 3)
	s.lastTry = time.Time{}
	expect("saved copy", orbits, 3)

	status = http.StatusServiceUnavailable
	age(refreshAfter + time.Minute)
	expect("old copy when the download fails", orbits, 4)
	age(usableFor + time.Minute)
	expect("copy too old", "", 4)
}
