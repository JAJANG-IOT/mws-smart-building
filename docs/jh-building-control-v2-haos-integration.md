# Junior High Building Control V2 HAOS Integration

Panduan ini adalah sumber utama untuk build, deployment, verifikasi, dan rollback V2 di Home Assistant OS.

## Prinsip deployment

- Home Assistant tetap menjadi sumber kebenaran untuk entity, automation, script, authentication, dan authorization.
- Pasang dan verifikasi package backend sebelum mengganti frontend.
- Simpan backup konfigurasi HAOS dan bundle frontend yang sedang aktif.
- Jalankan **Check configuration** sebelum setiap restart.
- Uji Force Close dan Resume Normal Schedule hanya pada maintenance window yang terkontrol.
- Jangan edit file bundle `mws-building-panel.js` atau `mws-global.js` secara manual.

## Mapping repository ke HAOS

| Repository | HAOS |
| --- | --- |
| `packages/` | `/config/packages/` |
| `themes/` | `/config/themes/` |
| `dashboards/` | Lokasi dashboard YAML yang dikonfigurasi di HAOS |
| `www/mws/` | `/config/www/mws/` |
| `frontend/dist-haos/config/www/mws-building/` | `/config/www/mws-building/` |
| `frontend/dist-haos/config/www/mws/dist/` | `/config/www/mws/dist/` |

Jangan menyalin secret, `.storage/`, database, log, atau backup ke repository.

## 1. Build staging HAOS

Jalankan dari folder `frontend/`:

```powershell
npm ci
npm run build:haos
```

Hasil deployment berada di `frontend/dist-haos/` dan mencakup frontend, konfigurasi panel, panduan ini, serta delapan package berikut:

- `mws_environment.yaml`
- `it_room_smart_control.yaml`
- `makerspace_smart_lamp.yaml`
- `room_timer_controls_v2.yaml`
- `overtime_request_v2.yaml`
- `room_user_actions_v2.yaml`
- `noc_actions_v2.yaml`
- `school_schedule_global.yaml`

## 2. Backup HAOS

Sebelum menyalin file baru:

1. Buat backup Home Assistant yang dapat dipulihkan.
2. Simpan salinan `/config/packages/` yang sedang aktif.
3. Simpan salinan file berikut jika sudah ada:

```text
/config/www/mws-building/mws-building-panel.js
/config/www/mws/dist/mws-global.js
```

Backup frontend tidak perlu didaftarkan sebagai resource aktif.

## 3. Pasang package backend

Pastikan Home Assistant sudah memuat `/config/packages/`. Jangan menambahkan deklarasi kedua jika konfigurasi ini sudah ada.

```yaml
homeassistant:
  packages: !include_dir_named packages
```

Salin isi:

```text
frontend/dist-haos/config/packages/
```

ke:

```text
/config/packages/
```

Pastikan hanya ada satu salinan aktif untuk setiap package. Setelah menyalin:

1. Buka **Settings -> System -> Check configuration**.
2. Jangan restart jika pemeriksaan gagal.
3. Jika valid, restart Home Assistant.
4. Pastikan helper, timer, sensor, automation, dan script dari package tersedia.

## 4. Konfigurasi authorization

Isi helper berikut dengan Home Assistant user ID, dipisahkan koma:

- `input_text.mws_noc_user_ids`
- `input_text.mws_it_room_user_ids`
- `input_text.mws_makerspace_user_ids`

Gunakan user ID, bukan display name. Nilai kosong berarti protected action ditolak.

Routing dashboard:

- HA Admin/Owner masuk ke dashboard NOC/Admin.
- User dalam allowlist NOC masuk ke dashboard NOC/Admin.
- User dalam tepat satu allowlist room masuk ke dashboard room tersebut.
- User tanpa assignment atau dengan assignment ambigu mendapatkan `Dashboard not assigned`.

Frontend hanya menentukan tampilan. Script backend tetap wajib memeriksa authorization sebelum menjalankan physical action.

## 5. Pasang frontend

Salin:

```text
frontend/dist-haos/config/www/mws-building/mws-building-panel.js
-> /config/www/mws-building/mws-building-panel.js

frontend/dist-haos/config/www/mws/dist/mws-global.js
-> /config/www/mws/dist/mws-global.js
```

Gunakan `frontend/dist-haos/panel_custom.yaml` sebagai referensi panel. Jika panel sudah terdaftar, perbarui konfigurasi yang relevan saja, terutama `module_url` cache-buster.

Contoh struktur:

```yaml
panel_custom:
  - name: mws-building-panel
    url_path: mws-building
    sidebar_title: MWS Smart Building
    sidebar_icon: mdi:office-building-cog
    module_url: /local/mws-building/mws-building-panel.js?v=<cache-key-baru>
    embed_iframe: true
    require_admin: false
```

Setelah memperbarui panel:

1. Jalankan **Check configuration**.
2. Restart Home Assistant jika pemeriksaan berhasil.
3. Hard refresh browser dengan `Ctrl + Shift + R`.
4. Tutup dan buka kembali panel pada Companion App. Gunakan reload frontend jika bundle lama masih tampil.

## 6. Verifikasi pertama

Mulai dengan pemeriksaan read-only:

1. Admin masuk ke dashboard NOC/Admin.
2. Label `Local Preview` tidak tampil.
3. Schedule, weather, room mode, dan device state sesuai dengan entity HAOS.
4. Alert Center, IT Room, dan Makerspace dapat dibuka.
5. Timer menampilkan Live, Idle, atau Unavailable sesuai state HAOS.
6. Assigned room user hanya melihat room miliknya.
7. User tanpa assignment gagal tertutup.

Setelah read-only pass, uji write secara berurutan:

1. Toggle satu lampu berisiko rendah, lalu pulihkan state.
2. Edit satu schedule, lalu pulihkan nilainya.
3. Jalankan satu room-user lighting action yang diizinkan.
4. Kirim overtime request, lalu lakukan Approve atau Reject dari NOC.
5. Pastikan hasil keputusan tampil pada dashboard room user.
6. Uji Force Close dan Resume hanya pada maintenance window.

Lanjutkan dengan [`V2_TEST_CHECKLIST.md`](V2_TEST_CHECKLIST.md), termasuk desktop, mobile, Companion App, keyboard, failure state, dan authorization.

## Rollback

### Frontend saja

Jika panel blank atau tidak stabil:

1. Pulihkan `mws-building-panel.js` dan `mws-global.js` sebelumnya.
2. Gunakan cache key baru atau pulihkan `module_url` sebelumnya.
3. Jalankan **Check configuration**.
4. Restart Home Assistant jika diperlukan.
5. Hard refresh browser dan reload Companion App.

Jangan mengubah package backend hanya untuk memperbaiki masalah rendering frontend.

### Backend

Jika package menyebabkan configuration error atau perilaku automation yang salah:

1. Pulihkan `/config/packages/` dari backup.
2. Jalankan **Check configuration**.
3. Restart hanya setelah pemeriksaan berhasil.
4. Verifikasi entity dan automation sebelum mengaktifkan kembali frontend controls.
