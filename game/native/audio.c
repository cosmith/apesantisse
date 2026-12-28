// Sound: recorded music that loops in two layers (base and danger), and the short synthesized notes of the sound effects.
// Same settings as the browser host, web/audio.js.
#include "host.h"
#include <math.h>
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define SAMPLE_RATE 48000
#define TWO_PI 6.2831853f
#define OVERHANG 0.5f              // each file runs half a second past both ends of its loop
#define MUSIC_VOLUME 0.5f
#define EFFECTS_VOLUME 2.2f
#define OPEN_CUTOFF 20000.0f       // the low-pass filter: open, and muffled as if behind a door during a pause
#define MUFFLED_CUTOFF 700.0f
enum { MAX_TRACKS = 64, MAX_VOICES = 8, MAX_NOTES = 96, TRACKS_IN_MEMORY = 4 };
enum { FOREVER = -1, NOTHING = -1 };

// A value that slides towards its target, without a click.
typedef struct { float value, target, rate; } Slide;
static void slide_to(Slide *s, float target, float seconds) {
    s->target = target;
    s->rate = 1 - expf(-1.0f / (SAMPLE_RATE * fmaxf(0.01f, seconds / 3)));
}
static inline float slide_next(Slide *s) { s->value += (s->target - s->value) * s->rate; return s->value; }

typedef enum { UNLOADED, REQUESTED, LOADED, MISSING } TrackState;
enum { BASE, DANGER, LAYER_COUNT };
typedef struct {
    char name[40];
    float seconds;
    bool has_danger;
    float *samples[LAYER_COUNT];   // stereo
    long frames[LAYER_COUNT];
    TrackState state;
    long last_request;
} Track;
// A track being played. frames_left is 0 when the voice is free.
typedef struct { int track; double position; Slide gain; long frames_left; bool is_jingle; } Voice;
typedef enum { SINE, SQUARE, TRIANGLE, SAWTOOTH } Waveform;
typedef struct { float from, to, duration, volume, time; Waveform wave; double phase; bool active; } Note;

static pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;        // protects everything below
static pthread_cond_t work_ready = PTHREAD_COND_INITIALIZER;
static Track tracks[MAX_TRACKS];
static int track_count = 0;
static Voice voices[MAX_VOICES];
static Note notes[MAX_NOTES];
static int wanted_track = NOTHING, wanted_jingle = NOTHING;
static int music_voice = NOTHING;
static float wanted_fade = 0.8f;
static Slide danger = { 0, 0, 0.001f }, volume = { MUSIC_VOLUME, MUSIC_VOLUME, 0.001f };
static Slide cutoff = { OPEN_CUTOFF, OPEN_CUTOFF, 0.001f }, muffle_gain = { 1, 1, 0.001f };
static long frames_until_music_returns = 0;                     // after a jingle
static long request_clock = 0;
static bool stopping = false, stream_open = false;
static AudioStream stream;

// ---------------------------------------------------------------- loading
static float *read_layer(const char *track, const char *layer, long *frames) {
    char path[1300];
    snprintf(path, sizeof path, "%smusique/%s_%s.mp3", files_assets_dir(), track, layer);
    Wave w = LoadWave(path);
    if (!w.data) return NULL;
    WaveFormat(&w, SAMPLE_RATE, 32, 2);
    *frames = w.frameCount;
    return w.data;
}
static bool is_playing(int track) {
    for (int v = 0; v < MAX_VOICES; v++) if (voices[v].track == track && voices[v].frames_left != 0) return true;
    return false;
}
// Only a few tracks stay in memory: each one weighs about 30 MB.
static void free_old_tracks(int just_loaded) {
    int loaded = 0;
    for (int i = 0; i < track_count; i++) loaded += tracks[i].state == LOADED;
    while (loaded > TRACKS_IN_MEMORY) {
        int oldest = NOTHING;
        for (int i = 0; i < track_count; i++) {
            if (tracks[i].state != LOADED || i == wanted_track || i == just_loaded || is_playing(i)) continue;
            if (oldest < 0 || tracks[i].last_request < tracks[oldest].last_request) oldest = i;
        }
        if (oldest < 0) return;
        for (int l = 0; l < LAYER_COUNT; l++) { free(tracks[oldest].samples[l]); tracks[oldest].samples[l] = NULL; }
        tracks[oldest].state = UNLOADED;
        loaded--;
    }
}
static void *loader_thread(void *unused) {
    (void)unused;
    pthread_mutex_lock(&lock);
    while (!stopping) {
        int k = NOTHING;
        for (int i = 0; i < track_count; i++) if (tracks[i].state == REQUESTED && (k < 0 || i == wanted_track)) k = i;
        if (k < 0) { pthread_cond_wait(&work_ready, &lock); continue; }
        Track *t = &tracks[k];
        pthread_mutex_unlock(&lock);
        long base_frames = 0, danger_frames = 0;
        float *base_samples = read_layer(t->name, "base", &base_frames);
        float *danger_samples = base_samples && t->has_danger ? read_layer(t->name, "danger", &danger_frames) : NULL;
        pthread_mutex_lock(&lock);
        t->samples[BASE] = base_samples; t->frames[BASE] = base_frames;
        t->samples[DANGER] = danger_samples; t->frames[DANGER] = danger_frames;
        t->state = base_samples ? LOADED : MISSING;
        free_old_tracks(k);
    }
    pthread_mutex_unlock(&lock);
    return NULL;
}
static void request(int track) {
    tracks[track].last_request = ++request_clock;
    if (tracks[track].state == LOADED || tracks[track].state == REQUESTED) return;
    tracks[track].state = REQUESTED;
    pthread_cond_signal(&work_ready);
}

// ---------------------------------------------------------------- voices
static int free_voice(void) {
    for (int i = 0; i < MAX_VOICES; i++) if (voices[i].frames_left == 0) return i;
    return MAX_VOICES - 1;
}
static void start_wanted_music(void) {
    if (wanted_track < 0 || tracks[wanted_track].state != LOADED) return;
    if (music_voice >= 0) {
        if (voices[music_voice].track == wanted_track) return;
        slide_to(&voices[music_voice].gain, 0, wanted_fade);
        voices[music_voice].frames_left = (long)(fmaxf(0.05f, wanted_fade) * 2 * SAMPLE_RATE);
    }
    music_voice = free_voice();
    voices[music_voice] = (Voice){ .track = wanted_track, .position = OVERHANG * SAMPLE_RATE, .frames_left = FOREVER };
    slide_to(&voices[music_voice].gain, 1, fminf(wanted_fade, 0.5f));
}
static void start_wanted_jingle(void) {
    if (wanted_jingle < 0 || tracks[wanted_jingle].state != LOADED) return;
    float seconds = tracks[wanted_jingle].seconds;
    voices[free_voice()] = (Voice){
        .track = wanted_jingle, .position = OVERHANG * SAMPLE_RATE, .gain = { 1, 1, 0.001f },
        .frames_left = (long)(seconds * SAMPLE_RATE), .is_jingle = true,
    };
    if (music_voice >= 0) {
        slide_to(&voices[music_voice].gain, 0, 0.15f);
        frames_until_music_returns = (long)(seconds * 0.6f * SAMPLE_RATE);
    }
    wanted_jingle = NOTHING;
}
// Adds the next frame of a voice to a stereo pair.
static void mix_voice(Voice *v, float danger_level, float *out) {
    const Track *t = &tracks[v->track];
    float gain = slide_next(&v->gain);
    long p = (long)v->position;
    for (int l = 0; l < LAYER_COUNT; l++) {
        if (!t->samples[l] || p >= t->frames[l]) continue;
        float level = l == DANGER ? gain * danger_level : gain;
        out[0] += t->samples[l][2 * p] * level;
        out[1] += t->samples[l][2 * p + 1] * level;
    }
    v->position += 1;
    if (!v->is_jingle && v->position >= (OVERHANG + t->seconds) * SAMPLE_RATE) v->position -= t->seconds * SAMPLE_RATE;
    if (v->frames_left > 0) v->frames_left--;
}

// ---------------------------------------------------------------- notes
// Softens the corner of a square or a sawtooth (PolyBLEP): sharp ones grate.
static double soften(double phase, double step) {
    if (phase < step) { double x = phase / step; return x + x - x * x - 1; }
    if (phase > 1 - step) { double x = (phase - 1) / step; return x * x + 2 * x + 1; }
    return 0;
}
static float wave_at(Waveform wave, double phase, double step) {
    float p = (float)phase;
    double half_later = phase < 0.5 ? phase + 0.5 : phase - 0.5;
    switch (wave) {
        case SINE: return sinf(TWO_PI * p);
        case TRIANGLE: return p < 0.25f ? 4 * p : p < 0.75f ? 2 - 4 * p : 4 * p - 4;
        case SQUARE: return (float)((phase < 0.5 ? 1 : -1) + soften(phase, step) - soften(half_later, step));
        default: return (float)(2 * half_later - 1 - soften(half_later, step));
    }
}
static float next_note_sample(Note *n) {
    float sample = 0;
    if (n->time >= 0) {
        float progress = n->time / n->duration;
        float frequency = n->from == n->to ? n->from : n->from * powf(n->to / n->from, progress);
        double step = frequency / SAMPLE_RATE;
        sample = wave_at(n->wave, n->phase, step) * n->volume * powf(0.0001f / n->volume, progress);
        n->phase += step;
        if (n->phase >= 1) n->phase -= 1;
    }
    n->time += 1.0f / SAMPLE_RATE;
    if (n->time >= n->duration) n->active = false;
    return sample;
}

// ---------------------------------------------------------------- the low-pass filter on the music
static struct { float b0, b1, b2, a1, a2, z1[2], z2[2]; } filter = { .b0 = 1 };
static void filter_tune(float frequency) {
    if (frequency > 19000) { filter.b0 = 1; filter.b1 = filter.b2 = filter.a1 = filter.a2 = 0; return; }
    float w = TWO_PI * frequency / SAMPLE_RATE, alpha = sinf(w) / (2 * 1.122f), c = cosf(w), n = 1 + alpha;
    filter.b0 = filter.b2 = (1 - c) / 2 / n;
    filter.b1 = (1 - c) / n;
    filter.a1 = -2 * c / n;
    filter.a2 = (1 - alpha) / n;
}
static float filter_next(int channel, float x) {
    float y = filter.b0 * x + filter.z1[channel];
    filter.z1[channel] = filter.b1 * x - filter.a1 * y + filter.z2[channel];
    filter.z2[channel] = filter.b2 * x - filter.a2 * y;
    return y;
}

// Called by the audio thread each time the speakers need more.
static void mix(void *buffer, unsigned int frames) {
    float *out = buffer;
    pthread_mutex_lock(&lock);
    start_wanted_music();
    start_wanted_jingle();
    for (unsigned i = 0; i < frames; i++) {
        float music[2] = { 0, 0 }, jingle[2] = { 0, 0 }, effects = 0;
        float danger_level = slide_next(&danger);
        if (frames_until_music_returns > 0 && --frames_until_music_returns == 0 && music_voice >= 0) slide_to(&voices[music_voice].gain, 1, 2.5f);
        for (int v = 0; v < MAX_VOICES; v++) if (voices[v].frames_left != 0) mix_voice(&voices[v], danger_level, voices[v].is_jingle ? jingle : music);
        for (int k = 0; k < MAX_NOTES; k++) if (notes[k].active) effects += next_note_sample(&notes[k]);
        float frequency = slide_next(&cutoff);
        if (i % 64 == 0) filter_tune(frequency);
        float muffle = slide_next(&muffle_gain), level = slide_next(&volume);
        for (int c = 0; c < 2; c++) {
            float s = (filter_next(c, music[c]) * muffle + jingle[c]) * level + effects * EFFECTS_VOLUME;
            out[2 * i + c] = fminf(fmaxf(s, -1), 1);
        }
    }
    pthread_mutex_unlock(&lock);
}

void audio_open(void) {
    InitAudioDevice();
    pthread_t thread;
    pthread_create(&thread, NULL, loader_thread, NULL);
    pthread_detach(thread);
    if (!IsAudioDeviceReady()) return;
    if (getenv("APESANTISSE_SILENT")) SetMasterVolume(0);
    SetAudioStreamBufferSizeDefault(1024);
    stream = LoadAudioStream(SAMPLE_RATE, 32, 2);
    SetAudioStreamCallback(stream, mix);
    PlayAudioStream(stream);
    stream_open = true;
}
void audio_close(void) {
    pthread_mutex_lock(&lock);
    stopping = true;
    pthread_cond_broadcast(&work_ready);
    pthread_mutex_unlock(&lock);
    if (stream_open) { StopAudioStream(stream); UnloadAudioStream(stream); }
    CloseAudioDevice();
}

// ---------------------------------------------------------------- what the game asks for
static void set_muffled(bool muffled) {
    slide_to(&cutoff, muffled ? MUFFLED_CUTOFF : OPEN_CUTOFF, 0.3f);
    slide_to(&muffle_gain, muffled ? 0.5f : 1, 0.3f);
}
int32_t host_register_track(const char *name, float seconds, int32_t has_danger) {
    Track *t = &tracks[track_count];
    snprintf(t->name, sizeof t->name, "%s", name);
    t->seconds = seconds;
    t->has_danger = has_danger;
    return track_count++;
}
// slide: how much the frequency changes by the end of the note, in Hz.
void host_play_note(float frequency, float duration, int32_t wave, float note_volume, float slide, float delay) {
    pthread_mutex_lock(&lock);
    for (int k = 0; k < MAX_NOTES; k++) {
        if (notes[k].active) continue;
        notes[k] = (Note){
            .from = frequency, .to = slide != 0 ? fmaxf(40, frequency + slide) : frequency,
            .duration = duration, .volume = note_volume, .time = -delay, .wave = wave, .active = true,
        };
        break;
    }
    pthread_mutex_unlock(&lock);
}
void host_play_music(int32_t track, float fade) {
    pthread_mutex_lock(&lock);
    set_muffled(false);
    if (wanted_track != track) {
        wanted_track = track;
        wanted_fade = fade;
        slide_to(&danger, 0, 0.1f);
        request(track);
    }
    pthread_mutex_unlock(&lock);
}
void host_stop_music(float fade) {
    pthread_mutex_lock(&lock);
    wanted_track = NOTHING;
    if (music_voice >= 0) {
        slide_to(&voices[music_voice].gain, 0, fade);
        voices[music_voice].frames_left = (long)(fade * 2 * SAMPLE_RATE) + 1;
        music_voice = NOTHING;
    }
    pthread_mutex_unlock(&lock);
}
// 0: base layer alone, 1: danger layer at full volume. It comes fast and goes slowly.
void host_set_danger(float level) {
    pthread_mutex_lock(&lock);
    slide_to(&danger, level, level > danger.target ? 0.5f : 2.5f);
    pthread_mutex_unlock(&lock);
}
void host_muffle_music(int32_t muffled) {
    pthread_mutex_lock(&lock);
    set_muffled(muffled);
    pthread_mutex_unlock(&lock);
}
void host_preload_music(int32_t track) {
    pthread_mutex_lock(&lock);
    request(track);
    pthread_mutex_unlock(&lock);
}
void host_play_jingle(int32_t track) {
    pthread_mutex_lock(&lock);
    wanted_jingle = track;
    request(track);
    pthread_mutex_unlock(&lock);
}
// Mutes the music and the jingles, not the sound effects.
void host_set_muted(int32_t muted) {
    pthread_mutex_lock(&lock);
    slide_to(&volume, muted ? 0 : MUSIC_VOLUME, 0.2f);
    pthread_mutex_unlock(&lock);
}
