#define WIN32_LEAN_AND_MEAN
#include "raylib.h"
#include "raymath.h"
#include <math.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdlib.h>

static Model sphere_model;
static Model ring_model;
static Sound sounds[5];
static bool audio_ready = false;
static float world_time = 0.0f;

static Color color_rgba(unsigned char r, unsigned char g, unsigned char b, unsigned char a) {
    return (Color){r, g, b, a};
}

static void draw_ellipsoid(Vector3 position, Vector3 scale, Color color) {
    DrawModelEx(sphere_model, position, (Vector3){0, 1, 0}, 0.0f, scale, color);
}

static Sound make_tone(float frequency, float seconds, float volume, int kind) {
    const unsigned int sample_rate = 22050;
    const unsigned int frames = (unsigned int)(seconds * (float)sample_rate);
    short *samples = (short *)MemAlloc(frames * sizeof(short));
    for (unsigned int i = 0; i < frames; ++i) {
        float t = (float)i / (float)sample_rate;
        float envelope = 1.0f - ((float)i / (float)frames);
        float phase = 2.0f * PI * frequency * t;
        float sample = sinf(phase);
        if (kind == 1) sample = sample > 0.0f ? 0.75f : -0.75f;
        if (kind == 2) sample = sinf(phase) * sinf(phase * 0.251f);
        if (kind == 3) sample = sinf(phase + sinf(t * 48.0f) * 0.8f);
        samples[i] = (short)(sample * envelope * volume * 32767.0f);
    }
    Wave wave = {frames, sample_rate, 16, 1, samples};
    Sound sound = LoadSoundFromWave(wave);
    MemFree(samples);
    return sound;
}

void nf_init(void) {
    SetConfigFlags(FLAG_MSAA_4X_HINT | FLAG_VSYNC_HINT | FLAG_WINDOW_RESIZABLE);
    InitWindow(1280, 720, "Nectar Flight: Garden Guardians");
    SetWindowMinSize(960, 540);
    SetTargetFPS(120);
    DisableCursor();
    sphere_model = LoadModelFromMesh(GenMeshSphere(1.0f, 16, 24));
    ring_model = LoadModelFromMesh(GenMeshTorus(0.17f, 1.0f, 12, 32));
    InitAudioDevice();
    audio_ready = IsAudioDeviceReady();
    if (audio_ready) {
        sounds[0] = make_tone(880.0f, 0.18f, 0.35f, 0);
        sounds[1] = make_tone(330.0f, 0.32f, 0.32f, 1);
        sounds[2] = make_tone(660.0f, 0.45f, 0.38f, 2);
        sounds[3] = make_tone(130.0f, 0.28f, 0.32f, 3);
        sounds[4] = make_tone(1040.0f, 0.80f, 0.30f, 0);
    }
}

void nf_close(void) {
    if (audio_ready) {
        for (int i = 0; i < 5; ++i) UnloadSound(sounds[i]);
        CloseAudioDevice();
    }
    UnloadModel(ring_model);
    UnloadModel(sphere_model);
    CloseWindow();
}

bool nf_should_close(void) { return WindowShouldClose(); }
float nf_dt(void) { return GetFrameTime(); }
bool nf_key_down(int key) { return IsKeyDown(key); }
bool nf_key_pressed(int key) { return IsKeyPressed(key); }
float nf_mouse_dx(void) { return GetMouseDelta().x; }
float nf_mouse_dy(void) { return GetMouseDelta().y; }

void nf_sound(int id) {
    if (audio_ready && id >= 0 && id < 5) PlaySound(sounds[id]);
}

void nf_begin_frame(float storm) {
    world_time += GetFrameTime();
    BeginDrawing();
    Color sky = storm > 0.5f ? color_rgba(46, 57, 82, 255) : color_rgba(113, 190, 235, 255);
    ClearBackground(sky);
    int w = GetScreenWidth();
    int h = GetScreenHeight();
    if (storm <= 0.5f) {
        DrawCircleGradient((Vector2){(float)w - 120.0f, 90.0f}, 54.0f, color_rgba(255, 244, 176, 255), color_rgba(255, 244, 176, 0));
    } else {
        for (int i = 0; i < 70; ++i) {
            int x = (i * 173 + (int)(world_time * 480.0f)) % (w + 180) - 90;
            int y = (i * 97) % (h + 80) - 40;
            DrawLineEx((Vector2){(float)x, (float)y}, (Vector2){(float)x - 34, (float)y + 19}, 1.2f, color_rgba(190, 220, 240, 100));
        }
    }
}

void nf_begin_world(float px, float py, float pz, float yaw, float pitch) {
    Vector3 target = {px, py + 0.2f, pz};
    float cp = cosf(pitch);
    Vector3 camera_offset = {
        -sinf(yaw) * cp * 8.2f,
        3.2f - sinf(pitch) * 5.0f,
        -cosf(yaw) * cp * 8.2f
    };
    Camera3D camera = {0};
    camera.position = Vector3Add(target, camera_offset);
    camera.target = Vector3Add(target, (Vector3){sinf(yaw) * 2.0f, 0.25f, cosf(yaw) * 2.0f});
    camera.up = (Vector3){0, 1, 0};
    camera.fovy = 68.0f;
    camera.projection = CAMERA_PERSPECTIVE;
    BeginMode3D(camera);
}

void nf_end_world(void) { EndMode3D(); }
void nf_end_frame(void) { EndDrawing(); }

static void draw_tree(float x, float z, float scale) {
    DrawCylinderEx((Vector3){x, 0, z}, (Vector3){x, 3.8f * scale, z}, 0.45f * scale, 0.30f * scale, 10, color_rgba(107, 72, 44, 255));
    draw_ellipsoid((Vector3){x, 4.5f * scale, z}, (Vector3){1.8f * scale, 2.0f * scale, 1.8f * scale}, color_rgba(48, 133, 62, 255));
    draw_ellipsoid((Vector3){x + 1.0f * scale, 4.2f * scale, z}, (Vector3){1.4f * scale, 1.5f * scale, 1.4f * scale}, color_rgba(66, 157, 74, 255));
}

static void draw_decor_flower(float x, float z, Color petals) {
    DrawCylinderEx((Vector3){x, 0.05f, z}, (Vector3){x, 0.65f, z}, 0.035f, 0.025f, 6, color_rgba(42, 133, 61, 255));
    DrawSphere((Vector3){x, 0.68f, z}, 0.13f, color_rgba(246, 191, 47, 255));
    for (int p = 0; p < 6; ++p) {
        float a = (float)p * PI / 3.0f;
        draw_ellipsoid((Vector3){x + cosf(a) * 0.18f, 0.68f, z + sinf(a) * 0.18f}, (Vector3){0.16f, 0.055f, 0.10f}, petals);
    }
}

void nf_draw_world(float storm) {
    DrawPlane((Vector3){0, -0.04f, 0}, (Vector2){120, 120}, storm > 0.5f ? color_rgba(62, 99, 65, 255) : color_rgba(87, 157, 75, 255));
    DrawPlane((Vector3){0, 0.0f, 0}, (Vector2){9, 95}, color_rgba(205, 185, 133, 255));
    DrawPlane((Vector3){0, 0.012f, 0}, (Vector2){95, 7}, color_rgba(218, 198, 147, 255));
    DrawCylinder((Vector3){19, 0.01f, -17}, 8.0f, 8.0f, 0.07f, 32, color_rgba(55, 141, 181, 255));
    DrawCylinder((Vector3){19, 0.05f, -17}, 7.1f, 7.1f, 0.04f, 32, color_rgba(59, 164, 207, 220));
    for (int i = 0; i < 12; ++i) {
        float a = (float)i * PI * 2.0f / 12.0f;
        draw_tree(cosf(a) * 47.0f, sinf(a) * 44.0f, 0.9f + (float)(i % 3) * 0.16f);
    }
    for (int i = 0; i < 34; ++i) {
        float x = (float)(((i * 29) % 83) - 41);
        float z = (float)(((i * 47) % 79) - 39);
        if (fabsf(x) > 5.5f && !(x > 10.0f && z < -8.0f)) {
            Color petal = (i % 3 == 0) ? color_rgba(245, 106, 151, 255) : ((i % 3 == 1) ? color_rgba(250, 238, 116, 255) : color_rgba(188, 135, 238, 255));
            draw_decor_flower(x, z, petal);
        }
    }
    for (int i = -5; i <= 5; ++i) {
        DrawCube((Vector3){-13.0f, 0.65f, (float)i * 4.0f}, 0.22f, 1.3f, 3.4f, color_rgba(225, 224, 199, 255));
    }
    DrawCube((Vector3){-34, 2.2f, -30}, 7.0f, 4.4f, 5.5f, color_rgba(232, 188, 66, 255));
    for (int r = 0; r < 4; ++r) {
        DrawCube((Vector3){-34, 0.8f + (float)r * 1.0f, -27.15f}, 6.3f - (float)r * 0.55f, 0.16f, 0.18f, color_rgba(101, 66, 33, 255));
    }
    DrawSphere((Vector3){-34, 2.0f, -27.0f}, 0.65f, color_rgba(75, 49, 27, 255));
    DrawGrid(24, 5.0f);
}

void nf_draw_bee(float x, float y, float z, float yaw, float pitch, float wing, float hurt) {
    Vector3 pos = {x, y, z};
    Vector3 axis = {0, 1, 0};
    Color yellow = hurt > 0.0f && fmodf(world_time * 14.0f, 2.0f) < 1.0f ? RED : color_rgba(245, 185, 36, 255);
    DrawModelEx(sphere_model, pos, axis, yaw * RAD2DEG, (Vector3){0.55f, 0.48f, 0.85f}, yellow);
    Vector3 fwd = {sinf(yaw), 0, cosf(yaw)};
    Vector3 head = Vector3Add(pos, Vector3Scale(fwd, 0.72f));
    head.y += sinf(pitch) * 0.25f;
    DrawSphere(head, 0.38f, color_rgba(48, 40, 33, 255));
    Vector3 right = {cosf(yaw), 0, -sinf(yaw)};
    DrawSphere(Vector3Add(head, Vector3Add(Vector3Scale(right, 0.23f), Vector3Scale(fwd, 0.28f))), 0.105f, color_rgba(101, 198, 232, 255));
    DrawSphere(Vector3Add(head, Vector3Add(Vector3Scale(right, -0.23f), Vector3Scale(fwd, 0.28f))), 0.105f, color_rgba(101, 198, 232, 255));
    for (int s = -1; s <= 1; s += 2) {
        Vector3 stripe = Vector3Add(pos, Vector3Scale(fwd, (float)s * 0.24f));
        DrawModelEx(sphere_model, stripe, axis, yaw * RAD2DEG, (Vector3){0.57f, 0.50f, 0.16f}, color_rgba(45, 38, 30, 255));
    }
    float flap = sinf(wing * 20.0f) * 24.0f;
    for (int side = -1; side <= 1; side += 2) {
        Vector3 wp = Vector3Add(pos, Vector3Scale(right, (float)side * 0.58f));
        wp.y += 0.20f;
        DrawModelEx(sphere_model, wp, fwd, (float)side * (30.0f + flap), (Vector3){0.62f, 0.07f, 0.88f}, color_rgba(210, 238, 247, 145));
    }
    Vector3 shadow = {x, 0.025f, z};
    DrawCircle3D(shadow, 0.65f, (Vector3){1, 0, 0}, 90.0f, color_rgba(26, 43, 28, 70));
}

void nf_draw_ring(float x, float y, float z, float scale, int active) {
    Color c = active ? color_rgba(255, 214, 53, 255) : color_rgba(124, 139, 141, 130);
    DrawModelEx(ring_model, (Vector3){x, y, z}, (Vector3){1, 0, 0}, 90.0f, (Vector3){scale, scale, scale}, c);
    if (active) DrawSphere((Vector3){x, y, z}, 0.10f + 0.06f * sinf(world_time * 6.0f), color_rgba(255, 246, 174, 190));
}

void nf_draw_flower(float x, float y, float z, int kind, int active) {
    Color petals[4] = {
        color_rgba(248, 92, 139, 255), color_rgba(241, 219, 75, 255),
        color_rgba(159, 111, 231, 255), color_rgba(242, 132, 72, 255)
    };
    float bob = active ? sinf(world_time * 2.0f + x) * 0.06f : 0.0f;
    DrawCylinderEx((Vector3){x, 0, z}, (Vector3){x, y - 0.15f, z}, 0.09f, 0.055f, 8, color_rgba(35, 126, 52, 255));
    DrawSphere((Vector3){x, y + bob, z}, 0.28f, active ? color_rgba(255, 198, 42, 255) : color_rgba(92, 84, 67, 255));
    for (int p = 0; p < 8; ++p) {
        float a = (float)p * PI / 4.0f;
        Vector3 pp = {x + cosf(a) * 0.48f, y + bob, z + sinf(a) * 0.48f};
        draw_ellipsoid(pp, (Vector3){0.34f, 0.09f, 0.20f}, active ? petals[kind & 3] : color_rgba(95, 94, 89, 180));
    }
    if (active) {
        DrawSphere((Vector3){x, y + 0.7f + bob, z}, 0.12f + sinf(world_time * 5.0f) * 0.03f, color_rgba(255, 235, 117, 210));
    }
}

void nf_draw_hornet(float x, float y, float z, float yaw, float phase, int alive) {
    if (!alive) return;
    Vector3 pos = {x, y + sinf(phase) * 0.14f, z};
    DrawModelEx(sphere_model, pos, (Vector3){0, 1, 0}, yaw * RAD2DEG, (Vector3){0.58f, 0.50f, 1.0f}, color_rgba(79, 48, 45, 255));
    Vector3 fwd = {sinf(yaw), 0, cosf(yaw)};
    DrawSphere(Vector3Add(pos, Vector3Scale(fwd, 0.82f)), 0.38f, color_rgba(116, 31, 34, 255));
    for (int s = -1; s <= 1; s += 2) {
        Vector3 stripe = Vector3Add(pos, Vector3Scale(fwd, (float)s * 0.30f));
        DrawModelEx(sphere_model, stripe, (Vector3){0, 1, 0}, yaw * RAD2DEG, (Vector3){0.60f, 0.51f, 0.13f}, color_rgba(238, 151, 33, 255));
    }
    Vector3 right = {cosf(yaw), 0, -sinf(yaw)};
    draw_ellipsoid(Vector3Add(pos, Vector3Scale(right, 0.58f)), (Vector3){0.65f, 0.06f, 0.75f}, color_rgba(178, 204, 212, 135));
    draw_ellipsoid(Vector3Add(pos, Vector3Scale(right, -0.58f)), (Vector3){0.65f, 0.06f, 0.75f}, color_rgba(178, 204, 212, 135));
}

void nf_draw_pulse(float x, float y, float z, float radius) {
    DrawSphereWires((Vector3){x, y, z}, radius, 10, 18, color_rgba(255, 225, 74, 210));
    DrawSphereWires((Vector3){x, y, z}, radius * 0.72f, 8, 14, color_rgba(255, 249, 190, 150));
}

static const char *mission_title(int mission) {
    switch (mission) {
        case 2: return "FLIGHT SCHOOL";
        case 4: return "THE POLLEN PROMISE";
        case 6: return "HORNETS AT THE GATE";
        case 8: return "THE STORM RUN";
        default: return "GARDEN GUARDIANS";
    }
}

static const char *mission_objective(int mission) {
    switch (mission) {
        case 2: return "Fly through the golden training rings";
        case 4: return "Gather pollen from the marked flowers";
        case 6: return "Use the sonic pulse [E] to drive off hornets";
        case 8: return "Follow the storm beacons and reach the hive";
        default: return "Explore the garden";
    }
}

void nf_draw_hud(int mission, int score, float health, float energy, float nectar, int progress, int total, float timer, float pulse_cd) {
    int w = GetScreenWidth();
    DrawRectangleRounded((Rectangle){22, 20, 350, 116}, 0.16f, 8, color_rgba(20, 27, 34, 205));
    DrawRectangleRoundedLinesEx((Rectangle){22, 20, 350, 116}, 0.16f, 8, 2.0f, color_rgba(255, 211, 71, 210));
    DrawText(mission_title(mission), 40, 35, 24, color_rgba(255, 220, 83, 255));
    DrawText(mission_objective(mission), 40, 66, 16, RAYWHITE);
    DrawText(TextFormat("Progress  %d / %d", progress, total), 40, 96, 18, color_rgba(204, 226, 235, 255));
    DrawRectangleRounded((Rectangle){w - 286.0f, 20, 264, 126}, 0.16f, 8, color_rgba(20, 27, 34, 205));
    DrawText(TextFormat("SCORE  %06d", score), w - 265, 34, 22, color_rgba(255, 220, 83, 255));
    DrawText("HEALTH", w - 265, 66, 13, RAYWHITE);
    DrawRectangle(w - 195, 67, 150, 12, color_rgba(60, 61, 67, 255));
    DrawRectangle(w - 195, 67, (int)(150.0f * health), 12, color_rgba(235, 78, 73, 255));
    DrawText("ENERGY", w - 265, 87, 13, RAYWHITE);
    DrawRectangle(w - 195, 88, 150, 12, color_rgba(60, 61, 67, 255));
    DrawRectangle(w - 195, 88, (int)(150.0f * energy), 12, color_rgba(70, 190, 235, 255));
    DrawText("POLLEN", w - 265, 108, 13, RAYWHITE);
    DrawRectangle(w - 195, 109, 150, 12, color_rgba(60, 61, 67, 255));
    DrawRectangle(w - 195, 109, (int)(150.0f * nectar), 12, color_rgba(250, 193, 50, 255));
    if (timer > 0.0f) {
        Color tc = timer < 15.0f ? color_rgba(255, 88, 76, 255) : RAYWHITE;
        DrawText(TextFormat("TIME  %02d", (int)ceilf(timer)), w / 2 - 62, 28, 30, tc);
    }
    if (mission == 6) {
        const char *pulse = pulse_cd <= 0.0f ? "PULSE READY [E]" : TextFormat("PULSE %.1f", pulse_cd);
        DrawText(pulse, w / 2 - MeasureText(pulse, 20) / 2, GetScreenHeight() - 54, 20, pulse_cd <= 0.0f ? YELLOW : LIGHTGRAY);
    }
    DrawText("WASD fly  |  Mouse look  |  Space/Ctrl rise/fall  |  Shift boost  |  P pause", 22, GetScreenHeight() - 28, 15, color_rgba(238, 242, 245, 190));
    DrawCircle(w / 2, GetScreenHeight() / 2, 3, color_rgba(255, 245, 186, 180));
}

void nf_draw_title(int best) {
    int w = GetScreenWidth();
    int h = GetScreenHeight();
    DrawRectangleGradientV(0, 0, w, h, color_rgba(20, 44, 67, 35), color_rgba(15, 24, 32, 205));
    const char *title = "NECTAR FLIGHT";
    const char *sub = "GARDEN GUARDIANS";
    DrawText(title, w / 2 - MeasureText(title, 64) / 2 + 3, h / 2 - 154 + 4, 64, color_rgba(30, 24, 18, 180));
    DrawText(title, w / 2 - MeasureText(title, 64) / 2, h / 2 - 154, 64, color_rgba(255, 205, 54, 255));
    DrawText(sub, w / 2 - MeasureText(sub, 29) / 2, h / 2 - 78, 29, RAYWHITE);
    DrawText("An original adventure made with the Blood programming language", w / 2 - 295, h / 2 - 27, 18, color_rgba(204, 225, 234, 255));
    DrawRectangleRounded((Rectangle){w / 2.0f - 165, h / 2.0f + 38, 330, 56}, 0.25f, 8, color_rgba(246, 184, 42, 240));
    DrawText("PRESS ENTER TO FLY", w / 2 - 123, h / 2 + 55, 24, color_rgba(45, 36, 24, 255));
    DrawText(TextFormat("BEST SCORE  %06d", best), w / 2 - 105, h / 2 + 122, 18, RAYWHITE);
    DrawText("Original characters and world - no movie assets used", w / 2 - 209, h - 43, 16, color_rgba(220, 226, 230, 170));
}

void nf_draw_briefing(int chapter) {
    int w = GetScreenWidth();
    int h = GetScreenHeight();
    const char *speaker = chapter == 1 ? "CAPTAIN CLOVER" : (chapter == 2 ? "MARA THE GARDENER" : (chapter == 3 ? "SCOUT BUMBLE" : "CAPTAIN CLOVER"));
    const char *line1 = chapter == 1 ? "A guardian earns their wings one ring at a time." : (chapter == 2 ? "The moonflowers are fading. Bring their pollen home." : (chapter == 3 ? "Hornets crossed the north hedge. Protect the harvest!" : "A storm is closing in. The final pollen must reach the hive."));
    const char *line2 = chapter == 1 ? "Follow the golden course and learn the wind." : (chapter == 2 ? "Fly close to every glowing flower to gather its gift." : (chapter == 3 ? "Get close, then release your sonic pulse with [E]." : "Follow each beacon. Miss one and the route is lost."));
    DrawRectangle(0, 0, w, h, color_rgba(9, 14, 22, 185));
    DrawRectangleRounded((Rectangle){w * 0.12f, h * 0.59f, w * 0.76f, h * 0.26f}, 0.08f, 8, color_rgba(28, 35, 45, 245));
    DrawRectangleRoundedLinesEx((Rectangle){w * 0.12f, h * 0.59f, w * 0.76f, h * 0.26f}, 0.08f, 8, 2.0f, color_rgba(255, 203, 55, 220));
    DrawText(TextFormat("CHAPTER %d", chapter), (int)(w * 0.12f) + 28, (int)(h * 0.59f) + 18, 18, color_rgba(255, 204, 54, 255));
    DrawText(speaker, (int)(w * 0.12f) + 28, (int)(h * 0.59f) + 47, 28, RAYWHITE);
    DrawText(line1, (int)(w * 0.12f) + 28, (int)(h * 0.59f) + 86, 20, color_rgba(222, 231, 235, 255));
    DrawText(line2, (int)(w * 0.12f) + 28, (int)(h * 0.59f) + 116, 18, color_rgba(188, 210, 220, 255));
    DrawText("ENTER - ACCEPT MISSION", (int)(w * 0.12f) + 28, (int)(h * 0.59f) + 150, 18, color_rgba(255, 214, 74, 255));
}

void nf_draw_pause(void) {
    int w = GetScreenWidth();
    int h = GetScreenHeight();
    DrawRectangle(0, 0, w, h, color_rgba(8, 12, 18, 190));
    DrawText("PAUSED", w / 2 - 91, h / 2 - 85, 48, color_rgba(255, 211, 66, 255));
    DrawText("P  Resume", w / 2 - 75, h / 2 - 14, 22, RAYWHITE);
    DrawText("R  Restart adventure", w / 2 - 122, h / 2 + 24, 22, RAYWHITE);
    DrawText("ESC  Exit", w / 2 - 66, h / 2 + 62, 22, RAYWHITE);
}

void nf_draw_ending(int score, int won) {
    int w = GetScreenWidth();
    int h = GetScreenHeight();
    DrawRectangle(0, 0, w, h, color_rgba(8, 15, 22, 205));
    const char *title = won ? "THE GARDEN IS SAFE" : "THE GARDEN STILL NEEDS YOU";
    Color c = won ? color_rgba(255, 213, 61, 255) : color_rgba(242, 102, 91, 255);
    DrawText(title, w / 2 - MeasureText(title, 42) / 2, h / 2 - 118, 42, c);
    DrawText(won ? "The final pollen reached the hive before the storm." : "Rest your wings, then try the mission again.", w / 2 - 270, h / 2 - 50, 21, RAYWHITE);
    DrawText(TextFormat("FINAL SCORE  %06d", score), w / 2 - 125, h / 2 + 5, 26, color_rgba(205, 224, 234, 255));
    DrawText("ENTER - RETURN TO TITLE", w / 2 - 152, h / 2 + 72, 20, color_rgba(255, 211, 66, 255));
}
