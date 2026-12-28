// The window: opening, full screen, cursor, and how the game's picture fits in it.
#include "host.h"
#include <math.h>
#include <stdio.h>
#include <stdlib.h>

#define MAX_OVERSCAN 180.0f

Viewport viewport = { .scale = 1 };

void viewport_update(void) {
    int w = GetRenderWidth(), h = GetRenderHeight();
    float scale = fminf(w / SCREEN_W, h / SCREEN_H);
    // within three pixels, fill the window rather than leave a thin black line
    if (w - SCREEN_W * scale < 6 && h - SCREEN_H * scale < 6) scale = fmaxf(w / SCREEN_W, h / SCREEN_H);
    viewport.scale = scale;
    viewport.margin_x = (w - SCREEN_W * scale) / 2;
    viewport.margin_y = (h - SCREEN_H * scale) / 2;
    viewport.overscan = fminf(fmaxf(viewport.margin_y / scale, 0), MAX_OVERSCAN);
    glyphs_set_density(scale);
}

static void fit_window_to_screen(void) {
    int monitor = GetCurrentMonitor(), screen_w = GetMonitorWidth(monitor), screen_h = GetMonitorHeight(monitor) - 110;     // the menu bar and the Dock
    float scale = fminf(screen_w / SCREEN_W, screen_h / SCREEN_H);
    int w = (int)(SCREEN_W * scale), h = (int)(SCREEN_H * scale);
    SetWindowSize(w, h);
    SetWindowPosition((screen_w - w) / 2, 60);
}

void host_open(const char *title) {
    files_find_folders();
    script_load();
    SetTraceLogLevel(LOG_WARNING);
    SetConfigFlags(FLAG_WINDOW_RESIZABLE | FLAG_WINDOW_HIGHDPI | FLAG_VSYNC_HINT);
    int w = 1280, h = 720;
    const char *size = getenv("APESANTISSE_SIZE");
    if (size) sscanf(size, "%dx%d", &w, &h);
    InitWindow(w, h, title);
    if (!size) fit_window_to_screen();
    SetExitKey(0);
    glyphs_open();
    draw_open();
    textures_start();
    if (!script_is_running()) SetTargetFPS(120);     // in case the screen does not set the pace
    audio_open();
    viewport_update();
}
void host_close(void) {
    audio_close();
    textures_stop();
    CloseWindow();
}

#ifdef __APPLE__
#include <objc/message.h>
#include <objc/runtime.h>
// Without this, the menu bar and the Dock stay on top of the full screen window.
static void hide_system_bars(bool hide) {
    enum { HIDE_DOCK = 1 << 1, HIDE_MENU_BAR = 1 << 3 };       // NSApplicationPresentationOptions
    id app = ((id (*)(Class, SEL))objc_msgSend)(objc_getClass("NSApplication"), sel_registerName("sharedApplication"));
    unsigned long options = hide ? HIDE_DOCK | HIDE_MENU_BAR : 0;
    ((void (*)(id, SEL, unsigned long))objc_msgSend)(app, sel_registerName("setPresentationOptions:"), options);
}
// macOS moves a full screen window down below the notch: put it back at the top.
static void cover_notch(void) {
    Vector2 corner = GetMonitorPosition(GetCurrentMonitor());
    SetWindowPosition((int)corner.x, (int)corner.y);
}
#else
static void hide_system_bars(bool hide) { (void)hide; }
static void cover_notch(void) {}
#endif
void host_toggle_fullscreen(void) {
    hide_system_bars(!IsWindowState(FLAG_BORDERLESS_WINDOWED_MODE));
    ToggleBorderlessWindowed();
    if (IsWindowState(FLAG_BORDERLESS_WINDOWED_MODE)) cover_notch();
}
void host_set_hand_cursor(int32_t hand) { SetMouseCursor(hand ? MOUSE_CURSOR_POINTING_HAND : MOUSE_CURSOR_DEFAULT); }
