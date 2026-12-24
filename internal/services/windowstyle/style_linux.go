//go:build linux && !gtk3

package windowstyle

/*
#cgo pkg-config: gtk4 gtk4-wayland
#include <gtk/gtk.h>
#include <gdk/wayland/gdkwayland.h>

static GtkCssProvider *adex_style = NULL;

// GTK passes backdrop-filter on a window to the compositor
// (ext-background-effect-v1) from 4.24 on, if the compositor offers it.
static gboolean adex_blur_supported(void) {
	GdkDisplay *display = gdk_display_get_default();
	return gtk_check_version(4, 24, 0) == NULL
		&& display != NULL && GDK_IS_WAYLAND_DISPLAY(display)
		&& gdk_wayland_display_query_registry(display, "ext_background_effect_manager_v1");
}

static void adex_apply_style(gboolean blur) {
	GdkDisplay *display = gdk_display_get_default();
	if (display == NULL) return;
	if (adex_style == NULL) {
		adex_style = gtk_css_provider_new();
		// Above the user's own gtk.css, which often colours window backgrounds
		// and outranks the transparent rule Wails installs.
		gtk_style_context_add_provider_for_display(display, GTK_STYLE_PROVIDER(adex_style),
			GTK_STYLE_PROVIDER_PRIORITY_USER + 1);
	}
	gtk_css_provider_load_from_string(adex_style, blur && adex_blur_supported()
		? "window.wails-transparent { background: transparent; backdrop-filter: blur(20px); }"
		: "window.wails-transparent { background: transparent; }");
}
*/
import "C"

// applyStyle must run on the GTK main thread. The blur radius only has to be
// large enough for GTK to ask for blur; the compositor picks the strength.
func applyStyle(blur bool) {
	var on C.gboolean
	if blur {
		on = 1
	}
	C.adex_apply_style(on)
}

// blurSupported must run on the GTK main thread too.
func blurSupported() bool { return C.adex_blur_supported() != 0 }
