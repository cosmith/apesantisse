// Letters: drawn from the fonts at the exact size they have on screen, and kept in large textures.
#include "host.h"
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define STBTT_STATIC
#define STB_TRUETYPE_IMPLEMENTATION
#include "stb_truetype.h"

enum { WEIGHT_COUNT = 3, HEAVIEST = 2, PAGE_SIZE = 2048, MAX_PAGES = 16, TABLE_SIZE = 8192 };

static stbtt_fontinfo fonts[WEIGHT_COUNT];
static float density = 0;                      // screen pixels per game pixel

static Glyph table[TABLE_SIZE];                // hash table with open addressing
static bool table_used[TABLE_SIZE];
static int glyph_count = 0;

static Texture2D pages[MAX_PAGES];             // filled row by row
static int page_count = 0, pen_x = 1, pen_y = 1, row_h = 0;

void glyphs_open(void) {
    const char *files[WEIGHT_COUNT] = { "game_500.ttf", "game_700.ttf", "game_800.ttf" };
    for (int i = 0; i < WEIGHT_COUNT; i++) {
        char path[1200];
        int size = 0;
        snprintf(path, sizeof path, "%s%s", files_fonts_dir(), files[i]);
        uint8_t *data = LoadFileData(path, &size);            // stb_truetype reads it for as long as the game runs
        if (!data || !stbtt_InitFont(&fonts[i], data, 0)) { fprintf(stderr, "font not found: %s\n", path); exit(1); }
    }
}

// Letters are made for one density: when the window changes size, they are all made again.
void glyphs_set_density(float pixels_per_unit) {
    if (fabsf(pixels_per_unit - density) <= 0.001f) return;
    density = pixels_per_unit;
    for (int i = 0; i < page_count; i++) UnloadTexture(pages[i]);
    page_count = glyph_count = row_h = 0;
    pen_x = pen_y = 1;
    memset(table_used, 0, sizeof table_used);
}

static bool make_room(int w, int h) {
    if (pen_x + w + 1 > PAGE_SIZE) { pen_x = 1; pen_y += row_h + 1; row_h = 0; }
    if (page_count == 0 || pen_y + h + 1 > PAGE_SIZE) {
        if (page_count == MAX_PAGES) return false;
        uint8_t *blank = calloc(PAGE_SIZE * PAGE_SIZE, 4);
        pages[page_count++] = texture_upload(blank, PAGE_SIZE, PAGE_SIZE, false, false);
        free(blank);
        pen_x = pen_y = 1;
        row_h = 0;
    }
    if (h > row_h) row_h = h;
    return true;
}

// The coverage of a letter thickened by `grow` pixels on each side. The caller frees it.
static uint8_t *render(int weight, int code, float size, float grow, int *w, int *h, int *x, int *y) {
    stbtt_fontinfo *font = &fonts[weight];
    float scale = stbtt_ScaleForMappingEmToPixels(font, size);
    uint8_t *bitmap, *coverage;
    if (grow <= 0) {
        bitmap = stbtt_GetCodepointBitmap(font, scale, scale, code, w, h, x, y);
        if (!bitmap) return NULL;
        coverage = malloc((size_t)*w * *h);
        memcpy(coverage, bitmap, (size_t)*w * *h);
        stbtt_FreeBitmap(bitmap, NULL);
        return coverage;
    }
    int padding = (int)ceilf(grow + 1.5f);
    float step = 127.0f / (grow + 1.5f);
    bitmap = stbtt_GetCodepointSDF(font, scale, code, padding, 128, step, w, h, x, y);
    if (!bitmap) return NULL;
    coverage = malloc((size_t)*w * *h);
    for (int i = 0; i < *w * *h; i++) {
        float v = (bitmap[i] - 128) / step + grow + 0.5f;
        coverage[i] = v <= 0 ? 0 : v >= 1 ? 255 : (uint8_t)(v * 255 + 0.5f);
    }
    stbtt_FreeSDF(bitmap, NULL);
    return coverage;
}

static void rasterize(Glyph *g) {
    int w, h, x, y;
    int weight = g->style % 4;
    float outline = (g->style / 4) / 4.0f;
    uint8_t *coverage = render(weight, g->code, g->size / 4.0f * density, outline / 2.0f * density, &w, &h, &x, &y);
    if (coverage && w > 0 && h > 0 && make_room(w, h)) {
        uint8_t *rgba = malloc((size_t)w * h * 4);
        for (int i = 0; i < w * h; i++) memset(rgba + i * 4, coverage[i], 4);
        UpdateTextureRec(pages[page_count - 1], (Rectangle){ pen_x, pen_y, w, h }, rgba);
        free(rgba);
        g->page = page_count - 1;
        g->x0 = x / density; g->y0 = y / density; g->x1 = (x + w) / density; g->y1 = (y + h) / density;
        g->u0 = (float)pen_x / PAGE_SIZE; g->v0 = (float)pen_y / PAGE_SIZE;
        g->u1 = (float)(pen_x + w) / PAGE_SIZE; g->v1 = (float)(pen_y + h) / PAGE_SIZE;
        pen_x += w + 1;
    }
    free(coverage);
}

// style: weight (0 to 2) + 4 x outline in quarter pixels. size: in quarter pixels.
const Glyph *glyph_find(int code, int style, int size) {
    unsigned k = ((unsigned)code * 2654435761u ^ (unsigned)style * 40503u ^ (unsigned)size * 97u) % TABLE_SIZE;
    for (; table_used[k]; k = (k + 1) % TABLE_SIZE) {
        const Glyph *g = &table[k];
        if (g->code == code && g->style == style && g->size == size) return g->page < 0 ? NULL : g;
    }
    if (glyph_count > TABLE_SIZE - 100) return NULL;
    glyph_count++;
    table_used[k] = true;
    table[k] = (Glyph){ .code = code, .style = style, .size = size, .page = -1 };
    rasterize(&table[k]);
    return table[k].page < 0 ? NULL : &table[k];
}
unsigned glyph_page_texture(int page) { return pages[page].id; }

// A letter in the heaviest weight, thickened, in grey levels: the game models its titles from it.
// box: width, height, left, top. Returns the number of pixels, which host_read_glyph_pixels then copies.
static uint8_t *measured = NULL;
int32_t host_measure_glyph(uint32_t code, float size, float grow, int32_t *box) {
    int w = 0, h = 0, x = 0, y = 0;
    free(measured);
    measured = render(HEAVIEST, (int)code, size, grow, &w, &h, &x, &y);
    if (!measured) w = h = 0;
    box[0] = w; box[1] = h; box[2] = x; box[3] = y;
    return w * h;
}
void host_read_glyph_pixels(uint8_t *data, uint64_t size) { if (measured) memcpy(data, measured, size); }
