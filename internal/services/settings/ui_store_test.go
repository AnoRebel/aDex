package settings

import (
	"os"
	"path/filepath"
	"testing"

	"aDex/internal/appdir"
	"aDex/internal/logger"
	"aDex/internal/models"
)

func newTestStore(t *testing.T) *UIStore {
	t.Helper()
	isolateConfigDir(t)
	log, err := logger.New(logger.Config{})
	if err != nil {
		t.Fatal(err)
	}
	store, err := NewUIStore(log)
	if err != nil {
		t.Fatal(err)
	}
	return store
}

// A setting missing from the Go struct is dropped on every save, so its switch
// in Settings silently does nothing after a restart. disableGpu, frameless,
// notifications and uiFontFamily were all lost this way.
func TestSave_KeepsEveryAdvancedSetting(t *testing.T) {
	store := newTestStore(t)
	err := store.Save(`{"display":{"theme":"tron","uiFontFamily":"Inter"},"advanced":{
		"disableGpu":true,"notifications":false,"frameless":true,
		"translucent":true,"windowOpacity":70,"windowBlur":false}}`)
	if err != nil {
		t.Fatal(err)
	}

	got := LoadAdvancedSettings()
	if !got.DisableGPU || got.Notifications || !got.Frameless {
		t.Errorf("existing settings lost: %+v", got)
	}
	if !got.Translucent || got.WindowOpacity != 70 || got.WindowBlur {
		t.Errorf("window settings lost: %+v", got)
	}
	if f := store.Get().Display.UIFontFamily; f != "Inter" {
		t.Errorf("uiFontFamily = %q, want Inter", f)
	}
}

func TestSave_ClampsWindowOpacity(t *testing.T) {
	store := newTestStore(t)
	for payload, want := range map[string]int{
		`{"advanced":{"windowOpacity":0}}`:   minWindowOpacity,
		`{"advanced":{"windowOpacity":500}}`: maxWindowOpacity,
		`{"advanced":{"windowOpacity":75}}`:  75,
		`{"advanced":{}}`:                    85,
	} {
		if err := store.Save(payload); err != nil {
			t.Fatal(err)
		}
		if got := store.Get().Advanced.WindowOpacity; got != want {
			t.Errorf("%s: got %d, want %d", payload, got, want)
		}
	}
}

// The window is created from this before anything can report an error, so a
// missing or damaged file must give the defaults.
func TestLoadAdvancedSettings_FallsBackToDefaults(t *testing.T) {
	isolateConfigDir(t)
	want := models.DefaultUISettings().Advanced
	if got := LoadAdvancedSettings(); got != want {
		t.Errorf("missing file: got %+v", got)
	}
	file := filepath.Join(appdir.Config(), uiSettingsFileName)
	if err := os.WriteFile(file, []byte(`{"advanced":{"translucent":tr`), 0o600); err != nil {
		t.Fatal(err)
	}
	if got := LoadAdvancedSettings(); got != want {
		t.Errorf("damaged file: got %+v", got)
	}
}

// Files saved before the switch did anything all say webglRenderer: true.
// That must not turn on a renderer that crashes some GPU drivers.
func TestSave_OldWebglSettingDoesNotEnableIt(t *testing.T) {
	store := newTestStore(t)
	if err := store.Save(`{"advanced":{"webglRenderer":true}}`); err != nil {
		t.Fatal(err)
	}
	if store.Get().Advanced.TerminalWebgl {
		t.Error("terminal WebGL was enabled by the old setting")
	}
	if err := store.Save(`{"advanced":{"terminalWebgl":true}}`); err != nil {
		t.Fatal(err)
	}
	if !store.Get().Advanced.TerminalWebgl {
		t.Error("terminalWebgl was not saved")
	}
}
