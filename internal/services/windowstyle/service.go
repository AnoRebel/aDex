// Package windowstyle makes the window see-through and controls the blur
// behind it.
package windowstyle

import (
	"runtime"
	"sync/atomic"

	"github.com/wailsapp/wails/v3/pkg/application"
	"github.com/wailsapp/wails/v3/pkg/events"
)

// StartURL is the page a translucent window opens. The query tells the page
// what the window IS, which can differ from the saved setting: the setting may
// change mid-session, the window type cannot.
const StartURL = "/?window=translucent"

// Translucent changes options so the desktop shows through wherever the page
// does not paint. Window types are fixed at creation, so this applies at the
// next start.
//
// On macOS and Windows blur is part of the window type too. On Linux it is
// set separately, by SetBlur.
func Translucent(options *application.WebviewWindowOptions, blur bool) {
	options.URL = StartURL
	options.BackgroundColour = application.NewRGBA(0, 0, 0, 0)
	options.BackgroundType = application.BackgroundTypeTransparent
	options.Mac.Backdrop = application.MacBackdropTransparent
	if blur {
		options.BackgroundType = application.BackgroundTypeTranslucent
		options.Mac.Backdrop = application.MacBackdropTranslucent
		options.Mac.TranslucentMaterial = application.NSVisualEffectMaterialUnderWindowBackground
		options.Windows.BackdropType = application.Acrylic
	}
}

// Service lets Settings change the blur of a running window.
type Service struct {
	translucent bool
	blur        atomic.Bool
}

// NewService returns the service for a window created with these settings.
func NewService(translucent, blur bool) *Service {
	s := &Service{translucent: translucent}
	s.blur.Store(blur)
	return s
}

// Attach styles a translucent window once its page is running, when the
// toolkit is up and the webview has settled on its own background. A function
// rather than a method so it is not bound to the frontend.
func Attach(s *Service, window *application.WebviewWindow) {
	if runtime.GOOS != "linux" {
		return
	}
	window.OnWindowEvent(events.Common.WindowRuntimeReady, func(*application.WindowEvent) {
		// In dark mode WebKitGTK swaps a transparent colour for opaque grey
		// while the page loads, and ignores being given the same colour again.
		// An opaque colour in between makes the transparent one stick.
		window.SetBackgroundColour(application.NewRGB(0, 0, 0))
		window.SetBackgroundColour(application.NewRGBA(0, 0, 0, 0))
		application.InvokeSync(func() { applyStyle(s.blur.Load()) })
	})
}

// BlurIsLive reports whether SetBlur affects the running window. Where it is
// false, the saved setting applies at the next start, or the desktop decides.
func (s *Service) BlurIsLive() bool {
	return s.translucent && application.InvokeSyncWithResult(blurSupported)
}

// SetBlur turns the blur behind a running translucent window on or off. It
// does nothing where BlurIsLive is false.
func (s *Service) SetBlur(on bool) {
	s.blur.Store(on)
	if s.BlurIsLive() {
		application.InvokeSync(func() { applyStyle(on) })
	}
}
