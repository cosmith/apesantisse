// Pictures: read and decoded by background threads, then sent to the graphics card a few at a time.
#include "host.h"
#include "rlgl.h"
#include "webp/decode.h"
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

enum { MAX_TEXTURES = 16384, READER_COUNT = 3 };
#define UPLOAD_BYTES_PER_FRAME (40u << 20)

typedef enum { IDLE, REQUESTED, READING, DECODED, READY, FAILED } LoadState;
typedef struct {
    char *file;
    LoadState state;
    bool wanted, keeps_pixels, repeats, smooth;
    int w, h;
    uint8_t *pixels;
    Texture2D texture;
} TextureSlot;

static TextureSlot slots[MAX_TEXTURES];        // the pictures, then the bitmaps the game makes itself
static int picture_count = 0, bitmap_count = 0;
static pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;
static pthread_cond_t work_ready = PTHREAD_COND_INITIALIZER;
static bool stopping = false;

// Decodes to RGBA, already multiplied by alpha.
static uint8_t *read_webp(const char *file, int *w, int *h) {
    char path[1400];
    snprintf(path, sizeof path, "%s%s", files_assets_dir(), file);
    FILE *f = fopen(path, "rb");
    if (!f) return NULL;
    fseek(f, 0, SEEK_END);
    long size = ftell(f);
    fseek(f, 0, SEEK_SET);
    uint8_t *data = malloc(size > 0 ? size : 1), *pixels = NULL;
    WebPDecoderConfig config;
    if (data && fread(data, 1, size, f) == (size_t)size && WebPInitDecoderConfig(&config)) {
        config.output.colorspace = MODE_rgbA;
        if (WebPDecode(data, size, &config) == VP8_STATUS_OK) {
            *w = config.output.width;
            *h = config.output.height;
            size_t row = (size_t)*w * 4;
            pixels = malloc(row * *h);
            if (pixels) for (int y = 0; y < *h; y++) memcpy(pixels + y * row, config.output.u.RGBA.rgba + (size_t)y * config.output.u.RGBA.stride, row);
            WebPFreeDecBuffer(&config.output);
        }
    }
    free(data);
    fclose(f);
    return pixels;
}

static void *reader_thread(void *unused) {
    (void)unused;
    pthread_mutex_lock(&lock);
    while (!stopping) {
        int k = -1;
        for (int i = 0; i < picture_count; i++) if (slots[i].state == REQUESTED && slots[i].wanted) { k = i; break; }
        if (k < 0) { pthread_cond_wait(&work_ready, &lock); continue; }
        slots[k].state = READING;
        pthread_mutex_unlock(&lock);
        int w = 0, h = 0;
        uint8_t *pixels = read_webp(slots[k].file, &w, &h);
        pthread_mutex_lock(&lock);
        slots[k].pixels = pixels;
        slots[k].w = w;
        slots[k].h = h;
        slots[k].state = pixels ? DECODED : FAILED;
    }
    pthread_mutex_unlock(&lock);
    return NULL;
}

void textures_start(void) {
    for (int i = 0; i < READER_COUNT; i++) {
        pthread_t thread;
        pthread_create(&thread, NULL, reader_thread, NULL);
        pthread_detach(thread);
    }
}
void textures_stop(void) {
    pthread_mutex_lock(&lock);
    stopping = true;
    pthread_cond_broadcast(&work_ready);
    pthread_mutex_unlock(&lock);
}

Texture2D texture_upload(const uint8_t *pixels, int w, int h, bool repeats, bool smooth) {
    Texture2D t = LoadTextureFromImage((Image){ (void *)pixels, w, h, 1, PIXELFORMAT_UNCOMPRESSED_R8G8B8A8 });
    if (smooth && w > 1 && h > 1) { GenTextureMipmaps(&t); SetTextureFilter(t, TEXTURE_FILTER_TRILINEAR); }
    else SetTextureFilter(t, TEXTURE_FILTER_BILINEAR);
    rlTextureParameters(t.id, RL_TEXTURE_WRAP_S, repeats ? RL_TEXTURE_WRAP_REPEAT : RL_TEXTURE_WRAP_CLAMP);
    rlTextureParameters(t.id, RL_TEXTURE_WRAP_T, RL_TEXTURE_WRAP_CLAMP);
    return t;
}
bool texture_id(int index, unsigned *id) {
    if (slots[index].state != READY) return false;
    *id = slots[index].texture.id;
    return true;
}

static void drop_pixels(TextureSlot *s) { free(s->pixels); s->pixels = NULL; }

// Uploads what has just been decoded. Returns the share of the wanted pictures that are ready.
float textures_advance(void) {
    int wanted = 0, done = 0;
    size_t uploaded = 0;
    pthread_mutex_lock(&lock);
    for (int k = 0; k < picture_count; k++) {
        TextureSlot *s = &slots[k];
        if (!s->wanted) {
            if (s->state == DECODED) { drop_pixels(s); s->state = IDLE; }
            continue;
        }
        wanted++;
        if (s->state == DECODED && uploaded < UPLOAD_BYTES_PER_FRAME) {
            s->texture = texture_upload(s->pixels, s->w, s->h, s->repeats, s->smooth);
            uploaded += (size_t)s->w * s->h * 4;
            if (!s->keeps_pixels) drop_pixels(s);
            s->state = READY;
        }
        if (s->state == IDLE) { s->state = REQUESTED; pthread_cond_signal(&work_ready); }
        if (s->state == READY || s->state == FAILED) done++;     // a missing picture must not block the game
    }
    pthread_mutex_unlock(&lock);
    return wanted ? (float)done / wanted : 1.0f;
}

int32_t host_register_picture(const char *file, int32_t options) {
    slots[picture_count] = (TextureSlot){
        .file = strdup(file),
        .keeps_pixels = options & TEXTURE_KEEP_PIXELS, .repeats = options & TEXTURE_REPEAT, .smooth = options & TEXTURE_SMOOTH,
    };
    return picture_count++;
}
// Asks for a picture, or gives it up.
void host_want_picture(int32_t index, int32_t wanted) {
    pthread_mutex_lock(&lock);
    TextureSlot *s = &slots[index];
    s->wanted = wanted;
    if (wanted && s->state == IDLE) { s->state = REQUESTED; pthread_cond_signal(&work_ready); }
    if (!wanted && s->state == REQUESTED) s->state = IDLE;
    if (!wanted && (s->state == DECODED || s->state == READY)) {
        if (s->state == READY) UnloadTexture(s->texture);
        drop_pixels(s);
        s->state = IDLE;
    }
    pthread_mutex_unlock(&lock);
}
int32_t host_is_picture_ready(int32_t index) { return slots[index].state == READY; }
// Copies the pixels of a picture registered with TEXTURE_KEEP_PIXELS.
int32_t host_read_pixels(int32_t index, uint8_t *data, uint64_t size) {
    const TextureSlot *s = &slots[index];
    if (!s->pixels || size != (uint64_t)s->w * s->h * 4) return 0;
    memcpy(data, s->pixels, size);
    return 1;
}
// Turns a picture made by the game into a texture. Returns its index, -1 when there is no room.
int32_t host_upload_bitmap(int32_t w, int32_t h, const uint8_t *pixels, uint64_t size) {
    int k = picture_count + bitmap_count;
    if (k >= MAX_TEXTURES || size != (uint64_t)w * h * 4) return -1;
    bitmap_count++;
    slots[k] = (TextureSlot){ .state = READY, .w = w, .h = h, .texture = texture_upload(pixels, w, h, false, true) };
    return k;
}
