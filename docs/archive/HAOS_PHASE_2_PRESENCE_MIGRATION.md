# HAOS Phase 2 Logical Presence Migration

Fase 2 memindahkan consumer IT Room dari PIR fisik ke entity logis `binary_sensor.smp_it_room_presence`. Sensor fisik tetap menjadi source adapter di `packages/mws_environment.yaml`.

## Prasyarat

Jangan deploy Fase 2 sebelum seluruh syarat berikut terpenuhi:

- `packages/mws_environment.yaml` sudah aktif dan tidak menghasilkan error;
- custom panel React/Vite MWS sudah terdaftar melalui `panel_custom`;
- `binary_sensor.smp_it_room_presence` mengikuti perubahan PIR fisik dari `off` ke `on` dan kembali ke `off`;
- saat PIR fisik unavailable, logical presence juga unavailable;
- tidak ada perangkat yang berubah di luar policy yang diharapkan selama observasi Fase 1.

Transisi malam Fase 1 belum menjadi blocker deployment ini karena user memilih melanjutkan. Pengujian saat `sun.sun` berubah menjadi `below_horizon` tetap wajib dilakukan setelah deploy untuk memastikan candidate dan stable environment menjadi `NIGHT`.

## Scope

Perubahan dilakukan pada:

- `packages/it_room_smart_control.yaml`;
- `frontend/src/ha/entities.ts` sebagai kontrak entity panel React;
- bundle React/Vite `mws-building-panel.js`;
- konfigurasi `panel_custom` Home Assistant.

`dashboards/building_control.yaml` juga telah dimigrasikan dan dapat dipasang sebagai fallback Lovelace opsional. Dashboard utama HAOS tetap custom panel React/Vite.

Consumer yang sekarang membaca logical presence mencakup:

- trigger presence on dan off;
- pemeriksaan vacancy pada School Hours dan Overtime;
- room idle timer;
- lamp auto-off timer;
- manual choice lock dan reset;
- health, occupancy, summary, warning, dan diagnostic card pada dashboard.

Trigger ID internal `motion_on` dan `motion_off` tetap dipertahankan agar alur automation dan trace lama tidak berubah.

## Out of scope

Fase ini tidak:

- mengubah threshold, timer, atau policy lampu dan AC;
- mengubah logic cuaca atau referensi PirateWeather;
- membuat presence Makerspace;
- menghapus PIR fisik;
- mengubah source adapter di `packages/mws_environment.yaml`;
- men-deploy konfigurasi secara otomatis.

## Backup

Sebelum menyalin perubahan:

1. Buka **Settings > System > Backups**.
2. Buat backup konfigurasi Home Assistant.
3. Simpan salinan file produksi berikut:

```text
/config/packages/it_room_smart_control.yaml
/config/www/mws-building/mws-building-panel.js
/config/configuration.yaml
```

Jika fallback Lovelace dipasang, simpan juga `/config/dashboards/building_control.yaml`.

Pastikan `packages/mws_environment.yaml` yang sudah lolos observasi tetap tersedia di `/config/packages/`.

## Build panel React/Vite

Dari folder `frontend`, jalankan:

```sh
npm run build:haos
```

Bundle panel yang akan dipasang tersedia di:

```text
frontend/dist-haos/config/www/mws-building/mws-building-panel.js
```

## Instalasi

Salin file repository dan hasil build berikut:

```text
packages/it_room_smart_control.yaml
frontend/dist-haos/config/www/mws-building/mws-building-panel.js
```

ke lokasi produksi:

```text
/config/packages/it_room_smart_control.yaml
/config/www/mws-building/mws-building-panel.js
```

Pada blok `panel_custom` di `/config/configuration.yaml`, samakan `module_url` dengan cache-buster di `frontend/haos/panel_custom.yaml`:

```yaml
module_url: /local/mws-building/mws-building-panel.js?v=20261007-presence1
```

Jangan menyalin hanya package IT Room tanpa `packages/mws_environment.yaml`, karena automation dan panel sekarang bergantung pada `binary_sensor.smp_it_room_presence` yang dibuat oleh package environment.

Jika fallback Lovelace diperlukan, salin juga:

```text
dashboards/building_control.yaml
```

ke `/config/dashboards/building_control.yaml`. File ini bukan dashboard utama dan tidak wajib dipasang bila custom panel React bekerja normal.

## Validasi sebelum restart

1. Buka **Developer Tools > YAML**.
2. Jalankan **Check configuration**.
3. Jangan restart jika pemeriksaan gagal.
4. Jika valid, restart Home Assistant.
5. Setelah restart selesai, buka panel **MWS Smart Building**.
6. Lakukan hard refresh pada browser. Pada Companion App, muat ulang frontend atau tutup dan buka kembali aplikasi agar bundle dengan cache-buster baru digunakan.

## Verifikasi setelah restart

### 1. Kontrak logical presence

Jalankan template berikut di **Developer Tools > Template**:

```jinja
physical: {{ states('binary_sensor.it_motion_sensor_zigbee_occupancy') }}
logical: {{ states('binary_sensor.smp_it_room_presence') }}
source: {{ state_attr('binary_sensor.smp_it_room_presence', 'source_entity') }}
available: {{ states('binary_sensor.smp_it_room_presence') not in ['unknown', 'unavailable'] }}
```

Hasil normal:

- `physical` dan `logical` sama-sama `on` ketika PIR mendeteksi gerakan;
- keduanya kembali `off` setelah clear delay PIR selesai;
- `source` bernilai `binary_sensor.it_motion_sensor_zigbee_occupancy`.

### 2. Trigger automation

1. Pastikan automation **IT Room V2 - Motion and vacancy manager** aktif.
2. Picu PIR sampai logical presence berubah ke `on`.
3. Pastikan trace automation memakai trigger ID `motion_on`.
4. Tunggu logical presence kembali ke `off`.
5. Pastikan trace berikutnya memakai trigger ID `motion_off`.

Jangan mengubah state melalui **Developer Tools > States > Set state** untuk pengujian produksi.

### 3. Timer dan perilaku perangkat

Periksa bahwa:

- timer vacancy dimulai atau dibatalkan seperti sebelum migrasi;
- room idle hanya ditandai setelah logical presence tetap `off` selama durasi yang dikonfigurasi;
- manual choice lock tetap dihormati;
- tidak ada lampu atau AC berubah tanpa trigger dan kondisi policy yang valid;
- tidak ada automation berulang karena perubahan `unknown` atau `unavailable`.

### 4. Panel React/Vite

Periksa panel **MWS Smart Building** pada desktop dan mobile:

- metric **Occupancy** pada IT Room mengikuti `binary_sensor.smp_it_room_presence`;
- state `on` ditampilkan sebagai occupied dan state `off` sebagai clear;
- saat logical presence `unknown` atau `unavailable`, panel menampilkan status unavailable dan tidak mempertahankan state occupied lama;
- preview fault `it-sensor` tetap menghasilkan state sensor unavailable pada development preview;
- panel tidak menghasilkan error baru pada browser console;
- tidak ada card terpotong atau horizontal overflow.

Jika fallback Lovelace dipasang, periksa juga:

- card **IT Room Presence** menampilkan state logical presence yang sama;
- status health dan warnings menjadi bermasalah jika logical presence unavailable;
- card dapat dibuka dengan keyboard dan aksi `more-info` tetap bekerja.

### 5. Transisi malam Fase 1

Saat pengujian malam tersedia, pastikan:

- `sun.sun` berubah menjadi `below_horizon`;
- candidate dan stable `sensor.mws_light_environment` menjadi `NIGHT`;
- tidak ada perubahan lampu di luar policy yang diharapkan.

### 6. Log

Buka **Settings > System > Logs** dan pastikan tidak ada error terkait:

```text
binary_sensor.smp_it_room_presence
it_room_smart_control
mws-building-panel
building_control.yaml
mws_environment
```

## Kriteria lulus

Fase 2 dinyatakan stabil setelah:

- satu siklus presence `off > on > off` berhasil;
- trigger `motion_on` dan `motion_off` tercatat pada trace;
- timer vacancy tetap bekerja;
- panel React menampilkan logical presence dan status unavailable dengan benar;
- fallback Lovelace menampilkan state yang sama jika dipasang;
- tidak ada perubahan perangkat yang tidak diharapkan;
- tidak ada error baru pada log Home Assistant.

## Rollback

Jika config check, startup, automation, atau dashboard bermasalah:

1. Pulihkan package dan frontend lama:

```text
/config/packages/it_room_smart_control.yaml
/config/www/mws-building/mws-building-panel.js
/config/configuration.yaml
```

Jika fallback Lovelace dipasang, pulihkan juga `/config/dashboards/building_control.yaml`.

2. Pastikan `panel_custom.module_url` kembali memakai cache-buster bundle lama.
3. Jangan hapus `packages/mws_environment.yaml`; package tersebut tetap diperlukan untuk observasi Fase 1 kecuali error berasal dari package itu sendiri.
4. Jalankan **Check configuration**.
5. Restart Home Assistant hanya jika pemeriksaan valid.
6. Lakukan hard refresh lalu verifikasi panel lama dapat dibuka.
7. Verifikasi automation IT Room kembali membaca PIR fisik seperti sebelum migrasi.

Jika logical presence bermasalah tetapi konfigurasi masih dapat dibuka, rollback file consumer lebih aman daripada mengubah entity ID atau state secara manual di instance produksi.
