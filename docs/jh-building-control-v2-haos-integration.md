# Junior High Building Control V2 HAOS Integration

Panduan ini adalah sumber utama untuk build, deployment, verifikasi, dan rollback V2 di Home Assistant OS.

## Prinsip deployment

- Home Assistant tetap menjadi sumber kebenaran untuk entity, automation, script, authentication, dan authorization.
- Pasang dan verifikasi package backend sebelum mengganti frontend.
- Simpan backup konfigurasi HAOS dan bundle frontend yang sedang aktif.
- Jalankan **Check configuration** sebelum setiap restart.
- Uji Force Close dan Resume Normal Schedule hanya pada maintenance window yang terkontrol.
- Jangan edit file bundle `mws-building-panel.js` secara manual.

## Mapping repository ke HAOS

| Repository | HAOS |
| --- | --- |
| `custom_components/mws_smart_building/` | Source integration penyimpanan Dashboard Studio |
| `frontend/dist-haos/config/custom_components/mws_smart_building/` | `/config/custom_components/mws_smart_building/` |
| `packages/` | Source package backend, tidak disalin langsung saat staging tersedia |
| `frontend/dist-haos/config/packages/` | `/config/packages/` |
| `frontend/dist-haos/config/www/mws-building/` | `/config/www/mws-building/` |
| `frontend/dist-haos/panel_custom.yaml` | Referensi `/config/panel_custom.yaml` |

Jangan menyalin secret, `.storage/`, database, log, atau backup ke repository.

## 1. Build staging HAOS

Jalankan dari folder `frontend/`:

```powershell
npm ci
npm run build:haos
```

Hasil deployment berada di `frontend/dist-haos/` dan mencakup frontend React, custom integration penyimpanan Dashboard Studio, konfigurasi panel, panduan ini, serta sembilan package berikut. Edit source hanya di `custom_components/`, `packages/`, dan `frontend/src/`; file pada `dist-haos/config/` adalah salinan otomatis:

- `mws_environment.yaml`
- `it_room_smart_control.yaml`
- `makerspace_smart_lamp.yaml`
- `room_timer_controls_v2.yaml`
- `overtime_request_v2.yaml`
- `room_user_actions_v2.yaml`
- `noc_actions_v2.yaml`
- `school_schedule_global.yaml`
- `special_schedule_v1.yaml`

## Persistensi dan reset setting room

- Deploy `it_room_smart_control.yaml`, `makerspace_smart_lamp.yaml`, dan `room_timer_controls_v2.yaml` bersama-sama. Penghapusan `initial` membuat helper menyimpan nilai terakhir saat restart.
- Pada pemasangan pertama, setting operasional diinisialisasi ke default. Setelah itu reset berjalan pukul **00.05 waktu lokal Home Assistant**, atau saat startup jika waktu reset terlewat selama offline.
- Default: Smart Control IT Room/Makerspace dan Makerspace lamp auto-off ON; Observer Mode dan IT Manual Hold OFF. Threshold cahaya kembali 25/8/80; timer IT idle/vacancy/overtime/manual lock/confirmation kembali 15/60/30/60/3 menit; Makerspace lamp auto-off 120 menit.
- Force Close, Vacation Mode, jadwal, allowlist, approval policy, proteksi AC, dan overtime/Special Schedule aktif tidak direset. Ini bukan factory reset seluruh instalasi.
- Gunakan toggle Smart Control di dashboard untuk pause. Disable automation langsung di HA bukan setting harian yang didukung; automation safety/recovery tetap aktif setelah restart.
- Uji saat maintenance: ubah Smart Control ke OFF dan timer ke nilai lain, restart pada hari yang sama, pastikan nilainya bertahan. Lewati 00.05 dan pastikan default pulih. Uji juga HA offline melewati 00.05 lalu startup, dan restart kedua setelah catch-up untuk memastikan reset tidak terulang.

## 2. Backup HAOS

Sebelum menyalin file baru:

1. Buat backup Home Assistant yang dapat dipulihkan.
2. Simpan salinan `/config/packages/` yang sedang aktif.
3. Simpan salinan file berikut jika sudah ada:

```text
/config/www/mws-building/mws-building-panel.js
```

Backup frontend tidak perlu didaftarkan sebagai resource aktif.

## 3. Pasang integration Dashboard Studio

Integration ini hanya menyimpan susunan dashboard di storage internal Home Assistant. Integration tidak menyediakan service untuk mengontrol perangkat atau automation. Endpoint simpan hanya menerima Admin, sedangkan endpoint baca tersedia untuk user yang sudah terautentikasi agar Room User dapat menerima layout yang ditetapkan Admin.

### Pilihan A: HACS custom repository

Gunakan cara ini setelah repository memiliki GitHub release bertag, misalnya `v0.1.1`.

1. Buka **HACS > Integrations**.
2. Buka menu, lalu pilih **Custom repositories**.
3. Masukkan `https://github.com/JAJANG-IOT/mws-smart-building`.
4. Pilih kategori **Integration**, lalu tambahkan repository.
5. Buka **MWS Smart Building** dan unduh release terbaru.
6. Jalankan **Settings > System > Check configuration**.
7. Restart Home Assistant hanya jika pemeriksaan berhasil.
8. Buka **Settings > Devices & services > Add integration**.
9. Cari **MWS Smart Building** dan tambahkan satu kali.

HACS hanya memasang `custom_components/mws_smart_building/`. Panel React, package automation, dan `panel_custom.yaml` tetap dipasang secara terpisah dari staging `frontend/dist-haos/`.

### Pilihan B: Salin manual

Salin:

```text
frontend/dist-haos/config/custom_components/mws_smart_building/
-> /config/custom_components/mws_smart_building/
```

Lalu:

1. Jalankan **Check configuration**.
2. Restart Home Assistant hanya jika pemeriksaan berhasil.
3. Buka **Settings > Devices & services > Add integration**.
4. Cari **MWS Smart Building** dan tambahkan satu kali.
5. Pastikan integration tidak menampilkan error sebelum memasang frontend baru.

Rollback integration:

1. Hapus integration melalui **Settings > Devices & services**.
2. Restart Home Assistant.
3. Hapus `/config/custom_components/mws_smart_building/` jika versi lama tidak lagi diperlukan.
4. Dashboard kembali memakai manifest bawaan frontend.

## 4. Pasang package backend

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

## 5. Konfigurasi authorization

Isi helper berikut dengan Home Assistant user ID, dipisahkan koma:

- `input_text.mws_noc_user_ids`
- `input_text.mws_it_room_user_ids`
- `input_text.mws_makerspace_user_ids`

Gunakan user ID, bukan display name. Nilai kosong berarti protected action ditolak.

Routing dashboard:

- HA Admin/Owner masuk ke dashboard NOC/Admin.
- User dalam allowlist NOC masuk ke dashboard NOC/Admin.
- User dalam tepat satu allowlist room masuk ke dashboard room tersebut.
- Kontrol AC Room User tidak memanggil `mqtt.publish` langsung karena action itu khusus Admin. `script.mws_room_user_it_ac` memvalidasi user lalu mengirim request internal; automation executor memverifikasi ulang originating `context.user_id`, allowlist, jam sekolah, Force Close, holiday, dan cooldown sebelum menjalankan script IR dalam system context.
- User tanpa assignment atau dengan assignment ambigu mendapatkan `Dashboard not assigned`.

Frontend hanya menentukan tampilan. Script backend tetap wajib memeriksa authorization sebelum menjalankan physical action.

## 6. Pasang frontend

Salin:

```text
frontend/dist-haos/config/www/mws-building/mws-building-panel.js
-> /config/www/mws-building/mws-building-panel.js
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

### Prototype dashboard launcher Lovelace

Custom panel tidak muncul sebagai pilihan default pada **Settings > Dashboards** karena `panel_custom` bukan dashboard Lovelace. Prototype opsional ini membuat dashboard Lovelace native dengan satu tombol menuju `/mws-building`.

1. Salin:

   ```text
   frontend/dist-haos/config/dashboards/mws_launcher.yaml
   -> /config/dashboards/mws_launcher.yaml
   ```

2. Merge isi `frontend/dist-haos/lovelace_launcher.yaml` ke `/config/configuration.yaml`. Jika sudah ada blok `lovelace:`, tambahkan hanya entry `mws-launcher` di bawah `dashboards:`. Jangan membuat key `lovelace:` kedua.
3. Jalankan **Check configuration**, lalu restart jika valid.
4. Buka **Settings > Dashboards**. Dashboard **MWS Smart Building** sekarang dapat dipilih sebagai default global atau per-user.
5. Uji tombol **Open room operations**. Tombol harus membuka `/mws-building` dalam sesi Home Assistant yang sama.

Launcher tidak melakukan auto-redirect. Satu tap dipertahankan agar pengguna tetap dapat kembali ke dashboard dan Settings Home Assistant jika custom panel sedang bermasalah. Hapus entry `mws-launcher` dan file `/config/dashboards/mws_launcher.yaml` untuk rollback.

## 7. Verifikasi pertama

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

Lanjutkan dengan [`V2_TEST_CHECKLIST.md`](V2_TEST_CHECKLIST.md), termasuk desktop, mobile, Companion App, keyboard, failure state, authorization, dan Special Schedule.

## 8. Operasikan Special Schedule

Special Schedule saat ini menggunakan satu slot global untuk IT Room dan Makerspace. Membuat schedule baru mengganti schedule yang sedang aktif dan menjalankan hard shutdown pada area lama sebelum konfigurasi baru diterapkan.

Jalankan `script.mws_set_special_schedule` dari **Developer Tools -> Actions** menggunakan user yang ID-nya tercantum dalam `input_text.mws_noc_user_ids`.

Contoh Saturday Duty manual-first:

```yaml
action: script.mws_set_special_schedule
data:
  kind: SATURDAY_DUTY
  start_at: "2026-10-24 07:00:00"
  end_at: "2026-10-24 12:00:00"
  it_room: true
  makerspace: true
```

Contoh Saturday Event:

```yaml
action: script.mws_set_special_schedule
data:
  kind: SATURDAY_EVENT
  start_at: "2026-10-31 08:00:00"
  end_at: "2026-10-31 15:00:00"
  it_room: false
  makerspace: true
```

Contoh Overnight Camp lintas tanggal:

```yaml
action: script.mws_set_special_schedule
data:
  kind: OVERNIGHT_CAMP
  start_at: "2026-11-07 16:00:00"
  end_at: "2026-11-08 08:00:00"
  it_room: true
  makerspace: true
```

Perilaku yang harus diverifikasi:

- `SATURDAY_DUTY` membuka kontrol manual area terpilih tanpa auto-on perangkat ruangan.
- `SATURDAY_EVENT` dan `OVERNIGHT_CAMP` menjalankan policy otomatis area terpilih ketika `start_at` tercapai.
- Holiday boleh dioverride hanya untuk area yang tercantum dalam schedule aktif.
- `input_boolean.school_force_closed` selalu menang dan menjalankan hard shutdown.
- Saat `end_at`, semua area terpilih menjalankan hard shutdown, jenis schedule kembali ke `None`, dan target area dihapus.
- Restart Home Assistant mempertahankan schedule yang masih valid. Schedule kedaluwarsa dibersihkan dan area target dimatikan saat recovery.
- Schedule tidak berulang karena `start_at` dan `end_at` menyimpan tanggal lengkap.

Untuk membatalkan lebih awal, jalankan:

```yaml
action: script.mws_clear_special_schedule
```

Pembatalan hanya dapat dijalankan user NOC yang diizinkan dan selalu mematikan area target sebelum membersihkan schedule.

Entity utama untuk verifikasi:

- `binary_sensor.school_special_active`
- `input_select.mws_special_kind`
- `input_datetime.mws_special_start`
- `input_datetime.mws_special_end`
- `input_boolean.mws_special_it_room`
- `input_boolean.mws_special_makerspace`
- `sensor.it_room_operating_mode`
- `sensor.makerspace_operating_mode`

## Rollback

### Frontend saja

Jika panel blank atau tidak stabil:

1. Pulihkan `mws-building-panel.js` sebelumnya.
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
