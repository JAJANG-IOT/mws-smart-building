# HAOS Phase 3A Light Environment Migration

Fase 3A memindahkan keputusan pencahayaan IT Room dan Makerspace dari perhitungan PirateWeather per ruangan ke entity global `sensor.mws_light_environment`.

## Scope

Perubahan dilakukan pada:

- `packages/mws_environment.yaml`;
- `packages/it_room_smart_control.yaml`;
- `packages/makerspace_smart_lamp.yaml`.

Gunakan package environment terbaru agar gerimis dipetakan ke `CLOUDY`, hujan bermakna atau kondisi ekstrem tetap `DARK`, dan hasil `BRIGHT` saat elevasi matahari sangat rendah dibatasi menjadi `CLOUDY`. Open-Meteo `BRIGHT` dapat tetap menjadi `BRIGHT` saat BMKG hanya cerah berawan tanpa presipitasi dan elevasi matahari minimal `25°`.

Entity compatibility berikut tetap dipertahankan agar consumer dan dashboard lama tidak rusak:

- `sensor.it_room_light_condition`;
- `sensor.makerspace_light_condition`.

Keduanya sekarang hanya menerjemahkan state global:

| `sensor.mws_light_environment` | Compatibility state |
|---|---|
| `BRIGHT` | `Bright` |
| `CLOUDY` | `Dim` |
| `DARK` | `Dark` |
| `NIGHT` | `Dark` |
| `UNKNOWN` | `Unknown` |

`Unknown` tidak masuk cabang aksi Bright, Dim, atau Dark. Automation mempertahankan state lampu saat ini dan Bright Grace tidak boleh mematikan lampu berdasarkan data environment yang tidak cukup.

## Out of scope

Fase ini tidak:

- mengubah jadwal, overtime, vacancy timer, atau policy AC;
- menambahkan presence Makerspace tanpa sensor fisik;
- menghapus PirateWeather dari visual dashboard transisi;
- menghapus input number threshold lama;
- menambahkan alert Admin untuk provider unavailable;
- men-deploy konfigurasi secara otomatis.

Input number berikut sudah tidak dipakai untuk keputusan cahaya, tetapi dipertahankan sementara agar cleanup entity dilakukan terpisah setelah runtime stabil:

- `input_number.it_room_bright_elevation`;
- `input_number.it_room_dark_elevation`;
- `input_number.it_room_cloud_threshold`;
- `input_number.makerspace_bright_elevation`;
- `input_number.makerspace_dark_elevation`;
- `input_number.makerspace_cloud_threshold`.

## Prasyarat

Jangan deploy sebelum:

- `packages/mws_environment.yaml` sudah aktif;
- `sensor.mws_light_environment` tersedia;
- automation `automation.mws_confirm_global_light_environment` aktif;
- candidate dan stable state sudah pernah mencapai state valid;
- logical presence IT Room dari Fase 2 tetap bekerja.

## Backup

1. Buka **Settings > System > Backups**.
2. Buat backup konfigurasi Home Assistant.
3. Simpan salinan file produksi:

```text
/config/packages/it_room_smart_control.yaml
/config/packages/makerspace_smart_lamp.yaml
/config/packages/mws_environment.yaml
```

## Instalasi

Salin:

```text
packages/mws_environment.yaml
packages/it_room_smart_control.yaml
packages/makerspace_smart_lamp.yaml
```

ke:

```text
/config/packages/mws_environment.yaml
/config/packages/it_room_smart_control.yaml
/config/packages/makerspace_smart_lamp.yaml
```

Jangan menyalin package area tanpa `packages/mws_environment.yaml`. Kedua package sekarang bergantung pada `sensor.mws_light_environment`.

Perubahan ini tidak membutuhkan rebuild atau deployment panel React/Vite.

## Validasi sebelum restart

1. Buka **Developer Tools > YAML**.
2. Jalankan **Check configuration**.
3. Jangan restart jika pemeriksaan gagal.
4. Jika valid, restart Home Assistant.

## Verifikasi setelah restart

Jalankan template berikut melalui **Developer Tools > Template**:

```jinja
stable: {{ states('sensor.mws_light_environment') }}
candidate: {{ state_attr('sensor.mws_light_environment', 'candidate_state') }}
pending: {{ state_attr('sensor.mws_light_environment', 'confirmation_pending') }}
degraded: {{ state_attr('sensor.mws_light_environment', 'degraded') }}
reason: {{ state_attr('sensor.mws_light_environment', 'reason') }}

it_room:
  state: {{ states('sensor.it_room_light_condition') }}
  source: {{ state_attr('sensor.it_room_light_condition', 'source_entity') }}
  environment: {{ state_attr('sensor.it_room_light_condition', 'environment_state') }}
  reason: {{ state_attr('sensor.it_room_light_condition', 'reason') }}

makerspace:
  state: {{ states('sensor.makerspace_light_condition') }}
  source: {{ state_attr('sensor.makerspace_light_condition', 'source_entity') }}
  environment: {{ state_attr('sensor.makerspace_light_condition', 'environment_state') }}
  reason: {{ state_attr('sensor.makerspace_light_condition', 'reason') }}
```

Hasil yang diwajibkan:

- kedua atribut `source` bernilai `sensor.mws_light_environment`;
- kedua atribut `environment` sama dengan `stable`;
- state compatibility mengikuti tabel mapping;
- `reason` sama dengan reason environment global;
- perubahan candidate yang masih menunggu confirmation delay belum mengubah compatibility state.

## Uji perilaku

Lakukan pengujian saat perangkat aman untuk dikendalikan. Gunakan perubahan environment nyata; jangan memakai **Set state** pada entity produksi.

### IT Room

- `Dim` atau `Dark` tetap mengikuti policy presence, operating mode, manual hold, dan manual choice lock yang sudah ada.
- `Bright` tidak langsung mematikan lampu; vacancy policy tetap menentukan auto-off.
- `Unknown` tidak menyalakan atau mematikan lampu karena perubahan environment.

### Makerspace

- `Bright` dan `Dim` mematikan kedua lampu otomatis.
- Manual ON saat `Bright` atau `Dim` memulai grace timer 60 menit untuk lampu tersebut.
- `Dark` membatalkan grace timer dan menyalakan kedua lampu selama School Hours atau Overtime.
- Atribut `rain_watch` untuk satu jam berikutnya hanya informatif dan tidak menyalakan lampu langsung.
- `Unknown` tidak menjalankan Bright, Dim, atau Dark action.
- Closed dan Vacation tetap menjalankan hard shutdown sesuai policy lama.

Setelah deployment pertama policy ini, batalkan timer lama melalui **Developer Tools > Actions**:

```yaml
action: timer.cancel
target:
  entity_id:
    - timer.makerspace_left_bright_grace
    - timer.makerspace_right_bright_grace
```

Kemudian jalankan evaluasi policy terbaru:

```yaml
action: script.makerspace_v4_apply_weather
data:
  source: "Post-deployment policy check"
```

### NIGHT

Saat `sun.sun` berubah menjadi `below_horizon`, pastikan:

```text
sensor.mws_light_environment: NIGHT
sensor.it_room_light_condition: Dark
sensor.makerspace_light_condition: Dark
```

Operating mode tetap menentukan apakah automation area boleh mengendalikan lampu.

### Log dan trace

Periksa **Settings > System > Logs** dan trace automation berikut:

```text
automation.mws_confirm_global_light_environment
automation.it_room_v2_light_condition_manager
automation.makerspace_v4_light_condition_changed
```

Pastikan tidak ada error template, entity unavailable berulang, atau perubahan perangkat di luar policy.

## Kriteria lulus

Fase 3A dinyatakan stabil setelah:

- IT Room dan Makerspace menunjukkan mapping compatibility yang sama;
- atribut `source_entity` menunjuk ke `sensor.mws_light_environment`;
- transisi ke `DARK`, `CLOUDY`, atau `BRIGHT` menjalankan policy lama yang sesuai;
- `UNKNOWN` tidak memicu auto-on atau auto-off;
- `NIGHT` berasal dari `sun.sun` dan dipetakan menjadi `Dark`;
- tidak ada automation area yang menghitung keputusan cahaya langsung dari PirateWeather;
- tidak ada error baru pada log Home Assistant.

## Rollback

Jika config check, startup, atau automation bermasalah:

1. Pulihkan file lama:

```text
/config/packages/it_room_smart_control.yaml
/config/packages/makerspace_smart_lamp.yaml
```

2. Jangan hapus `packages/mws_environment.yaml`; package tersebut tetap diperlukan untuk normalisasi dan logical presence IT Room.
3. Jalankan **Check configuration**.
4. Restart Home Assistant hanya jika pemeriksaan valid.
5. Verifikasi sensor legacy kembali menggunakan perilaku sebelum Fase 3A.

Rollback package area akan mengaktifkan kembali ketergantungan keputusan cahaya lama terhadap PirateWeather. Gunakan hanya untuk pemulihan sementara dan lanjutkan observasi provider sebelum mencoba migrasi ulang.
