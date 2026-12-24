//go:build !linux || gtk3

package windowstyle

// Only GTK 4 needs its own stylesheet, and only there can blur change on a
// running window.
func applyStyle(bool) {}

func blurSupported() bool { return false }
