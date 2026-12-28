// Entre le jeu (en Blood) et l'ordinateur : la fenêtre, les images, les lettres, le clavier, la souris, les fichiers.
// Aucune règle du jeu ici. Le son est dans son.c. Bâti sur raylib (fenêtre, OpenGL) et libwebp (images).
#include "raylib.h"
#include "rlgl.h"
#include "webp/decode.h"
#include <math.h>
#include <pthread.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <unistd.h>

#define STBTT_STATIC
#define STB_TRUETYPE_IMPLEMENTATION
#include "stb_truetype.h"

#define LARGE 1920.0f
#define HAUTE 1080.0f

void ap_son_ouvre(void);
void ap_son_ferme(void);

// ---------------------------------------------------------------- les dossiers
static char dossier_images[1024], dossier_parties[1024], dossier_polices[1024];
static bool existe(const char *p) { struct stat s; return stat(p, &s) == 0; }

static void trouve_dossiers(void) {
    const char *ici = GetApplicationDirectory(), *env = getenv("APESANTISSE_IMAGES");
    // dans l'application Mac : Contents/Resources ; pendant qu'on y travaille : le dossier web du dépôt
    const char *choix[] = { "../Resources/", "", "../", "../../", "../../../" };
    char p[1024];
    dossier_images[0] = dossier_polices[0] = 0;
    if (env) snprintf(dossier_images, sizeof dossier_images, "%s/", env);
    for (int i = 0; i < 5; i++) {
        snprintf(p, sizeof p, "%s%sassets/musique", ici, choix[i]);
        if (!dossier_images[0] && existe(p)) snprintf(dossier_images, sizeof dossier_images, "%s%sassets/", ici, choix[i]);
        snprintf(p, sizeof p, "%s%sweb/assets/musique", ici, choix[i]);
        if (!dossier_images[0] && existe(p)) snprintf(dossier_images, sizeof dossier_images, "%s%sweb/assets/", ici, choix[i]);
        snprintf(p, sizeof p, "%s%spolices/jeu_700.ttf", ici, choix[i]);
        if (!dossier_polices[0] && existe(p)) snprintf(dossier_polices, sizeof dossier_polices, "%s%spolices/", ici, choix[i]);
        snprintf(p, sizeof p, "%s%smac/polices/jeu_700.ttf", ici, choix[i]);
        if (!dossier_polices[0] && existe(p)) snprintf(dossier_polices, sizeof dossier_polices, "%s%smac/polices/", ici, choix[i]);
    }
    const char *a = getenv("APESANTISSE_PARTIES"), *maison = getenv("HOME");
    if (a) snprintf(dossier_parties, sizeof dossier_parties, "%s", a);
    else {
        if (!maison) maison = ".";
#ifdef __APPLE__
        snprintf(dossier_parties, sizeof dossier_parties, "%s/Library/Application Support/Apesantisse", maison);
#else
        snprintf(p, sizeof p, "%s/.local", maison); mkdir(p, 0755);
        snprintf(p, sizeof p, "%s/.local/share", maison); mkdir(p, 0755);
        snprintf(dossier_parties, sizeof dossier_parties, "%s/.local/share/apesantisse", maison);
#endif
    }
    mkdir(dossier_parties, 0755);
}
const char *ap_images_dossier(void) { return dossier_images; }

// Un petit fichier de la partie. Écrit d'abord à côté, puis mis à sa place : une coupure de courant ne l'abîme pas.
int32_t ap_ecrit(const char *nom, const uint8_t *d, uint64_t n) {
    char p[1200], q[1200];
    snprintf(p, sizeof p, "%s/%s", dossier_parties, nom);
    snprintf(q, sizeof q, "%s.nouveau", p);
    FILE *f = fopen(q, "wb");
    if (!f) return 0;
    bool ok = fwrite(d, 1, n, f) == n;
    ok = fclose(f) == 0 && ok;
    return ok && rename(q, p) == 0;
}
int32_t ap_lit(const char *nom, uint8_t *d, uint64_t n) {
    char p[1200];
    snprintf(p, sizeof p, "%s/%s", dossier_parties, nom);
    FILE *f = fopen(p, "rb");
    if (!f) return -1;
    size_t lu = fread(d, 1, n, f);
    fclose(f);
    return (int32_t)lu;
}

// ---------------------------------------------------------------- les images : lues par des fils à part, montrées quand elles sont prêtes
enum { RIEN, DEMANDEE, EN_COURS, LUE, PRETE, RATEE };
typedef struct { char *fichier; int etat; bool voulue, garde, repete, douce; int w, h; uint8_t *px; Texture2D tex; } Img;
#define MAX_TEX 16384
static Img I[MAX_TEX];
static int nb_img = 0;             // jusqu'où vont les images ; après, les dessins faits par le jeu
static pthread_mutex_t verrou = PTHREAD_MUTEX_INITIALIZER;
static pthread_cond_t du_travail = PTHREAD_COND_INITIALIZER;
static bool fin_du_jeu = false;

static uint8_t *lit_webp(const char *fichier, int *w, int *h) {
    char p[1400];
    snprintf(p, sizeof p, "%s%s", dossier_images, fichier);
    FILE *f = fopen(p, "rb");
    if (!f) return NULL;
    fseek(f, 0, SEEK_END); long n = ftell(f); fseek(f, 0, SEEK_SET);
    uint8_t *d = malloc(n > 0 ? n : 1), *px = NULL;
    WebPDecoderConfig c;
    if (d && fread(d, 1, n, f) == (size_t)n && WebPInitDecoderConfig(&c)) {
        c.output.colorspace = MODE_rgbA;           // déjà multipliée par sa transparence
        if (WebPDecode(d, n, &c) == VP8_STATUS_OK) {
            *w = c.output.width; *h = c.output.height;
            px = malloc((size_t)*w * *h * 4);
            if (px) for (int y = 0; y < *h; y++) memcpy(px + (size_t)y * *w * 4, c.output.u.RGBA.rgba + (size_t)y * c.output.u.RGBA.stride, (size_t)*w * 4);
            WebPFreeDecBuffer(&c.output);
        }
    }
    free(d); fclose(f);
    return px;
}
static void *fil_images(void *rien) {
    (void)rien;
    pthread_mutex_lock(&verrou);
    while (!fin_du_jeu) {
        int k = -1;
        for (int i = 0; i < nb_img; i++) if (I[i].etat == DEMANDEE && I[i].voulue) { k = i; break; }
        if (k < 0) { pthread_cond_wait(&du_travail, &verrou); continue; }
        I[k].etat = EN_COURS;
        pthread_mutex_unlock(&verrou);
        int w = 0, h = 0;
        uint8_t *px = lit_webp(I[k].fichier, &w, &h);
        pthread_mutex_lock(&verrou);
        I[k].px = px; I[k].w = w; I[k].h = h;
        I[k].etat = px ? LUE : RATEE;
    }
    pthread_mutex_unlock(&verrou);
    return NULL;
}
static Texture2D monte(const uint8_t *px, int w, int h, bool repete, bool douce) {
    Texture2D t = LoadTextureFromImage((Image){ (void *)px, w, h, 1, PIXELFORMAT_UNCOMPRESSED_R8G8B8A8 });
    if (douce && w > 1 && h > 1) { GenTextureMipmaps(&t); SetTextureFilter(t, TEXTURE_FILTER_TRILINEAR); }
    else SetTextureFilter(t, TEXTURE_FILTER_BILINEAR);
    rlTextureParameters(t.id, RL_TEXTURE_WRAP_S, repete ? RL_TEXTURE_WRAP_REPEAT : RL_TEXTURE_WRAP_CLAMP);
    rlTextureParameters(t.id, RL_TEXTURE_WRAP_T, RL_TEXTURE_WRAP_CLAMP);
    return t;
}
// options : 1 garder ses pixels, 2 se répète, 4 rétrécie en douceur
int32_t ap_image(const char *fichier, int32_t options) {
    Img *i = &I[nb_img];
    i->fichier = strdup(fichier);
    i->garde = options & 1; i->repete = options & 2; i->douce = options & 4;
    return nb_img++;
}
void ap_veut(int32_t k, int32_t oui) {
    pthread_mutex_lock(&verrou);
    Img *i = &I[k];
    i->voulue = oui;
    if (oui && i->etat == RIEN) { i->etat = DEMANDEE; pthread_cond_signal(&du_travail); }
    if (!oui) {
        if (i->etat == DEMANDEE) i->etat = RIEN;
        if (i->etat == LUE || i->etat == PRETE) {
            if (i->etat == PRETE) UnloadTexture(i->tex);
            free(i->px); i->px = NULL; i->etat = RIEN;
        }
    }
    pthread_mutex_unlock(&verrou);
}
// Donne à la carte graphique les images qui viennent d'être lues, un peu à chaque fois. Rend la part des images voulues qui sont prêtes.
static float avance_images(void) {
    int voulues = 0, pretes = 0; size_t donne = 0;
    pthread_mutex_lock(&verrou);
    for (int k = 0; k < nb_img; k++) {
        Img *i = &I[k];
        if (!i->voulue) { if (i->etat == LUE) { free(i->px); i->px = NULL; i->etat = RIEN; } continue; }
        voulues++;
        if (i->etat == LUE && donne < 40u << 20) {
            i->tex = monte(i->px, i->w, i->h, i->repete, i->douce);
            donne += (size_t)i->w * i->h * 4;
            if (!i->garde) { free(i->px); i->px = NULL; }
            i->etat = PRETE;
        }
        if (i->etat == RIEN) { i->etat = DEMANDEE; pthread_cond_signal(&du_travail); }
        if (i->etat == PRETE || i->etat == RATEE) pretes++;
    }
    pthread_mutex_unlock(&verrou);
    return voulues ? (float)pretes / voulues : 1.0f;
}
int32_t ap_prete(int32_t k) { return I[k].etat == PRETE; }
int32_t ap_ratees(void) { int n = 0; for (int k = 0; k < nb_img; k++) n += I[k].etat == RATEE && I[k].voulue; return n; }
void ap_reessaie(void) {
    pthread_mutex_lock(&verrou);
    for (int k = 0; k < nb_img; k++) if (I[k].etat == RATEE) I[k].etat = DEMANDEE;
    pthread_cond_broadcast(&du_travail);
    pthread_mutex_unlock(&verrou);
}
// Les pixels d'une image gardée.
int32_t ap_pixels(int32_t k, uint8_t *d, uint64_t n) {
    if (!I[k].px || n != (uint64_t)I[k].w * I[k].h * 4) return 0;
    memcpy(d, I[k].px, n);
    return 1;
}
// Une image faite par le jeu.
static int nb_dessins = 0;
int32_t ap_dessin(int32_t w, int32_t h, const uint8_t *px, uint64_t n) {
    int k = nb_img + nb_dessins;
    if (k >= MAX_TEX || n != (uint64_t)w * h * 4) return -1;
    nb_dessins++;
    I[k] = (Img){ .etat = PRETE, .w = w, .h = h, .tex = monte(px, w, h, false, true) };
    return k;
}

// ---------------------------------------------------------------- les lettres
static stbtt_fontinfo police[3];
static uint8_t *police_px[3];
#define PAGE 2048
typedef struct { int c, w, h; int page; float x0, y0, x1, y1, u0, v0, u1, v1; } Lettre;
#define TABLE 8192
static Lettre L[TABLE];
static bool L_la[TABLE];
static int nb_lettres = 0, nb_pages = 0, px_x = 1, px_y = 1, px_h = 0;
static Texture2D pages[16];
static float densite = 0;

static void vide_lettres(void) {
    for (int i = 0; i < nb_pages; i++) UnloadTexture(pages[i]);
    nb_pages = nb_lettres = 0; px_x = px_y = 1; px_h = 0;
    memset(L_la, 0, sizeof L_la);
}
static bool range(int w, int h) {
    if (px_x + w + 1 > PAGE) { px_x = 1; px_y += px_h + 1; px_h = 0; }
    if (nb_pages == 0 || px_y + h + 1 > PAGE) {
        if (nb_pages == 16) return false;
        uint8_t *z = calloc(PAGE * PAGE, 4);
        pages[nb_pages++] = monte(z, PAGE, PAGE, false, false);
        free(z);
        px_x = px_y = 1; px_h = 0;
    }
    if (h > px_h) px_h = h;
    return true;
}
// La couverture d'une lettre épaissie de « ep » de chaque côté (en pixels). À libérer.
static uint8_t *lettre_epaisse(int graisse, int c, float px, float ep, int *w, int *h, int *x, int *y) {
    stbtt_fontinfo *f = &police[graisse];
    float e = stbtt_ScaleForMappingEmToPixels(f, px);
    if (ep <= 0) {
        uint8_t *b = stbtt_GetCodepointBitmap(f, e, e, c, w, h, x, y), *r = b ? malloc((size_t)*w * *h) : NULL;
        if (r) memcpy(r, b, (size_t)*w * *h);
        if (b) stbtt_FreeBitmap(b, NULL);
        return r;
    }
    int bord = (int)ceilf(ep + 1.5f);
    float pas = 127.0f / (ep + 1.5f);
    uint8_t *b = stbtt_GetCodepointSDF(f, e, c, bord, 128, pas, w, h, x, y), *r = b ? malloc((size_t)*w * *h) : NULL;
    if (r) for (int i = 0; i < *w * *h; i++) {
        float v = (b[i] - 128) / pas + ep + 0.5f;
        r[i] = v <= 0 ? 0 : v >= 1 ? 255 : (uint8_t)(v * 255 + 0.5f);
    }
    if (b) stbtt_FreeSDF(b, NULL);
    return r;
}
static Lettre *lettre(int c, int w, int h) {
    unsigned k = ((unsigned)c * 2654435761u ^ (unsigned)w * 40503u ^ (unsigned)h * 97u) % TABLE;
    while (L_la[k]) { if (L[k].c == c && L[k].w == w && L[k].h == h) return &L[k]; k = (k + 1) % TABLE; }
    if (nb_lettres > TABLE - 100) return NULL;
    nb_lettres++; L_la[k] = true;
    Lettre *l = &L[k];
    *l = (Lettre){ .c = c, .w = w, .h = h, .page = -1 };
    int lw, lh, lx, ly;
    float ep = (w / 4) / 4.0f / 2.0f * densite;
    uint8_t *b = lettre_epaisse(w % 4, c, h / 4.0f * densite, ep, &lw, &lh, &lx, &ly);
    if (b && lw > 0 && lh > 0 && range(lw, lh)) {
        uint8_t *q = malloc((size_t)lw * lh * 4);
        for (int i = 0; i < lw * lh; i++) memset(q + i * 4, b[i], 4);
        UpdateTextureRec(pages[nb_pages - 1], (Rectangle){ px_x, px_y, lw, lh }, q);
        free(q);
        l->page = nb_pages - 1;
        l->x0 = lx / densite; l->y0 = ly / densite; l->x1 = (lx + lw) / densite; l->y1 = (ly + lh) / densite;
        l->u0 = (float)px_x / PAGE; l->v0 = (float)px_y / PAGE; l->u1 = (float)(px_x + lw) / PAGE; l->v1 = (float)(px_y + lh) / PAGE;
        px_x += lw + 1;
    }
    free(b);
    return l;
}
// Une lettre très grasse, épaissie, en niveaux de gris : pour modeler les titres. infos : largeur, hauteur, coin x et y. Rend le nombre de pixels.
static uint8_t *grise = NULL;
int32_t ap_lettre(uint32_t c, float taille, float ep, int32_t *infos) {
    int w = 0, h = 0, x = 0, y = 0;
    free(grise);
    grise = lettre_epaisse(2, (int)c, taille, ep, &w, &h, &x, &y);
    if (!grise) w = h = 0;
    infos[0] = w; infos[1] = h; infos[2] = x; infos[3] = y;
    return w * h;
}
void ap_lettre_pixels(uint8_t *d, uint64_t n) { if (grise) memcpy(d, grise, n); }
static void ouvre_polices(void) {
    const char *noms[3] = { "jeu_500.ttf", "jeu_700.ttf", "jeu_800.ttf" };
    for (int i = 0; i < 3; i++) {
        char p[1200]; int n = 0;
        snprintf(p, sizeof p, "%s%s", dossier_polices, noms[i]);
        police_px[i] = LoadFileData(p, &n);
        if (!police_px[i] || !stbtt_InitFont(&police[i], police_px[i], 0)) { fprintf(stderr, "police introuvable : %s\n", p); exit(1); }
    }
}

// ---------------------------------------------------------------- la fenêtre
static Shader ombreur;
static int place_masque;
static const char *SOMMETS =
    "#version 330\n"
    "in vec3 vertexPosition; in vec2 vertexTexCoord; in vec3 vertexNormal; in vec4 vertexColor;\n"
    "uniform mat4 mvp; out vec2 uv; out vec4 teinte; out vec2 lieu; out vec2 mode;\n"
    "void main() { uv = vertexTexCoord; teinte = vertexColor; lieu = vertexPosition.xy; mode = vertexNormal.xy; gl_Position = mvp * vec4(vertexPosition, 1.0); }\n";
static const char *PIXELS =
    "#version 330\n"
    "in vec2 uv; in vec4 teinte; in vec2 lieu; in vec2 mode; out vec4 sortie;\n"
    "uniform sampler2D texture0; uniform vec4 masque;\n"
    "void main() {\n"
    "    vec4 t = texture(texture0, uv);\n"
    "    vec4 c = mode.x > 0.5 ? teinte * t.a : teinte * t;\n"
    "    if (mode.y > 0.5) {\n"
    "        if (lieu.x < masque.x || lieu.x > masque.x + masque.z) discard;\n"
    "        c *= clamp(min((lieu.y - masque.y) / 12.0, (masque.y + masque.w - lieu.y) / 46.0), 0.0, 1.0);\n"
    "    }\n"
    "    sortie = c;\n"
    "}\n";
static float zoom = 1, marge_x = 0, marge_y = 0, bord = 0;      // bord : ce qu'on montre en plus en haut et en bas sur un écran plus haut que 16/9
static double avant = 0, retard = 0;

static void cadre(void) {
    int w = GetRenderWidth(), h = GetRenderHeight();
    zoom = fminf(w / LARGE, h / HAUTE);
    // à trois pixels près, on remplit la fenêtre plutôt que de laisser un filet noir
    if (w - LARGE * zoom < 6 && h - HAUTE * zoom < 6) zoom = fmaxf(w / LARGE, h / HAUTE);
    marge_x = (w - LARGE * zoom) / 2; marge_y = (h - HAUTE * zoom) / 2;
    bord = fminf(fmaxf(marge_y / zoom, 0), 180);
    if (fabsf(zoom - densite) > 0.001f) { densite = zoom; vide_lettres(); }
}

// ---------- un essai sans personne au clavier : un fichier dit quoi faire et quand (APESANTISSE_ESSAI)
typedef struct { long image; char quoi[16], arg[200]; float x, y; } Ordre;
static Ordre *essai = NULL;
static int nb_essai = 0, rang_essai = 0;
static long image_essai = 0;
static bool essai_bas[20];
static float essai_x = -1, essai_y = -1;
static void lit_essai(void) {
    const char *p = getenv("APESANTISSE_ESSAI");
    FILE *f = p ? fopen(p, "r") : NULL;
    if (!f) return;
    char l[400];
    essai = calloc(20000, sizeof *essai);
    while (fgets(l, sizeof l, f) && nb_essai < 20000) {
        Ordre *o = &essai[nb_essai];
        o->x = o->y = 0;
        if (sscanf(l, "%ld %15s %199s", &o->image, o->quoi, o->arg) >= 2) { sscanf(l, "%*d %*s %f %f", &o->x, &o->y); nb_essai++; }
    }
    fclose(f);
}

void ap_ouvre(const char *titre) {
    trouve_dossiers();
    lit_essai();
    SetTraceLogLevel(LOG_WARNING);
    SetConfigFlags(FLAG_WINDOW_RESIZABLE | FLAG_WINDOW_HIGHDPI | FLAG_VSYNC_HINT);
    int w = 1280, h = 720;
    const char *t = getenv("APESANTISSE_TAILLE");
    if (t) sscanf(t, "%dx%d", &w, &h);
    InitWindow(w, h, titre);
    if (!t) {
        // la plus grande fenêtre qui tient dans l'écran
        int m = GetCurrentMonitor(), ew = GetMonitorWidth(m), eh = GetMonitorHeight(m) - 110;
        float e = fminf(ew / LARGE, eh / HAUTE);
        w = (int)(LARGE * e); h = (int)(HAUTE * e);
        SetWindowSize(w, h);
        SetWindowPosition((ew - w) / 2, 60);
    }
    SetExitKey(0);
    ouvre_polices();
    ombreur = LoadShaderFromMemory(SOMMETS, PIXELS);
    place_masque = GetShaderLocation(ombreur, "masque");
    for (int i = 0; i < 3; i++) { pthread_t f; pthread_create(&f, NULL, fil_images, NULL); pthread_detach(f); }
    if (!essai) SetTargetFPS(120);     // au cas où l'écran ne donne pas le rythme
    ap_son_ouvre();
    cadre();
    avant = GetTime();
}
void ap_ferme(void) {
    ap_son_ferme();
    pthread_mutex_lock(&verrou); fin_du_jeu = true; pthread_cond_broadcast(&du_travail); pthread_mutex_unlock(&verrou);
    CloseWindow();
}
#ifdef __APPLE__
#include <objc/message.h>
#include <objc/runtime.h>
// Sans cela, la barre des menus et le Dock restent par-dessus la fenêtre.
static void cache_barres(bool oui) {
    id app = ((id (*)(Class, SEL))objc_msgSend)(objc_getClass("NSApplication"), sel_registerName("sharedApplication"));
    unsigned long options = oui ? 1 << 1 | 1 << 3 : 0;      // NSApplicationPresentationHideDock | NSApplicationPresentationHideMenuBar
    ((void (*)(id, SEL, unsigned long))objc_msgSend)(app, sel_registerName("setPresentationOptions:"), options);
}
#else
static void cache_barres(bool oui) { (void)oui; }
#endif
void ap_plein_ecran(void) {
    cache_barres(!IsWindowState(FLAG_BORDERLESS_WINDOWED_MODE));
    ToggleBorderlessWindowed();
#ifdef __APPLE__
    // macOS redescend la fenêtre sous l'encoche : on la remet en haut de l'écran
    if (IsWindowState(FLAG_BORDERLESS_WINDOWED_MODE)) {
        Vector2 coin = GetMonitorPosition(GetCurrentMonitor());
        SetWindowPosition((int)coin.x, (int)coin.y);
    }
#endif
}
void ap_souris(int32_t main) { SetMouseCursor(main ? MOUSE_CURSOR_POINTING_HAND : MOUSE_CURSOR_DEFAULT); }

// ---------------------------------------------------------------- le clavier et la souris
static const int TOUCHES[20] = { KEY_A, KEY_D, KEY_W, KEY_S, KEY_TAB, KEY_Q, KEY_LEFT, KEY_RIGHT, KEY_UP, KEY_DOWN, KEY_ENTER, KEY_RIGHT_SHIFT, KEY_SLASH,
    KEY_ESCAPE, KEY_SPACE, KEY_B, KEY_C, KEY_M, KEY_BACKSPACE, KEY_DELETE };
static bool vient[20], repete[20], clic = false;
static float molette = 0;
static int lettres[16], nb_tapees = 0, niveau_essai = 0;
static float va_x = 0, va_y = 0;      // essai : les héros sont posés là

// Prépare une image : lit les touches, avance les images. e : ce qu'il faut au jeu (voir mac/bureau/principal.blood). Rend combien de pas de 1/60 s jouer.
int32_t ap_debut(float *e, uint64_t n) {
    (void)n;
    cadre();
    float charge = avance_images();
    bool commande = IsKeyDown(KEY_LEFT_SUPER) || IsKeyDown(KEY_RIGHT_SUPER);
    for (int i = 0; i < 20; i++) {
        if (commande) continue;
        if (IsKeyPressed(TOUCHES[i])) vient[i] = repete[i] = true;
        if (IsKeyPressedRepeat(TOUCHES[i])) repete[i] = true;
    }
    if (IsKeyPressed(KEY_KP_ENTER)) vient[10] = repete[10] = true;
    if (IsMouseButtonPressed(MOUSE_BUTTON_LEFT)) clic = true;
    molette += GetMouseWheelMove();
    for (int c; (c = GetCharPressed()) != 0; ) if (nb_tapees < 16 && !commande) lettres[nb_tapees++] = c;

    int pas;
    double t = GetTime(), dt = t - avant;
    avant = t;
    if (essai) pas = 1;
    else {
        // un écran à 60 images par seconde donne exactement un pas à chaque fois ; ailleurs, on rattrape
        if (fabs(dt - 1 / 60.0) < 0.003) { pas = 1; retard = 0; }
        else { retard += dt; pas = (int)(retard * 60); retard -= pas / 60.0; if (pas > 4) { pas = 4; retard = 0; } }
        if (IsWindowMinimized()) pas = 0;
    }
    if (essai && charge >= 1) {
        for (; rang_essai < nb_essai && essai[rang_essai].image <= image_essai; rang_essai++) {
            Ordre *o = &essai[rang_essai];
            if (!strcmp(o->quoi, "bas")) { int k = atoi(o->arg); essai_bas[k] = vient[k] = repete[k] = true; }
            else if (!strcmp(o->quoi, "haut")) essai_bas[atoi(o->arg)] = false;
            else if (!strcmp(o->quoi, "souris")) { essai_x = o->x; essai_y = o->y; }
            else if (!strcmp(o->quoi, "clic")) { essai_x = o->x; essai_y = o->y; clic = true; }
            else if (!strcmp(o->quoi, "niveau")) niveau_essai = atoi(o->arg) + 1;
            else if (!strcmp(o->quoi, "va")) { va_x = o->x; va_y = o->y; }
            else if (!strcmp(o->quoi, "ecris")) for (int k = 0, n; o->arg[k] && nb_tapees < 16; k += n) lettres[nb_tapees++] = GetCodepointNext(o->arg + k, &n);
        }
        image_essai++;
    }
    for (int i = 0; i < 20; i++) e[i] = essai ? essai_bas[i] : !commande && (IsKeyDown(TOUCHES[i]) || (i == 10 && IsKeyDown(KEY_KP_ENTER)));
    float dpi = GetScreenWidth() > 0 ? (float)GetRenderWidth() / GetScreenWidth() : 1;
    Vector2 m = GetMousePosition();
    e[60] = essai ? essai_x : (m.x * dpi - marge_x) / zoom;
    e[61] = essai ? essai_y : (m.y * dpi - marge_y) / zoom;
    e[63] = IsMouseButtonDown(MOUSE_BUTTON_LEFT);
    e[82] = charge;
    e[83] = IsWindowState(FLAG_BORDERLESS_WINDOWED_MODE);
    e[84] = WindowShouldClose();
    e[85] = 0;
    if (pas == 0) return 0;
    for (int i = 0; i < 20; i++) { e[20 + i] = vient[i]; e[40 + i] = repete[i]; vient[i] = repete[i] = false; }
    e[62] = clic; e[64] = molette; e[65] = nb_tapees; e[85] = niveau_essai; e[88] = bord; e[86] = va_x; e[87] = va_y;
    for (int i = 0; i < nb_tapees; i++) e[66 + i] = lettres[i];
    clic = false; molette = 0; nb_tapees = 0; niveau_essai = 0; va_x = 0;
    return pas;
}

// ---------------------------------------------------------------- dessiner
// Chaque trait : texture, mode (1 plein, 2 masqué, 4 lumière), matrice (6), rectangle (4), morceau de texture (4), couleur (4). Texture -1 : une lettre.
#define CHAMPS 20
void ap_dessine(const float *t, uint64_t n, const float *masque, uint32_t fond) {
    BeginDrawing();
    ClearBackground(BLACK);
    float ech = 1;
#ifdef __APPLE__
    ech = GetWindowScaleDPI().x;      // sur Mac, raylib dessine en points et non en pixels (2 pixels par point en Retina)
#endif
    BeginMode2D((Camera2D){ .offset = { marge_x / ech, marge_y / ech }, .zoom = zoom / ech });
    rlDrawRenderBatchActive();
    rlEnableScissorTest();
    rlScissor((int)marge_x, (int)(marge_y - bord * zoom), (int)ceilf(LARGE * zoom), (int)ceilf((HAUTE + 2 * bord) * zoom) + 1);
    DrawRectangle(0, -(int)bord - 1, (int)LARGE, (int)(HAUTE + 2 * bord) + 3, GetColor(fond << 8 | 255));
    rlSetBlendMode(RL_BLEND_ALPHA_PREMULTIPLY);
    BeginShaderMode(ombreur);
    SetShaderValue(ombreur, place_masque, masque, SHADER_UNIFORM_VEC4);
    for (uint64_t i = 0; i + CHAMPS <= n; i += CHAMPS) {
        const float *q = t + i;
        float x0 = q[8], y0 = q[9], x1 = q[10], y1 = q[11], u0 = q[12], v0 = q[13], u1 = q[14], v1 = q[15];
        unsigned id;
        if (q[0] < 0) {
            Lettre *l = lettre((int)x0, (int)y0, (int)x1);
            if (!l || l->page < 0) continue;
            id = pages[l->page].id;
            x0 = l->x0; y0 = l->y0; x1 = l->x1; y1 = l->y1; u0 = l->u0; v0 = l->v0; u1 = l->u1; v1 = l->v1;
        } else {
            Img *im = &I[(int)q[0]];
            if (im->etat != PRETE) continue;
            id = im->tex.id;
        }
        int mode = (int)q[1];
        float a = q[19] < 0 ? 0 : q[19] > 1 ? 1 : q[19];
        rlSetTexture(id);
        rlBegin(RL_QUADS);
        rlNormal3f(mode & 1 ? 1 : 0, mode & 2 ? 1 : 0, 1);
        rlColor4f(q[16] * a, q[17] * a, q[18] * a, mode & 4 ? 0 : a);
        rlTexCoord2f(u0, v0); rlVertex2f(q[2] * x0 + q[4] * y0 + q[6], q[3] * x0 + q[5] * y0 + q[7]);
        rlTexCoord2f(u0, v1); rlVertex2f(q[2] * x0 + q[4] * y1 + q[6], q[3] * x0 + q[5] * y1 + q[7]);
        rlTexCoord2f(u1, v1); rlVertex2f(q[2] * x1 + q[4] * y1 + q[6], q[3] * x1 + q[5] * y1 + q[7]);
        rlTexCoord2f(u1, v0); rlVertex2f(q[2] * x1 + q[4] * y0 + q[6], q[3] * x1 + q[5] * y0 + q[7]);
        rlEnd();
    }
    rlSetTexture(0);
    EndShaderMode();
    rlDrawRenderBatchActive();
    rlDisableScissorTest();
    rlSetBlendMode(RL_BLEND_ALPHA);
    EndMode2D();
    if (essai) {
        // les photos demandées pour cette image
        static int rang_photo = 0;
        rlDrawRenderBatchActive();
        for (; rang_photo < rang_essai; rang_photo++) if (!strcmp(essai[rang_photo].quoi, "photo")) {
            Image im = LoadImageFromScreen();
            ExportImage(im, essai[rang_photo].arg);
            UnloadImage(im);
        }
    }
    EndDrawing();
}
int32_t ap_essai_fini(void) { return essai && rang_essai >= nb_essai; }
