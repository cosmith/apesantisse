// Keyboard, mouse, and the pace of the game.
#include "host.h"
#include <math.h>
#include <string.h>

enum { ENTER = 10, MAX_STEPS_PER_FRAME = 4 };
// In the order of the KEY_* constants of the game.
static const int KEYS[KEY_COUNT] = {
    KEY_A, KEY_D, KEY_W, KEY_S, KEY_TAB, KEY_Q, KEY_LEFT, KEY_RIGHT, KEY_UP, KEY_DOWN, KEY_ENTER, KEY_RIGHT_SHIFT, KEY_SLASH,
    KEY_ESCAPE, KEY_SPACE, KEY_B, KEY_C, KEY_M, KEY_BACKSPACE, KEY_DELETE,
};

// What has happened since the game last played a step.
static struct {
    bool pressed[KEY_COUNT], repeated[KEY_COUNT], clicked;
    float wheel;
    int typed[MAX_TYPED], typed_count;
    int level;
    float hero_x, hero_y;
} pending;

static bool command_is_down(void) { return IsKeyDown(KEY_LEFT_SUPER) || IsKeyDown(KEY_RIGHT_SUPER); }
static bool key_is_down(int k) { return IsKeyDown(KEYS[k]) || (k == ENTER && IsKeyDown(KEY_KP_ENTER)); }

static void collect_player_input(void) {
    bool command = command_is_down();
    for (int i = 0; i < KEY_COUNT && !command; i++) {
        if (IsKeyPressed(KEYS[i])) pending.pressed[i] = pending.repeated[i] = true;
        if (IsKeyPressedRepeat(KEYS[i])) pending.repeated[i] = true;
    }
    if (IsKeyPressed(KEY_KP_ENTER)) pending.pressed[ENTER] = pending.repeated[ENTER] = true;
    if (IsMouseButtonPressed(MOUSE_BUTTON_LEFT)) pending.clicked = true;
    pending.wheel += GetMouseWheelMove();
    for (int c; (c = GetCharPressed()) != 0; ) if (pending.typed_count < MAX_TYPED && !command) pending.typed[pending.typed_count++] = c;
}
static void collect_script_input(void) {
    ScriptInput s = { 0 };
    script_advance(&s);
    for (int i = 0; i < KEY_COUNT; i++) if (s.pressed[i]) pending.pressed[i] = pending.repeated[i] = true;
    for (int i = 0; i < s.typed_count && pending.typed_count < MAX_TYPED; i++) pending.typed[pending.typed_count++] = s.typed[i];
    if (s.clicked) pending.clicked = true;
    if (s.level) pending.level = s.level;
    if (s.hero_x != 0) { pending.hero_x = s.hero_x; pending.hero_y = s.hero_y; }
}

// How many steps of 1/60 s to play now.
static int steps_to_play(void) {
    static double last = -1, late = 0;
    double now = GetTime(), dt = last < 0 ? 0 : now - last;
    last = now;
    if (script_is_running()) return 1;
    int steps;
    // a 60 Hz screen gives exactly one step each time; elsewhere, catch up
    if (fabs(dt - 1 / 60.0) < 0.003) { steps = 1; late = 0; }
    else {
        late += dt;
        steps = (int)(late * 60);
        late -= steps / 60.0;
        if (steps > MAX_STEPS_PER_FRAME) { steps = MAX_STEPS_PER_FRAME; late = 0; }
    }
    return IsWindowMinimized() ? 0 : steps;
}

static void write_current_state(float *out, float loaded) {
    const ScriptState *script = script_is_running() ? script_state() : NULL;
    bool command = command_is_down();
    for (int i = 0; i < KEY_COUNT; i++) out[INPUT_DOWN + i] = script ? script->down[i] : !command && key_is_down(i);
    float dpi = GetScreenWidth() > 0 ? (float)GetRenderWidth() / GetScreenWidth() : 1;
    Vector2 mouse = GetMousePosition();
    out[INPUT_MOUSE_X] = script ? script->mouse_x : (mouse.x * dpi - viewport.margin_x) / viewport.scale;
    out[INPUT_MOUSE_Y] = script ? script->mouse_y : (mouse.y * dpi - viewport.margin_y) / viewport.scale;
    out[INPUT_HELD] = IsMouseButtonDown(MOUSE_BUTTON_LEFT);
    out[INPUT_LOADED] = loaded;
    out[INPUT_FULLSCREEN] = IsWindowState(FLAG_BORDERLESS_WINDOWED_MODE);
    out[INPUT_CLOSE] = WindowShouldClose();
    out[INPUT_OVERSCAN] = viewport.overscan;
}
static void write_pending(float *out) {
    for (int i = 0; i < KEY_COUNT; i++) { out[INPUT_PRESSED + i] = pending.pressed[i]; out[INPUT_REPEATED + i] = pending.repeated[i]; }
    out[INPUT_CLICKED] = pending.clicked;
    out[INPUT_WHEEL] = pending.wheel;
    out[INPUT_TYPED_COUNT] = pending.typed_count;
    for (int i = 0; i < pending.typed_count; i++) out[INPUT_TYPED + i] = pending.typed[i];
    out[INPUT_TEST_LEVEL] = pending.level;
    out[INPUT_TEST_X] = pending.hero_x;
    out[INPUT_TEST_Y] = pending.hero_y;
    memset(&pending, 0, sizeof pending);
}

// Starts a frame: reads the players' input and moves picture loading forward. Returns how many steps of 1/60 s to play.
int32_t host_begin_frame(float *out, uint64_t size) {
    (void)size;
    viewport_update();
    float loaded = textures_advance();
    collect_player_input();
    int steps = steps_to_play();
    if (script_is_running() && loaded >= 1) collect_script_input();
    write_current_state(out, loaded);
    if (steps > 0) write_pending(out);      // otherwise it waits: a key pressed between two steps is not lost
    return steps;
}
