# Junior High Building Control Frontend

React, TypeScript, dan Vite frontend untuk panel MWS Smart Building di Home Assistant.

Home Assistant tetap menjadi sumber kebenaran untuk authentication, entity, service, automation, script, dan authorization. React menampilkan state dan memanggil backend actions yang dilindungi.

## Development

Kebutuhan:

- Node.js yang kompatibel dengan toolchain di `package-lock.json`
- npm

Jalankan dari `frontend/`:

```powershell
npm ci
npm run dev
```

Buka `http://localhost:5173`. Local preview menggunakan `src/ha/mock.ts`; control hanya mengubah preview state dan tidak memanggil HAOS.

Preview role:

```text
http://localhost:5173/
http://localhost:5173/?role=user&room=it-room
http://localhost:5173/?role=user&room=makerspace
```

## Commands

| Command | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan local React preview dengan Vite |
| `npm run lint` | Menjalankan Oxlint |
| `npm run build` | Build frontend production |

| `npm run build:panel` | Build dan verifikasi custom panel HAOS |
| `npm run build:haos` | Build seluruh staging deployment ke `dist-haos/` |

## HAOS staging output

`npm run build:haos` menghapus staging lama lalu menghasilkan:

```text
dist-haos/
├── config/
│   ├── custom_components/
│   │   └── mws_smart_building/
│   ├── packages/
│   │   ├── mws_environment.yaml
│   │   ├── it_room_smart_control.yaml
│   │   ├── makerspace_smart_lamp.yaml
│   │   ├── room_timer_controls_v2.yaml
│   │   ├── overtime_request_v2.yaml
│   │   ├── room_user_actions_v2.yaml
│   │   ├── noc_actions_v2.yaml
│   │   └── school_schedule_global.yaml
│   └── www/
│       └── mws-building/mws-building-panel.js
├── HAOS-INTEGRATION.md
├── panel_custom.yaml
└── README.txt
```

Custom integration asli berada di `../custom_components/mws_smart_building/` dan menyimpan layout Dashboard Studio melalui Home Assistant storage. File YAML asli berada di `../packages/`. Folder `dist-haos/config/` hanya salinan deployment dan tidak boleh diedit. Ikuti `../docs/jh-building-control-v2-haos-integration.md` untuk deployment. Jangan menyalin frontend sebelum backend lolos Home Assistant **Check configuration**.

## Role routing

V2 membaca signed-in Home Assistant user dan helper allowlist:

- Admin/Owner atau NOC allowlist masuk ke dashboard NOC/Admin.
- User dalam tepat satu room allowlist masuk ke dashboard room tersebut.
- User tanpa assignment atau dengan assignment ambigu gagal tertutup.

Backend scripts tetap memeriksa authorization. Menyembunyikan control di frontend bukan pengganti backend permission.

## Validation

Sebelum deployment:

```powershell
npm run lint
npm run build
npm run build:haos
```

Gunakan `../docs/V2_TEST_CHECKLIST.md` untuk local preview, desktop, mobile, Companion App, keyboard, failure state, dan real-HAOS interaction checks.

## Documentation

- `../docs/jh-building-control-v2-haos-integration.md`
- `../docs/V2_TEST_CHECKLIST.md`
- `../docs/JH_BUILDING_CONTROL_V2_RC1.md`
- `../docs/archive/` untuk catatan migrasi historis
