# HAOS Open-Meteo-only Weather Deployment

Mode ini menggunakan:

- `sun.sun` sebagai sumber NIGHT;
- `weather.mws_open_meteo` sebagai satu-satunya provider cuaca aktif;
- `sensor.mws_light_environment` sebagai input automation area.

BMKG dan PirateWeather tidak dibaca oleh logic aktif. Integrasinya boleh tetap terpasang agar rollback atau evaluasi ulang tetap mudah.

## File yang diperbarui

Salin file berikut ke Home Assistant:

```text
packages/mws_environment.yaml
packages/it_room_smart_control.yaml
```

Tujuan di HAOS:

```text
/config/packages/mws_environment.yaml
/config/packages/it_room_smart_control.yaml
```

Jika dashboard YAML lama masih digunakan, salin juga:

```text
dashboards/building_control.yaml
```

ke lokasi dashboard YAML yang saat ini dikonfigurasi di HAOS. Panel React/Vite aktif tidak memerlukan file dashboard YAML ini.

## Backup

Sebelum mengganti file:

1. Buka **Settings → System → Backups**.
2. Buat backup konfigurasi.
3. Simpan salinan file package yang sedang aktif.
4. Jangan hapus integrasi BMKG atau PirateWeather pada tahap ini.

## Instalasi

1. Ganti kedua package di `/config/packages/`.
2. Buka **Developer Tools → YAML**.
3. Jalankan **Check configuration**.
4. Jangan restart jika pemeriksaan gagal.
5. Jika valid, restart Home Assistant.

## Entity yang diharapkan

Setelah restart, pastikan entity berikut tersedia:

```text
sensor.mws_open_meteo_outlook
sensor.mws_weather_condition
sensor.mws_light_environment_candidate
sensor.mws_light_environment
weather.it_room_weather_visual
```

`sensor.mws_bmkg_outlook` tidak lagi dibuat oleh package ini. Jika entity lama masih terlihat setelah restart, entity tersebut dapat berstatus restored/unavailable sampai Home Assistant membersihkan registry. Entity itu tidak dibaca oleh logic aktif.

## Self-check

Buka **Developer Tools → Template**, lalu jalankan:

```jinja
time: {{ now().isoformat() }}

sun:
  state: {{ states('sun.sun') }}
  elevation: {{ state_attr('sun.sun', 'elevation') }}

open_meteo:
  weather_state: {{ states('weather.mws_open_meteo') }}
  outlook: {{ states('sensor.mws_open_meteo_outlook') }}
  condition: {{ state_attr('sensor.mws_open_meteo_outlook', 'condition') }}
  cloud: {{ state_attr('sensor.mws_open_meteo_outlook', 'cloud_coverage') }}
  precipitation: {{ state_attr('sensor.mws_open_meteo_outlook', 'precipitation') }}

weather_condition:
  state: {{ states('sensor.mws_weather_condition') }}
  source: {{ state_attr('sensor.mws_weather_condition', 'source') }}
  source_entity: {{ state_attr('sensor.mws_weather_condition', 'source_entity') }}

environment:
  candidate: {{ states('sensor.mws_light_environment_candidate') }}
  stable: {{ states('sensor.mws_light_environment') }}
  pending: {{ state_attr('sensor.mws_light_environment', 'confirmation_pending') }}
  source: {{ state_attr('sensor.mws_light_environment', 'source') }}
  degraded: {{ state_attr('sensor.mws_light_environment', 'degraded') }}
  reason: {{ state_attr('sensor.mws_light_environment', 'reason') }}

compatibility:
  it_room: {{ states('sensor.it_room_light_condition') }}
  makerspace: {{ states('sensor.makerspace_light_condition') }}
```

Hasil normal:

- `weather_condition.source` = `open_meteo`;
- `environment.source` = `sun_and_open_meteo`;
- saat matahari di bawah horizon, candidate menjadi `NIGHT`;
- saat matahari di atas horizon, candidate mengikuti outlook Open-Meteo;
- `partlycloudy` tanpa presipitasi dan cloud cover di bawah 70% tetap `BRIGHT`;
- outlook `BRIGHT` pada elevasi matahari di bawah 8° dibatasi menjadi `CLOUDY`;
- `stable` dapat tertinggal selama confirmation delay;
- tidak ada atribut atau reason yang menyebut BMKG atau PirateWeather.

## Mapping environment

| Kondisi | Candidate |
|---|---|
| `sun.sun` below horizon | `NIGHT` |
| Sun unavailable | `UNKNOWN` |
| Open-Meteo `DARK` | `DARK` |
| Open-Meteo `CLOUDY` | `CLOUDY` |
| Open-Meteo `BRIGHT`, elevasi matahari < 8° | `CLOUDY` |
| Open-Meteo `BRIGHT`, elevasi matahari ≥ 8° | `BRIGHT` |
| Open-Meteo unavailable | `UNKNOWN` |

Klasifikasi outlook Open-Meteo menggunakan presipitasi dan cloud cover forecast per jam. `partlycloudy` tidak otomatis berarti cahaya gelap; state menjadi `CLOUDY` hanya ketika presipitasi minimal 0,1 mm atau cloud cover minimal 70%.

Confirmation delay tetap berlaku:

| Candidate | Delay |
|---|---:|
| `NIGHT` | langsung |
| `DARK` | 5 menit |
| `CLOUDY` | 10 menit |
| `BRIGHT` | 15 menit |
| `UNKNOWN` | 5 menit |

## Uji kegagalan Open-Meteo

Jangan menonaktifkan integrasi ketika lampu sedang berada dalam kondisi kritis. Jika aman untuk diuji:

1. Catat state lampu dan automation sebelum pengujian.
2. Reload atau hentikan sementara sumber Open-Meteo melalui UI integrasi.
3. Pastikan candidate berubah menjadi `UNKNOWN` setelah data forecast tidak tersedia.
4. Setelah confirmation delay, stable menjadi `UNKNOWN`.
5. Pastikan compatibility sensor menjadi `Unknown` dan perubahan environment tidak menjalankan aksi Bright/Dim/Dark baru.
6. Aktifkan kembali Open-Meteo dan pastikan state pulih setelah confirmation delay.

## Pemeriksaan log

Periksa **Settings → System → Logs** dan trace:

```text
automation.mws_confirm_global_light_environment
automation.it_room_v2_light_condition_manager
automation.makerspace_v4_light_condition_changed
```

Tidak boleh ada error template, referensi entity BMKG/PirateWeather dari package aktif, atau service call di luar policy area.

## Rollback

Jika config check atau runtime bermasalah:

1. Pulihkan salinan lama `mws_environment.yaml` dan `it_room_smart_control.yaml`.
2. Jalankan **Check configuration**.
3. Restart hanya jika pemeriksaan valid.
4. Jalankan kembali self-check versi package yang dipulihkan.

Mode Open-Meteo-only adalah keputusan deployment sementara. Target multi-provider pada PRD tetap memerlukan evaluasi terpisah sebelum diaktifkan kembali.
