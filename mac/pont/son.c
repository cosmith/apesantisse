// Le son : des morceaux enregistrés en deux couches qui tournent en boucle (la base et le danger), et les petites notes des bruitages.
// Les mêmes réglages que web/src/music.js et web/src/sfx.js.
#include "raylib.h"
#include <math.h>
#include <pthread.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

const char *ap_images_dossier(void);

#define HZ 48000
#define DEBORD 0.5f                // chaque fichier déborde d'une demi-seconde de chaque côté de la boucle
#define VOL_MUSIQUE 0.5f
#define VOL_BRUITS 2.2f

// Une valeur qui glisse vers son but, sans clic.
typedef struct { float v, but, k; } Glisse;
static void va(Glisse *g, float but, float s) { g->but = but; g->k = 1 - expf(-1.0f / (HZ * fmaxf(0.01f, s / 3))); }
static inline float suit(Glisse *g) { g->v += (g->but - g->v) * g->k; return g->v; }

typedef struct { char nom[40]; float secondes; bool danger; float *px[2]; long n[2]; int etat; long vu; } Morceau;   // etat : 0 rien, 1 demandé, 2 prêt, 3 raté
#define MAX_M 64
static Morceau M[MAX_M];
static int nb_m = 0;
typedef struct { int m; double pos; Glisse gain; long reste; bool fanfare; } Joue;      // reste : ce qu'il reste à jouer (-1 : toujours)
static Joue J[8];
typedef struct { float f0, f1, d, vol, t; int forme; double phase; bool la; } Note;
static Note N[96];
static pthread_mutex_t verrou = PTHREAD_MUTEX_INITIALIZER;
static pthread_cond_t du_travail = PTHREAD_COND_INITIALIZER;
static int voulu = -1, joue = -1, fanfare_voulue = -1;
static float fondu_voulu = 0.8f;
static Glisse danger = { 0, 0, 0.001f }, sortie = { VOL_MUSIQUE, VOL_MUSIQUE, 0.001f }, coupe = { 20000, 20000, 0.001f }, calme = { 1, 1, 0.001f };
static long sous_fanfare = 0, horloge = 0;
static bool fini = false, ouvert = false;
static AudioStream flux;

static float *lit(const char *nom, const char *couche, long *n) {
    char p[1300];
    snprintf(p, sizeof p, "%smusique/%s_%s.mp3", ap_images_dossier(), nom, couche);
    Wave w = LoadWave(p);
    if (!w.data) return NULL;
    WaveFormat(&w, HZ, 32, 2);
    *n = w.frameCount;
    return w.data;
}
static void *fil_musique(void *rien) {
    (void)rien;
    pthread_mutex_lock(&verrou);
    while (!fini) {
        int k = -1;
        for (int i = 0; i < nb_m; i++) if (M[i].etat == 1 && (k < 0 || i == voulu)) k = i;
        if (k < 0) { pthread_cond_wait(&du_travail, &verrou); continue; }
        pthread_mutex_unlock(&verrou);
        long n[2] = { 0, 0 };
        float *a = lit(M[k].nom, "base", &n[0]), *b = a && M[k].danger ? lit(M[k].nom, "danger", &n[1]) : NULL;
        pthread_mutex_lock(&verrou);
        M[k].px[0] = a; M[k].px[1] = b; M[k].n[0] = n[0]; M[k].n[1] = n[1];
        M[k].etat = a ? 2 : 3;
        // on garde peu de morceaux en mémoire : chacun pèse une trentaine de Mo
        int la = 0;
        for (int i = 0; i < nb_m; i++) la += M[i].etat == 2;
        while (la > 4) {
            int v = -1;
            for (int i = 0; i < nb_m; i++) {
                bool sert = i == voulu || i == k || M[i].etat != 2;
                for (int j = 0; j < 8; j++) sert = sert || (J[j].m == i && J[j].reste != 0);
                if (!sert && (v < 0 || M[i].vu < M[v].vu)) v = i;
            }
            if (v < 0) break;
            free(M[v].px[0]); free(M[v].px[1]);
            M[v].px[0] = M[v].px[1] = NULL; M[v].etat = 0; la--;
        }
    }
    pthread_mutex_unlock(&verrou);
    return NULL;
}
static void demande(int m) { M[m].vu = ++horloge; if (M[m].etat == 0 || M[m].etat == 3) { M[m].etat = 1; pthread_cond_signal(&du_travail); } }
static int place_libre(void) { for (int i = 0; i < 8; i++) if (J[i].reste == 0) return i; return 7; }

// Fait partir ce qui est demandé dès que c'est lu (appelé avec le verrou).
static void lance(void) {
    if (voulu >= 0 && (joue < 0 || J[joue].m != voulu) && M[voulu].etat == 2) {
        if (joue >= 0) { va(&J[joue].gain, 0, fondu_voulu); J[joue].reste = (long)(fmaxf(0.05f, fondu_voulu) * 2 * HZ); }
        joue = place_libre();
        J[joue] = (Joue){ .m = voulu, .pos = DEBORD * HZ, .reste = -1 };
        va(&J[joue].gain, 1, fminf(fondu_voulu, 0.5f));
    }
    if (fanfare_voulue >= 0 && M[fanfare_voulue].etat == 2) {
        int i = place_libre();
        J[i] = (Joue){ .m = fanfare_voulue, .pos = DEBORD * HZ, .gain = { 1, 1, 0.001f }, .reste = (long)(M[fanfare_voulue].secondes * HZ), .fanfare = true };
        if (joue >= 0) { va(&J[joue].gain, 0, 0.15f); sous_fanfare = (long)(M[fanfare_voulue].secondes * 0.6f * HZ); }
        fanfare_voulue = -1;
    }
}
static float forme(int f, double p, double dp) {
    float x = (float)p;
    if (f == 0) return sinf(6.2831853f * x);
    if (f == 2) return x < 0.25f ? 4 * x : x < 0.75f ? 2 - 4 * x : 4 * x - 4;
    // les angles du carré et de la scie sont adoucis, sinon ils grincent
    #define COIN(q) ((q) < dp ? ((q) / dp + (q) / dp - (q) / dp * (q) / dp - 1) : (q) > 1 - dp ? (((q) - 1) / dp * ((q) - 1) / dp + 2 * ((q) - 1) / dp + 1) : 0)
    if (f == 1) { double q = p < 0.5 ? p + 0.5 : p - 0.5; return (float)((p < 0.5 ? 1 : -1) + COIN(p) - COIN(q)); }
    double q = p < 0.5 ? p + 0.5 : p - 0.5;
    return (float)(2 * q - 1 - COIN(q));
}
static void melange(void *tampon, unsigned int images) {
    float *s = tampon;
    static float z1[2], z2[2];
    static float b0 = 1, b1 = 0, b2 = 0, a1 = 0, a2 = 0;
    pthread_mutex_lock(&verrou);
    lance();
    for (unsigned i = 0; i < images; i++) {
        float mus[2] = { 0, 0 }, fan[2] = { 0, 0 };
        float dg = suit(&danger);
        if (sous_fanfare > 0 && --sous_fanfare == 0 && joue >= 0) va(&J[joue].gain, 1, 2.5f);
        for (int j = 0; j < 8; j++) {
            Joue *q = &J[j];
            if (q->reste == 0) continue;
            Morceau *m = &M[q->m];
            float g = suit(&q->gain);
            long p = (long)q->pos;
            float *v = q->fanfare ? fan : mus;
            if (m->px[0] && p < m->n[0]) { v[0] += m->px[0][2 * p] * g; v[1] += m->px[0][2 * p + 1] * g; }
            if (m->px[1] && p < m->n[1]) { v[0] += m->px[1][2 * p] * g * dg; v[1] += m->px[1][2 * p + 1] * g * dg; }
            q->pos += 1;
            if (!q->fanfare && q->pos >= (DEBORD + m->secondes) * HZ) q->pos -= m->secondes * HZ;
            if (q->reste > 0) q->reste--;
        }
        // pendant la pause, la musique continue tout bas, comme derrière une porte
        float fc = suit(&coupe);
        if (i % 64 == 0) {
            if (fc > 19000) { b0 = 1; b1 = b2 = a1 = a2 = 0; }
            else {
                float w = 6.2831853f * fc / HZ, al = sinf(w) / (2 * 1.122f), c = cosf(w), n = 1 + al;
                b0 = b2 = (1 - c) / 2 / n; b1 = (1 - c) / n; a1 = -2 * c / n; a2 = (1 - al) / n;
            }
        }
        float cal = suit(&calme), vol = suit(&sortie), br = 0;
        for (int k = 0; k < 96; k++) {
            Note *n = &N[k];
            if (!n->la) continue;
            if (n->t >= 0) {
                float a = n->t / n->d;
                float f = n->f0 == n->f1 ? n->f0 : n->f0 * powf(n->f1 / n->f0, a);
                br += forme(n->forme, n->phase, f / HZ) * n->vol * powf(0.0001f / n->vol, a);
                n->phase += f / HZ; if (n->phase >= 1) n->phase -= 1;
            }
            n->t += 1.0f / HZ;
            if (n->t >= n->d) n->la = false;
        }
        for (int c = 0; c < 2; c++) {
            float x = mus[c], y = b0 * x + z1[c];
            z1[c] = b1 * x - a1 * y + z2[c]; z2[c] = b2 * x - a2 * y;
            float t = (y * cal + fan[c]) * vol + br * VOL_BRUITS;
            s[2 * i + c] = t > 1 ? 1 : t < -1 ? -1 : t;
        }
    }
    pthread_mutex_unlock(&verrou);
}

void ap_son_ouvre(void) {
    InitAudioDevice();
    pthread_t f; pthread_create(&f, NULL, fil_musique, NULL); pthread_detach(f);
    if (!IsAudioDeviceReady()) return;
    if (getenv("APESANTISSE_SILENCE")) SetMasterVolume(0);      // pour les essais, la nuit
    ouvert = true;
    SetAudioStreamBufferSizeDefault(1024);
    flux = LoadAudioStream(HZ, 32, 2);
    SetAudioStreamCallback(flux, melange);
    PlayAudioStream(flux);
}
void ap_son_ferme(void) {
    if (ouvert) { StopAudioStream(flux); UnloadAudioStream(flux); }
    CloseAudioDevice();
}
int32_t ap_morceau(const char *nom, float secondes, int32_t couche) {
    Morceau *m = &M[nb_m];
    snprintf(m->nom, sizeof m->nom, "%s", nom);
    m->secondes = secondes; m->danger = couche;
    return nb_m++;
}
void ap_note(float f, float d, int32_t forme_, float vol, float gliss, float retard) {
    pthread_mutex_lock(&verrou);
    for (int k = 0; k < 96; k++) if (!N[k].la) {
        N[k] = (Note){ .f0 = f, .f1 = gliss != 0 ? fmaxf(40, f + gliss) : f, .d = d, .vol = vol, .t = -retard, .forme = forme_, .la = true };
        break;
    }
    pthread_mutex_unlock(&verrou);
}
static void etouffe(bool oui) { va(&coupe, oui ? 700 : 20000, 0.3f); va(&calme, oui ? 0.5f : 1, 0.3f); }
void ap_musique(int32_t m, float fondu) {
    pthread_mutex_lock(&verrou);
    etouffe(false);
    if (voulu != m) { voulu = m; fondu_voulu = fondu; va(&danger, 0, 0.1f); demande(m); }
    pthread_mutex_unlock(&verrou);
}
void ap_silence(float fondu) {
    pthread_mutex_lock(&verrou);
    voulu = -1;
    if (joue >= 0) { va(&J[joue].gain, 0, fondu); J[joue].reste = (long)(fondu * 2 * HZ) + 1; joue = -1; }
    pthread_mutex_unlock(&verrou);
}
void ap_danger(float v) { pthread_mutex_lock(&verrou); va(&danger, v, v > danger.but ? 0.5f : 2.5f); pthread_mutex_unlock(&verrou); }
void ap_etouffe(int32_t oui) { pthread_mutex_lock(&verrou); etouffe(oui); pthread_mutex_unlock(&verrou); }
void ap_prepare(int32_t m) { pthread_mutex_lock(&verrou); demande(m); pthread_mutex_unlock(&verrou); }
void ap_fanfare(int32_t m) { pthread_mutex_lock(&verrou); fanfare_voulue = m; demande(m); pthread_mutex_unlock(&verrou); }
void ap_muet(int32_t oui) { pthread_mutex_lock(&verrou); va(&sortie, oui ? 0 : VOL_MUSIQUE, 0.2f); pthread_mutex_unlock(&verrou); }
// Pour les essais : fabrique le son sans haut-parleur.
void ap_son_essai(float *s, uint64_t n) { melange(s, (unsigned)(n / 2)); }
