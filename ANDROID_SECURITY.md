# IAF Prep – Screenshot, Screen Recording & Examination Security Guide

## 1. Implemented Web & Exam Protections (Active Now)
Applied to **Exam (`/exam/[id]`)** and **Answer Key / Results (`/results/[attemptId]`)** via `ExamContentGuard` and `next.config.ts`:
- **Answer Key Protection (Server-Side)**: `correctOption`, `explanationEn`, and `explanationHi` are **never** sent by `/api/attempts/[id]` or `/exam/[id]` while `status === "IN_PROGRESS"`.
- **No HTTP Caching on Sensitive Views**: `/exam/*`, `/results/*`, and `/api/attempts/*` send `Cache-Control: no-store, no-cache, must-revalidate, private`.
- **Copy / Selection / Context-Menu / Print Blocking**:
  - Disables text selection (`user-select: none`, `-webkit-touch-callout: none`), copy (`Ctrl+C`), cut (`Ctrl+X`), select all (`Ctrl+A`), view source (`Ctrl+U`), save (`Ctrl+S`), drag, and right-click menus on exam papers, options, and answer keys.
  - `@media print` hides all protected exam & answer key content if printing (`Ctrl+P` / Print-to-PDF) is attempted.
- **Screenshot & Focus-Loss Curtain**:
  - Intercepts browser `PrintScreen` key events, masks the screen, clears clipboard text if permitted, and shows a security alert.
  - Monitors `document.visibilitychange` and `window.blur` (`!document.hasFocus()`), immediately masking exam & answer key views behind a privacy curtain if the user switches tabs or opens an external overlay (such as Windows Snipping Tool `Win+Shift+S`).
- **In-Browser Screen Capture / Sharing Blocking**:
  - Sends `Permissions-Policy: display-capture=(), camera=(), microphone=()` HTTP header.
  - Intercepts in-page `navigator.mediaDevices.getDisplayMedia()` calls, blocks capture, masks the screen, and displays a recording/capture alert.
- **Session Watermark**: Subtle diagonal watermark displaying candidate name and session ID across protected exam and results screens.

---

## 2. Platform Support & Honest Browser Limitations

| Platform | What Works | Technical Limitations |
| :--- | :--- | :--- |
| **Chrome & Edge (Windows 11 PC)** | Copy/right-click/print blocking, DevTools shortcut blocking, `PrintScreen` interception (when browser has focus), `Permissions-Policy: display-capture=()`, `getDisplayMedia` detection, focus-loss curtain when opening `Win+Shift+S` Snipping Tool or switching windows. | **No ordinary web browser** can block OS-level screen capture (e.g., Windows Game Bar `Win+G`, OBS Studio, GPU capture, or external cameras) or intercept the OS `Win` key before Windows handles it. |
| **Android Mobile (Chrome PWA)** | Copy/long-press callout/selection disabled, `display-capture` policy, focus-loss curtain on app switching. | **Chrome/PWA on Android does not expose `FLAG_SECURE`.** System power+volume screenshots and Android's OS screen recorder cannot be blocked by a browser or standard PWA alone. |
| **Native Android Wrapper (Optional Future Step)** | **True OS-level Screenshot & Screen-Recording Block (`FLAG_SECURE`)** — Android replaces screenshots and screen recordings with a black screen. | Requires wrapping the site in a native Android WebView / Capacitor app (no native Android wrapper is installed in this project yet). |

---

## 3. Optional Native Android `FLAG_SECURE` Implementation
If you later wrap **IAF Prep** in a native Android Kotlin WebView / Capacitor `MainActivity.kt`, add `FLAG_SECURE` inside `onCreate` (or dynamically toggle it during `/exam/` and `/results/`):

```kotlin
import android.os.Bundle
import android.view.WindowManager
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // Blocks screenshots, screen recordings, and Recent Apps preview thumbnails on Android
        window.setFlags(
            WindowManager.LayoutParams.FLAG_SECURE,
            WindowManager.LayoutParams.FLAG_SECURE
        )
    }
}
```
