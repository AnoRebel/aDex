package windowstyle

import (
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/wailsapp/wails/v3/pkg/application"
)

func TestTranslucentOptions(t *testing.T) {
	for _, blur := range []bool{true, false} {
		options := application.WebviewWindowOptions{URL: "/", BackgroundColour: application.NewRGB(1, 2, 3)}
		Translucent(&options, blur)

		assert.Equal(t, StartURL, options.URL)
		assert.Zero(t, options.BackgroundColour.Alpha, "an opaque webview would cover the desktop")
		assert.NotEqual(t, application.BackgroundTypeSolid, options.BackgroundType)
		assert.Equal(t, blur, options.BackgroundType == application.BackgroundTypeTranslucent)
		assert.Equal(t, blur, options.Mac.Backdrop == application.MacBackdropTranslucent)
	}
}

// A solid window must never be restyled, whatever Settings asks for.
func TestSetBlurIgnoredForSolidWindow(t *testing.T) {
	s := NewService(false, true)
	assert.False(t, s.BlurIsLive())
	s.SetBlur(false) // would need a running app if it reached the toolkit
}
