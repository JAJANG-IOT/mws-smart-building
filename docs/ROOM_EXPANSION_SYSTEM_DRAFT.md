# Draft: Sistem Ekspansi Ruangan (Room Expansion System)

Status: **Draft v1. Fase 0 manifest data sudah diimplementasikan.** Dokumen ini merancang arah sistem
agar menambah ruangan cukup dengan: isi form → salin/letakkan file hasil generate →
HA config check → selesai. Sejalan dengan PRD Fase 2 (manifest read-only) dan
roadmap spec poin 8 (validation, generation, backup, controlled deployment).

## 1. Prinsip

1. **Home Assistant tetap sumber kebenaran.** Builder tidak pernah menulis ke HAOS secara langsung.
2. **Ruangan adalah data, bukan kode.** Menambah ruangan = menambah file data, bukan mengedit TS atau menulis automation baru.
3. **Satu dashboard generik.** `AreaDashboard` yang sudah ada merender ruangan apa pun dari manifest. Tidak ada halaman per nama ruangan.
4. **Deploy terkontrol.** Semua hasil generate wajib lolos HA config check + backup sebelum reload.

## 2. Arsitektur tiga lapis

```
┌─────────────────────────────────────────────────────────────┐
│ LAPIS 2: BUILDER (form + validasi + generator)              │
│ ConfigurationBuilderV1 → AreaBuilderConfig                  │
└──────────────┬──────────────────────────────┬───────────────┘
               │ generate                     │ generate
               ▼                              ▼
┌──────────────────────────────┐  ┌────────────────────────────────┐
│ LAPIS 1: DATA RUANGAN        │  │ LAPIS 3a: PAKET HAOS           │
│ frontend/src/config/areas/   │  │ packages/mws_room_<id>.yaml    │
│   <room-id>.json             │  │ (helper, timer, script,        │
│ (sumber metadata dashboard)  │  │  automation dari template)     │
└──────────────┬───────────────┘  └──────────────┬─────────────────┘
               │ import build-time               │ copy ke HAOS
               ▼                                 ▼
┌──────────────────────────────┐  ┌────────────────────────────────┐
│ LAPIS 3b: DASHBOARD          │  │ HAOS runtime                   │
│ areaManifest membaca semua   │  │ Automation berjalan tanpa      │
│ areas/*.json, AreaDashboard  │  │ webapp (persisten)             │
│ merender per-permission      │  │                                │
└──────────────────────────────┘  └────────────────────────────────┘
```

## 3. Skema data ruangan (draft)

Satu file JSON per ruangan, `frontend/src/config/areas/<room-id>.json`:

```jsonc
{
  "id": "sma-physics-lab",
  "name": "Physics Lab",
  "building": "sma",
  "floor": "floor-2",
  "category": "class-room",          // staff-room | class-room | makerspace | corridor | outdoor
  "icon": "flask",
  "capabilities": ["lighting", "presence", "air-conditioning", "overtime",
                   "observer-mode", "automation-timers", "environment"],
  "devices": {
    "lightingGroups": [
      { "id": "main",  "entity": "switch.sma_physics_lamp_main",  "priority": 1 },
      { "id": "board", "entity": "switch.sma_physics_lamp_board", "priority": 2 }
    ],
    "airConditioners": [
      { "id": "ac-1", "entity": "input_boolean.sma_physics_ac_expected_state" }
    ]
  },
  "sensors": {
    "presence":    "binary_sensor.sma_physics_lab_presence",
    "illuminance": null,
    "temperature": "sensor.sma_physics_lab_temperature",   // opsional
    "humidity":    "sensor.sma_physics_lab_humidity"        // opsional
  },
  "runtime": {
    "operatingMode":    "sensor.sma_physics_lab_operating_mode",
    "automationStatus": "sensor.sma_physics_lab_automation_status",
    "lightCondition":   "sensor.sma_physics_lab_light_condition",
    "overtimeEnabled":  "input_boolean.sma_physics_lab_overtime_enabled",
    "overtimeEnd":      "input_datetime.sma_physics_lab_overtime_end",
    "adminScript":      "script.mws_noc_sma_physics_lab"
  },
  "timers": [
    { "entity": "timer.sma_physics_lab_room_idle",     "label": "Room Idle",     "icon": "occupancy" },
    { "entity": "timer.sma_physics_lab_lamp_auto_off", "label": "Lamp Auto-Off", "icon": "light" },
    { "entity": "timer.sma_physics_lab_ac_min_on",     "label": "AC Min ON",     "icon": "snow" },
    { "entity": "timer.sma_physics_lab_ac_min_off",    "label": "AC Min OFF",    "icon": "snow" },
    { "entity": "timer.sma_physics_lab_ac_max_runtime","label": "AC Max Runtime","icon": "timer" }
  ],
  "policy": {
    "lighting": "class-room-presence-schedule",
    "airConditioning": "room-ac-precooling-overtime",
    "overtime": { "mode": "admin_approval", "maximumDurationMinutes": 180, "latestEndTime": "21:00" },
    "schedule": { "schoolStart": "07:00", "schoolEnd": "16:00", "acStart": "06:30", "acEnd": "16:00" },
    "settings": { "vacancyMinutes": 10, "stageOffDelaySeconds": 30 }
  },
  "access": {
    "userIdsHelper": "input_text.mws_sma_physics_lab_user_ids"
  },
  "relatedAreas": ["sma-floor-2-corridor"]
}
```

Aturan skema:

- Semua entity ID wajib ada di HAOS live saat generate (validasi sudah ada di builder).
- Field `null` = capability tidak aktif; dashboard menyembunyikan kartunya (loading/empty/error state tetap berlaku di dalam kartu yang tampil).
- `policy` hanya boleh memakai preset yang sudah terdaftar (prinsip: capability + policy sama → tidak ada automation baru).

## 4. Artefak yang dihasilkan builder

| # | Artefak | Tujuan | Cara masuk sistem |
|---|---|---|---|
| 1 | `areas/<room-id>.json` | Metadata dashboard | Salin ke folder `areas/`, rebuild webapp |
| 2 | `packages/mws_room_<room-id>.yaml` | Runtime automation HAOS | Salin ke folder packages HAOS |
| 3 | Helper akses (`input_text.mws_<room>_user_ids`) | Akses Area User | Sudah termasuk dalam paket YAML no. 2 |
| 4 | `manifest.yaml` ringkas | Dokumentasi / review admin | Arsip saja (yang sekarang sudah ada) |

Builder menampilkan artefak dalam panel per-file dengan tombol copy, urutan tempel,
dan checklist wajib: HA config check → backup → reload.

## 5. Konsumsi di frontend

- `areaManifest.ts` berhenti berisi `Record` hardcode + union type (`AreaId`,
  `ManagedRoom`). Diganti memuat semua file data:

  ```ts
  const modules = import.meta.glob('./areas/*.json', { eager: true })
  export const areaManifest = /* normalize semua modul menjadi Record<AreaId, AreaDefinition> */
  ```

- Tipe `AreaId`, `AreaBuilding`, `ManagedRoom` menjadi `string` (dengan validasi
  format di builder), bukan union literal. Union literal saat ini adalah penyebab
  utama "harus edit banyak file".
- `dashboardAccess.ts` membaca daftar `access.userIdsHelper` dari manifest,
  bukan konstanta `ACCESS_HELPERS` per ruangan.
- Halaman `ItRoomControlV2` / `MakerspaceControlV2` dipertahankan hanya sebagai
  pembungkus `AreaDashboard` selama migrasi, lalu dihapus.

## 6. Konsumsi di HAOS: paket hasil template (bukan blueprint)

Dua opsi dipertimbangkan:

1. **HA Blueprint** — ditolak untuk fase ini: input blueprint terbatas untuk logic
   kompleks (daftar grup lampu ber-priority, beberapa timer, proteksi kompresor).
2. **Template paket per-ruangan** — dipilih: builder punya satu fungsi template JS
   `generateRoomPackage(roomData)` yang menghasilkan YAML lengkap mengikuti pola
   `room_timer_controls_v2.yaml` + `room_user_actions_v2.yaml` + `noc_actions_v2.yaml`
   yang sudah terbukti. Deterministik, mudah di-config check, mudah di-diff.

Isi paket hasil template per ruangan:

- helper: expected state AC, smart control, observer, overtime, manual hold, idle
  minutes, allowlist user;
- timer: room idle, lamp auto-off, AC min on/off, AC max runtime;
- script: room user action (terproteksi), NOC admin action;
- sensor: operating mode, automation status, light condition, last decision;
- automation: policy lighting + AC sesuai preset terpilih, daily reset.

Setiap preset policy = satu blok template. Ruangan baru hanya mengisi entity + angka.

## 7. Alur ekspansi (user journey admin)

1. Buka Area builder → isi nama, gedung, lantai, kategori, policy, entity (entity
   dipilih dari daftar live HAOS — autocomplete, bukan ketik manual).
2. Validasi berjalan real-time: format ID, entity ada di HAOS, konflik priority,
   policy butuh sensor apa.
3. Klik "Generate expansion kit" → 4 artefak (bagian 4) tampil per-file dengan copy.
4. Salin `areas/<id>.json` → commit → `npm run lint && npm run build:haos`.
5. Salin `packages/mws_room_<id>.yaml` → HA config check → backup → reload.
6. Dashboard otomatis menampilkan ruangan baru (tidak ada edit kode lagi).
7. Set allowlist Area User melalui helper `input_text.mws_<room>_user_ids` di HAOS.

Tanpa langkah 4-5 yang manual, builder sengaja tidak bisa deploy — sesuai aturan
"export only, HA tetap sumber kebenaran".

## 8. Keamanan & batasan

- Permission tetap ditegakkan di backend (HA), bukan hanya tombol tersembunyi.
- Service call terproteksi tidak menerima entity ID bebas dari browser; ID yang
  dibolehkan berasal dari manifest yang di-review.
- Jika inventaris belum lengkap (spec §18), builder hanya menyimpan **draft** dan
  menolak menghasilkan paket yang tampak siap produksi.
- Deployment tetap manual + config check + backup. Tidak ada tombol deploy otomatis
  ke HAOS dalam rancangan ini.

## 9. Tahapan implementasi

| Fase | Isi | Ukuran | Prasyarat |
|---|---|---|---|
| 0 | Manifest jadi data: `areas/*.json` + `import.meta.glob`, lepas union type, `dashboardAccess` generik | Selesai | Review PRD Fase 2 |
| 1 | Generator kit: builder menghasilkan artefak per-file + panel copy + entity autocomplete | Kecil | Fase 0 (agar jumlah artefak TS = nol) |
| 2 | Template paket HAOS untuk **satu policy dulu** (pilot koridor / satu ruangan uji) | Besar | Baca menyeluruh `packages/*.yaml` existing |
| 3 | Policy preset lain (staff-room, class-room, outdoor) + capability environment (suhu/kelembapan) | Sedang | Fase 2 teruji di pilot |
| 4 | Poles: backup helper, checklist deploy di UI, dokumentasi admin | Kecil | Fase 3 |

Fase 1 bisa dijalankan sebelum Fase 0 (menghasilkan snippet TS tempel), tetapi akan
buang tenaga karena Fase 0 menghapus kebutuhan snippet TS. Urutan yang hemat:
**0 → 1 → 2 → 3 → 4**.

## 10. Non-goals (sengaja tidak dibuat)

- Drag-and-drop automation editor (dilarang PRD versi pertama).
- Deploy otomatis ke HAOS dari webapp.
- Halaman dashboard per nama ruangan.
- Multi-tenant / multi-sekolah.

## 11. Contoh uji terima

- Menambah ruangan baru tidak mengubah satu baris pun di `AreaDashboard.tsx`,
  `entities.ts`, atau automation existing.
- Ruangan tanpa sensor suhu: kartu environment tidak tampil, tanpa error.
- Entity salah ketik: builder menolak generate (error), bukan warning saja, untuk
  entity wajib (presence pada policy presence).
- HA restart: overtime dan timer ruangan baru bertahan (mengikuti pola existing).
- Config check gagal → paket tidak di-reload, rollback = hapus file paket.
