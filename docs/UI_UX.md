# UI and UX requirements

Status: approved target.

Default to immersive frameless fullscreen on one selected display (primary by default); hide title bar, borders and desktop panel where compositor permits. Boot and login also fullscreen. F11 toggles optional windowed mode; never force kiosk or trap user. Support dual monitors, nonzero/negative origins, resize, Wayland and X11; compositor controls placement. Use entire viewport, geometric integrated panels rather than web cards, subtle animations, responsive terminal and keyboard. Keyboard must fill available width without compressed keys, clipping or overlap; preserve input behavior. Fix system information overflow, excessive scrollbars and panel alignment. Use readable Persian typography and RTL for localized UI while keeping terminal/code LTR. Support EN/FA/RU and reduced motion. Validate at 1920x1080 and 1280x720 and actual dual-display setup. Keep terminal accessible in both modes.
