package logger

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestDebugLog(t *testing.T) {
	path := filepath.Join(t.TempDir(), "debug.log")
	t.Cleanup(func() { _ = SetDebugLog(path, false) })
	l, err := New(Config{Level: LevelError, Output: "stdout"})
	if err != nil {
		t.Fatal(err)
	}
	read := func(p string) string { b, _ := os.ReadFile(p); return string(b) }

	l.Debug("before")
	WriteFrontend("warn", "before")
	if _, err := os.Stat(path); err == nil {
		t.Fatal("wrote a log while off")
	}

	if err := SetDebugLog(path, true); err != nil {
		t.Fatal(err)
	}
	l.Debug("backend detail")
	WriteFrontend("warn", "first\nsecond"+strings.Repeat("x", maxFrontendMessage))
	got := read(path)
	if !strings.Contains(got, "backend detail") || !strings.Contains(got, "[WARN] [interface] first\n    second") {
		t.Fatalf("missing entries: %q", got)
	}
	if len(got) > maxFrontendMessage+300 {
		t.Fatalf("long message was not cut: %d bytes", len(got))
	}

	debugLog.size = debugLogMax + 1
	l.Info("after rotation")
	if !strings.Contains(read(path+".old"), "backend detail") || strings.Contains(read(path), "backend detail") {
		t.Fatal("log was not rotated")
	}

	if err := SetDebugLog(path, false); err != nil {
		t.Fatal(err)
	}
	l.Error("after closing", nil)
	if strings.Contains(read(path), "after closing") {
		t.Fatal("wrote after being turned off")
	}
}
