// Draws the list of quads the game makes at each frame.
#include "host.h"
#include "rlgl.h"
#include <math.h>

// A quad, as the game writes it: QUAD_FIELDS numbers.
enum {
    Q_TEXTURE,                                          // a texture index, or -1 for a letter
    Q_MODE,
    Q_A, Q_B, Q_C, Q_D, Q_E, Q_F,                       // its transform
    Q_X0, Q_Y0, Q_X1, Q_Y1,                             // its corners; for a letter: code, style, size
    Q_U0, Q_V0, Q_U1, Q_V1,
    Q_RED, Q_GREEN, Q_BLUE, Q_ALPHA,
    QUAD_FIELDS
};
enum { MODE_SOLID = 1, MODE_CLIPPED = 2, MODE_ADDITIVE = 4 };

static Shader shader;
static int clip_location;
static const char *VERTEX_SHADER =
    "#version 330\n"
    "in vec3 vertexPosition; in vec2 vertexTexCoord; in vec3 vertexNormal; in vec4 vertexColor;\n"
    "uniform mat4 mvp; out vec2 uv; out vec4 tint; out vec2 position; out vec2 mode;\n"
    "void main() { uv = vertexTexCoord; tint = vertexColor; position = vertexPosition.xy; mode = vertexNormal.xy; gl_Position = mvp * vec4(vertexPosition, 1.0); }\n";
// mode.x: filled with its tint. mode.y: clipped to a rectangle, fading at its top and bottom.
static const char *FRAGMENT_SHADER =
    "#version 330\n"
    "in vec2 uv; in vec4 tint; in vec2 position; in vec2 mode; out vec4 result;\n"
    "uniform sampler2D texture0; uniform vec4 clip;\n"
    "void main() {\n"
    "    vec4 texel = texture(texture0, uv);\n"
    "    vec4 color = mode.x > 0.5 ? tint * texel.a : tint * texel;\n"
    "    if (mode.y > 0.5) {\n"
    "        if (position.x < clip.x || position.x > clip.x + clip.z) discard;\n"
    "        color *= clamp(min((position.y - clip.y) / 12.0, (clip.y + clip.w - position.y) / 46.0), 0.0, 1.0);\n"
    "    }\n"
    "    result = color;\n"
    "}\n";

void draw_open(void) {
    shader = LoadShaderFromMemory(VERTEX_SHADER, FRAGMENT_SHADER);
    clip_location = GetShaderLocation(shader, "clip");
}

static void draw_quad(const float *q) {
    float x0 = q[Q_X0], y0 = q[Q_Y0], x1 = q[Q_X1], y1 = q[Q_Y1], u0 = q[Q_U0], v0 = q[Q_V0], u1 = q[Q_U1], v1 = q[Q_V1];
    unsigned texture;
    if (q[Q_TEXTURE] < 0) {
        const Glyph *g = glyph_find((int)x0, (int)y0, (int)x1);
        if (!g) return;
        texture = glyph_page_texture(g->page);
        x0 = g->x0; y0 = g->y0; x1 = g->x1; y1 = g->y1; u0 = g->u0; v0 = g->v0; u1 = g->u1; v1 = g->v1;
    } else if (!texture_id((int)q[Q_TEXTURE], &texture)) return;
    int mode = (int)q[Q_MODE];
    float alpha = fminf(fmaxf(q[Q_ALPHA], 0), 1);
    float a = q[Q_A], b = q[Q_B], c = q[Q_C], d = q[Q_D], e = q[Q_E], f = q[Q_F];
    rlSetTexture(texture);
    rlBegin(RL_QUADS);
    rlNormal3f(mode & MODE_SOLID ? 1 : 0, mode & MODE_CLIPPED ? 1 : 0, 1);
    // colours are multiplied by alpha; with an alpha of zero they add to what is behind
    rlColor4f(q[Q_RED] * alpha, q[Q_GREEN] * alpha, q[Q_BLUE] * alpha, mode & MODE_ADDITIVE ? 0 : alpha);
    rlTexCoord2f(u0, v0); rlVertex2f(a * x0 + c * y0 + e, b * x0 + d * y0 + f);
    rlTexCoord2f(u0, v1); rlVertex2f(a * x0 + c * y1 + e, b * x0 + d * y1 + f);
    rlTexCoord2f(u1, v1); rlVertex2f(a * x1 + c * y1 + e, b * x1 + d * y1 + f);
    rlTexCoord2f(u1, v0); rlVertex2f(a * x1 + c * y0 + e, b * x1 + d * y0 + f);
    rlEnd();
}

void host_draw(const float *quads, uint64_t size, const float *clip, uint32_t background) {
    BeginDrawing();
    ClearBackground(BLACK);
    Viewport v = viewport;
    float dpi = 1;
#ifdef __APPLE__
    dpi = GetWindowScaleDPI().x;      // on a Mac, raylib draws in points, not pixels (2 pixels per point on a Retina screen)
#endif
    BeginMode2D((Camera2D){ .offset = { v.margin_x / dpi, v.margin_y / dpi }, .zoom = v.scale / dpi });
    rlDrawRenderBatchActive();
    rlEnableScissorTest();
    rlScissor((int)v.margin_x, (int)(v.margin_y - v.overscan * v.scale), (int)ceilf(SCREEN_W * v.scale), (int)ceilf((SCREEN_H + 2 * v.overscan) * v.scale) + 1);
    DrawRectangle(0, -(int)v.overscan - 1, (int)SCREEN_W, (int)(SCREEN_H + 2 * v.overscan) + 3, GetColor(background << 8 | 255));
    rlSetBlendMode(RL_BLEND_ALPHA_PREMULTIPLY);
    BeginShaderMode(shader);
    SetShaderValue(shader, clip_location, clip, SHADER_UNIFORM_VEC4);
    for (uint64_t i = 0; i + QUAD_FIELDS <= size; i += QUAD_FIELDS) draw_quad(quads + i);
    rlSetTexture(0);
    EndShaderMode();
    rlDrawRenderBatchActive();
    rlDisableScissorTest();
    rlSetBlendMode(RL_BLEND_ALPHA);
    EndMode2D();
    script_take_shots();
    EndDrawing();
}
