// Folders and small files: where the pictures are, and the saved game.
#include "host.h"
#include <stdio.h>
#include <stdlib.h>
#include <sys/stat.h>

#define PATH_SIZE 1024
static char assets_dir[PATH_SIZE], fonts_dir[PATH_SIZE], saves_dir[PATH_SIZE];

static bool exists(const char *path) { struct stat s; return stat(path, &s) == 0; }

static void find_assets(void) {
    // next to the program, in the Mac application (Contents/Resources), or in the repository while working on the game
    const char *app = GetApplicationDirectory();
    const char *candidates[] = { "../Resources/", "", "../", "../../", "../../game/" };
    char path[PATH_SIZE + 64];
    for (unsigned i = 0; i < sizeof candidates / sizeof *candidates; i++) {
        snprintf(path, sizeof path, "%s%sfonts/game_700.ttf", app, candidates[i]);
        if (!exists(path)) continue;
        snprintf(assets_dir, sizeof assets_dir, "%s%sassets/", app, candidates[i]);
        snprintf(fonts_dir, sizeof fonts_dir, "%s%sfonts/", app, candidates[i]);
        break;
    }
    const char *override = getenv("APESANTISSE_ASSETS");
    if (override) snprintf(assets_dir, sizeof assets_dir, "%s/", override);
}

static void find_saves(void) {
    const char *override = getenv("APESANTISSE_SAVES"), *home = getenv("HOME");
    if (!home) home = ".";
    if (override) snprintf(saves_dir, sizeof saves_dir, "%s", override);
    else {
#ifdef __APPLE__
        snprintf(saves_dir, sizeof saves_dir, "%s/Library/Application Support/Apesantisse", home);
#else
        snprintf(saves_dir, sizeof saves_dir, "%s/.local", home); mkdir(saves_dir, 0755);
        snprintf(saves_dir, sizeof saves_dir, "%s/.local/share", home); mkdir(saves_dir, 0755);
        snprintf(saves_dir, sizeof saves_dir, "%s/.local/share/apesantisse", home);
#endif
    }
    mkdir(saves_dir, 0755);
}

void files_find_folders(void) { find_assets(); find_saves(); }
const char *files_assets_dir(void) { return assets_dir; }
const char *files_fonts_dir(void) { return fonts_dir; }

// Written next to the old file, then moved over it, so that a power cut cannot damage a saved game.
int32_t host_write_file(const char *name, const uint8_t *data, uint64_t size) {
    char path[PATH_SIZE + 128], draft[PATH_SIZE + 160];
    snprintf(path, sizeof path, "%s/%s", saves_dir, name);
    snprintf(draft, sizeof draft, "%s.new", path);
    FILE *f = fopen(draft, "wb");
    if (!f) return 0;
    bool ok = fwrite(data, 1, size, f) == size;
    ok = fclose(f) == 0 && ok;
    return ok && rename(draft, path) == 0;
}
// Returns how many bytes were read, -1 when there is no such file.
int32_t host_read_file(const char *name, uint8_t *data, uint64_t size) {
    char path[PATH_SIZE + 128];
    snprintf(path, sizeof path, "%s/%s", saves_dir, name);
    FILE *f = fopen(path, "rb");
    if (!f) return -1;
    size_t count = fread(data, 1, size, f);
    fclose(f);
    return (int32_t)count;
}
