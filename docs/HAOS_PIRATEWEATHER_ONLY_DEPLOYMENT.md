# HAOS PirateWeather-only Weather Deployment

Deployment ini menggunakan:

- `sun.sun` untuk menentukan siang dan malam;
- `weather.pirateweather` sebagai satu-satunya provider cuaca aktif;
- `sensor.mws_light_environment` sebagai input automation area.

Open-Meteo dan BMKG tidak dibaca oleh jalur runtime cuaca aktif. Integrasinya boleh tetap terpasang untuk evaluasi atau rollback, tetapi tidak diperlukan oleh package ini.

## File yang perlu disalin

Build staging dari folder `frontend`:

```powershell
npm run build:haos
```

Salin file berikut dari `frontend/dist-haos/` ke HAOS:

```text
config/packages/mws_environment.yaml
config/packages/it_room_smart_control.yaml
config/packages/makerspace_smart_lamp.yaml
config/packages/room_timer_controls_v2.yaml
config/packages/overtime_request_v2.yaml
config/packages/room_user_actions_v2.yaml
config/packages/noc_actions_v2.yaml
config/packages/school_schedule_global.yaml
config/packages/special_schedule_v1.yaml
config/www/mws-building/mws-building-panel.js
panel_custom.yaml
```

Tujuan package dan bundle:

```text
/config/packages/mws_environment.yaml
/config/packages/it_room_smart_control.yaml
/config/packages/makerspace_smart_lamp.yaml
/config/packages/room_timer_controls_v2.yaml
/config/packages/overtime_request_v2.yaml
/config/packages/room_user_actions_v2.yaml
/config/packages/noc_actions_v2.yaml
/config/packages/school_schedule_global.yaml
/config/packages/special_schedule_v1.yaml
/config/www/mws-building/mws-building-panel.js
```

Gunakan cache key berikut pada konfigurasi panel:

```yaml
module_url: /local/mws-building/mws-building-panel.js?v=20261031-mobile-nav1
```

## Urutan deployment

1. Buat backup Home Assistant dan salinan file aktif.
2. Salin semua sembilan package dari staging ke `/config/packages/`.
3. Jalankan **Developer Tools > YAML > Check configuration**.
4. Jangan restart jika pemeriksaan gagal.
5. Restart Home Assistant jika konfigurasi valid.
6. Pastikan entity cuaca dan environment tersedia.
7. Salin `mws-building-panel.js` ke `/config/www/mws-building/`.
8. Terapkan `panel_custom.yaml` atau samakan `module_url` pada konfigurasi aktif.
9. Hard refresh browser atau tutup dan buka kembali Companion App.

## Entity yang diharapkan

```text
weather.pirateweather
sensor.mws_pirateweather_outlook
sensor.mws_weather_condition
sensor.mws_light_environment_candidate
sensor.mws_light_environment
weather.it_room_weather_visual
sensor.it_room_light_condition
sensor.makerspace_light_condition
```

Entity `sensor.mws_open_meteo_outlook` tidak lagi dibuat atau dibaca oleh package aktif. Jika entity lama masih muncul sebagai restored atau unavailable, entity tersebut bukan bagian dari runtime baru.

## Self-check

Buka **Developer Tools > Template**, lalu jalankan:

```jinja
time: {{ now().isoformat() }}

sun:
  state: {{ states('sun.sun') }}
  elevation: {{ state_attr('sun.sun', 'elevation') }}

pirateweather:
  state: {{ states('weather.pirateweather') }}
  temperature: {{ state_attr('weather.pirateweather', 'temperature') }}
  humidity: {{ state_attr('weather.pirateweather', 'humidity') }}
  outlook: {{ states('sensor.mws_pirateweather_outlook') }}
  condition: {{ state_attr('sensor.mws_pirateweather_outlook', 'condition') }}
  cloud: {{ state_attr('sensor.mws_pirateweather_outlook', 'cloud_coverage') }}
  precipitation: {{ state_attr('sensor.mws_pirateweather_outlook', 'precipitation') }}
  rain_watch: {{ state_attr('sensor.mws_pirateweather_outlook', 'rain_watch') }}

weather_pill:
  condition: {{ states('sensor.mws_weather_condition') }}
  source: {{ state_attr('sensor.mws_weather_condition', 'source') }}
  source_entity: {{ state_attr('sensor.mws_weather_condition', 'source_entity') }}
  provider_condition: {{ state_attr('sensor.mws_weather_condition', 'provider_condition') }}

environment:
  candidate: {{ states('sensor.mws_light_environment_candidate') }}
  stable: {{ states('sensor.mws_light_environment') }}
  pending: {{ state_attr('sensor.mws_light_environment', 'confirmation_pending') }}
  source: {{ state_attr('sensor.mws_light_environment', 'weather_source') }}
  degraded: {{ state_attr('sensor.mws_light_environment', 'degraded') }}
  reason: {{ state_attr('sensor.mws_light_environment', 'reason') }}

rooms:
  it_room: {{ states('sensor.it_room_light_condition') }}
  makerspace: {{ states('sensor.makerspace_light_condition') }}
```

Hasil normal:

- `weather_pill.source` bernilai `pirateweather`;
- `weather_pill.source_entity` bernilai `weather.pirateweather`;
- saat `sun.sun` berada di bawah horizon, candidate bernilai `NIGHT`;
- `sunny` dan `partlycloudy` pada siang hari bernilai `BRIGHT`;
- `cloudy`, `fog`, dan `windy-variant` bernilai `CLOUDY`;
- hujan aktual minimal 1 mm atau cuaca berat bernilai `DARK`;
- outlook `BRIGHT` saat elevasi matahari di bawah 8 derajat dibatasi menjadi `CLOUDY`;
- stable dapat tertinggal dari candidate selama confirmation delay.

## Confirmation delay

| Candidate | Delay |
|---|---:|
| `NIGHT` | langsung |
| `DARK` | 5 menit |
| `CLOUDY` | 10 menit |
| `BRIGHT` | 15 menit |
| `UNKNOWN` | 5 menit |

Forecast hujan jam berikutnya tersedia melalui atribut `rain_watch`. Atribut ini memberi informasi prediksi, tetapi tidak menyalakan lampu selama kondisi aktual masih `BRIGHT`.

## Uji provider unavailable

Lakukan hanya saat aman untuk menguji automation lampu:

1. Catat state lampu dan automation sebelum pengujian.
2. Reload atau hentikan sementara integrasi PirateWeather.
3. Pastikan `sensor.mws_pirateweather_outlook` berubah menjadi `UNKNOWN` saat forecast tidak tersedia.
4. Pastikan candidate dan stable mengikuti jalur aman setelah confirmation delay.
5. Aktifkan kembali PirateWeather dan pastikan state pulih.

## Pemeriksaan log

Periksa **Settings > System > Logs** dan trace berikut:

```text
automation.mws_confirm_global_light_environment
automation.it_room_v2_light_condition_manager
automation.makerspace_v4_light_condition_changed
```

Tidak boleh ada error template atau service call di luar policy area.

## Rollback

1. Pulihkan package dan bundle dari backup.
2. Kembalikan cache key panel sebelumnya.
3. Jalankan **Check configuration**.
4. Restart hanya jika pemeriksaan valid.
5. Jalankan self-check yang sesuai dengan versi package yang dipulihkan.
