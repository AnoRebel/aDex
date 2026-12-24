package settings

import (
	"testing"

	"aDex/internal/logger"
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
		"disableGpu":true,"notifications":false,"frameless":true}}`)
	if err != nil {
		t.Fatal(err)
	}

	got := store.Get().Advanced
	if !got.DisableGPU || got.Notifications || !got.Frameless {
		t.Errorf("existing settings lost: %+v", got)
	}
	if f := store.Get().Display.UIFontFamily; f != "Inter" {
		t.Errorf("uiFontFamily = %q, want Inter", f)
	}
}
