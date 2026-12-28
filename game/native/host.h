// What the files of the Mac host share. The game itself only sees the host_* functions,
// declared in Blood as `extern service Host`.
#pragma once
#include "raylib.h"
#include <stdbool.h>
#include <stdint.h>

#define SCREEN_W 1920.0f
#define SCREEN_H 1080.0f

// ---------- files.c
void files_find_folders(void);
const char *files_assets_dir(void);     // ends with a slash
const char *files_fonts_dir(void);      // ends with a slash

// ---------- window.c
// How the 1920 x 1080 picture sits in the window, in pixels.
typedef struct {
    float scale;
    float margin_x, margin_y;
    float overscan;                     // extra picture shown above and below on screens taller than 16:9, in game pixels
} Viewport;
extern Viewport viewport;
void viewport_update(void);

// ---------- textures.c
enum { TEXTURE_KEEP_PIXELS = 1, TEXTURE_REPEAT = 2, TEXTURE_SMOOTH = 4 };
void textures_start(void);
void textures_stop(void);
float textures_advance(void);
bool texture_id(int index, unsigned *id);
Texture2D texture_upload(const uint8_t *pixels, int w, int h, bool repeats, bool smooth);

// ---------- glyphs.c
typedef struct { int code, style, size; int page; float x0, y0, x1, y1, u0, v0, u1, v1; } Glyph;
void glyphs_open(void);
void glyphs_set_density(float pixels_per_unit);
const Glyph *glyph_find(int code, int style, int size);     // NULL when there is nothing to draw
unsigned glyph_page_texture(int page);

// ---------- draw.c
void draw_open(void);

// ---------- audio.c
void audio_open(void);
void audio_close(void);

// ---------- input.c
// Places in the array that host_begin_frame fills. The browser host (web/input.js) and platform/ use the same ones.
enum {
    INPUT_DOWN = 0, INPUT_PRESSED = 20, INPUT_REPEATED = 40,
    INPUT_MOUSE_X = 60, INPUT_MOUSE_Y = 61, INPUT_CLICKED = 62, INPUT_HELD = 63, INPUT_WHEEL = 64,
    INPUT_TYPED_COUNT = 65, INPUT_TYPED = 66,
    INPUT_LOADED = 82, INPUT_FULLSCREEN = 83, INPUT_CLOSE = 84,
    INPUT_TEST_LEVEL = 85, INPUT_TEST_X = 86, INPUT_TEST_Y = 87,
    INPUT_OVERSCAN = 88,
};
enum { KEY_COUNT = 20, MAX_TYPED = 16 };

// ---------- script.c: a run with nobody at the keyboard (see APESANTISSE_SCRIPT in the README)
typedef struct {
    bool down[KEY_COUNT];
    float mouse_x, mouse_y;
} ScriptState;
// What the steps of this frame add to the player's input.
typedef struct {
    bool pressed[KEY_COUNT], clicked;
    int typed[MAX_TYPED], typed_count;
    int level;                          // 1 for the first world, 0 for none
    float hero_x, hero_y;
} ScriptInput;
void script_load(void);
bool script_is_running(void);
void script_advance(ScriptInput *input);
const ScriptState *script_state(void);
void script_take_shots(void);
