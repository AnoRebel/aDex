package logger

import (
	"fmt"
	"os"
	"strings"
	"sync"
	"time"
)

// debugLogMax is the size at which debug.log becomes debug.log.old.
const debugLogMax = 5 << 20

// maxFrontendMessage keeps one interface message from filling the log.
const maxFrontendMessage = 4000

// debugLog is one file shared by every logger. While it is open, loggers write
// messages of all levels to it as well as their usual output.
var debugLog struct {
	sync.RWMutex
	file *os.File
	size int64
}

// SetDebugLog opens or closes the shared debug log. Repeating the current state
// does nothing.
func SetDebugLog(path string, on bool) error {
	debugLog.Lock()
	defer debugLog.Unlock()

	if on == (debugLog.file != nil) {
		return nil
	}
	if !on {
		err := debugLog.file.Close()
		debugLog.file = nil
		return err
	}
	return openDebugLog(path)
}

func openDebugLog(path string) error {
	f, err := os.OpenFile(path, os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0o600)
	if err != nil {
		return fmt.Errorf("failed to open debug log: %w", err)
	}
	info, err := f.Stat()
	if err != nil {
		f.Close()
		return fmt.Errorf("failed to open debug log: %w", err)
	}
	debugLog.file, debugLog.size = f, info.Size()
	return nil
}

// DebugLogEnabled reports whether the debug log is open.
func DebugLogEnabled() bool {
	debugLog.RLock()
	defer debugLog.RUnlock()
	return debugLog.file != nil
}

// WriteFrontend records a message from the interface. It does nothing while the
// debug log is closed.
func WriteFrontend(level, message string) {
	if !DebugLogEnabled() {
		return
	}
	if len(message) > maxFrontendMessage {
		message = strings.ToValidUTF8(message[:maxFrontendMessage], "") + "…"
	}
	writeDebugLog(fmt.Sprintf("[%s] [%s] [interface] %s",
		time.Now().Format("2006-01-02 15:04:05.000"), strings.ToUpper(level), message))
}

func writeDebugLog(line string) {
	debugLog.Lock()
	defer debugLog.Unlock()
	if debugLog.file == nil {
		return
	}
	if debugLog.size > debugLogMax {
		path := debugLog.file.Name()
		debugLog.file.Close()
		debugLog.file = nil
		// Windows will not rename over an existing file.
		_ = os.Remove(path + ".old")
		_ = os.Rename(path, path+".old")
		if openDebugLog(path) != nil {
			return
		}
	}
	// One entry per line, so an embedded newline cannot pass for a new entry.
	n, _ := fmt.Fprintln(debugLog.file, strings.ReplaceAll(line, "\n", "\n    "))
	debugLog.size += int64(n)
}
