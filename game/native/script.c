// A run with nobody at the keyboard: a file says what to do and at which frame. Used for screenshots and films.
// One step per line, `FRAME WHAT ARGUMENT`:
//   90 shot view.png    save a picture         10 level 0      enter a world (0: the first)
//   20 down 10          press a key (its rank) 22 up 10        release it
//   30 mouse 960 540    move the mouse         31 click 960 540
//   40 move 800 700     put the heroes there   50 type Léo     type letters
//   200 end x           the run stops after the last step
#include "host.h"
#include "rlgl.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

enum { MAX_STEPS = 20000 };
typedef struct { long frame; char what[16], text[200]; float x, y; } Step;

static Step *steps = NULL;
static int step_count = 0, next_step = 0, next_shot = 0;
static long frame = 0;
static ScriptState state = { .mouse_x = -1, .mouse_y = -1 };

void script_load(void) {
    const char *path = getenv("APESANTISSE_SCRIPT");
    FILE *f = path ? fopen(path, "r") : NULL;
    if (!f) return;
    char line[400];
    steps = calloc(MAX_STEPS, sizeof *steps);
    while (step_count < MAX_STEPS && fgets(line, sizeof line, f)) {
        Step *s = &steps[step_count];
        if (sscanf(line, "%ld %15s %199s", &s->frame, s->what, s->text) < 2) continue;
        sscanf(line, "%*d %*s %f %f", &s->x, &s->y);
        step_count++;
    }
    fclose(f);
}
bool script_is_running(void) { return steps != NULL; }
const ScriptState *script_state(void) { return &state; }

static int key_of(const Step *s) { int k = atoi(s->text); return k >= 0 && k < KEY_COUNT ? k : 0; }
static void point_at(const Step *s) { state.mouse_x = s->x; state.mouse_y = s->y; }
static void type_text(const char *text, ScriptInput *input) {
    for (int size; *text && input->typed_count < MAX_TYPED; text += size) input->typed[input->typed_count++] = GetCodepointNext(text, &size);
}
static void run_step(const Step *s, ScriptInput *input) {
    if (!strcmp(s->what, "down")) { int k = key_of(s); state.down[k] = input->pressed[k] = true; }
    else if (!strcmp(s->what, "up")) state.down[key_of(s)] = false;
    else if (!strcmp(s->what, "mouse")) point_at(s);
    else if (!strcmp(s->what, "click")) { point_at(s); input->clicked = true; }
    else if (!strcmp(s->what, "level")) input->level = atoi(s->text) + 1;
    else if (!strcmp(s->what, "move")) { input->hero_x = s->x; input->hero_y = s->y; }
    else if (!strcmp(s->what, "type")) type_text(s->text, input);
}
void script_advance(ScriptInput *input) {
    for (; next_step < step_count && steps[next_step].frame <= frame; next_step++) run_step(&steps[next_step], input);
    frame++;
}
// Saves the pictures asked for by the steps that have just run. Called once everything is drawn.
void script_take_shots(void) {
    if (!steps) return;
    rlDrawRenderBatchActive();
    for (; next_shot < next_step; next_shot++) {
        if (strcmp(steps[next_shot].what, "shot")) continue;
        Image picture = LoadImageFromScreen();
        ExportImage(picture, steps[next_shot].text);
        UnloadImage(picture);
    }
}
int32_t host_is_script_done(void) { return steps && next_step >= step_count; }
