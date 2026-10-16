# HAOS Phase 1 Global Environment Deployment

Fase 1 memasang normalisasi lingkungan global dalam mode observasi. Package ini tidak memanggil service perangkat fisik dan belum mengganti automation IT Room atau Makerspace.

## Scope

Package `packages/mws_environment.yaml` menyediakan:

- `sensor.mws_open_meteo_outlook`: ringkasan forecast hourly Open-Meteo;
- `sensor.mws_bmkg_outlook`: ringkasan outlook BMKG;
- `sensor.mws_weather_condition`: kategori cuaca deskriptif global;
- `sensor.mws_light_environment_candidate`: hasil matriks provider tanpa confirmation delay;
- `sensor.mws_light_environment`: state global yang sudah melalui confirmation delay;
- `binary_sensor.smp_it_room_presence`: adapter logical presence untuk PIR IT Room;
- `input_select.mws_light_environment_state`: penyimpanan state stabil internal;
- `automation.mws_confirm_global_light_environment`: confirmation delay tanpa kontrol perangkat.

Kategori cuaca deskriptif:

- `CERAH`
- `CERAH_BERAWAN`
- `BERAWAN`
- `GERIMIS`
- `HUJAN`
- `HUJAN_LEBAT`
- `BADAI_PETIR`
- `KABUT`
- `UNKNOWN`

Kategori ini hanya untuk status dan tampilan. Automation lampu tetap membaca `sensor.mws_light_environment`.

State lingkungan global:

- `NIGHT`
- `DARK`
- `CLOUDY`
- `BRIGHT`
- `UNKNOWN`

Klasifikasi presipitasi awal:

- kurang dari `0.1 mm/jam`: mengikuti kondisi dan tutupan awan;
- `0.1` sampai kurang dari `1.0 mm/jam`: `CLOUDY`;
- `1.0 mm/jam` atau lebih: `DARK`;
- hujan sedang/lebat, petir, pouring, hail, dan kondisi ekstrem: `DARK`.

Jika kedua provider menghasilkan `BRIGHT` tetapi elevasi matahari masih di bawah `8°`, candidate dibatasi menjadi `CLOUDY`. Saat Open-Meteo `BRIGHT`, BMKG hanya `Partly Cloudy` tanpa presipitasi, dan elevasi matahari minimal `25°`, candidate menjadi `BRIGHT` dengan reason `high_sun_dry_partial_cloud_override`. Override ini tidak berlaku untuk BMKG `cloudy`, `overcast`, `fog`, hujan, atau kondisi ekstrem.

Presence tetap berupa entity per area karena state fisiknya berbeda. Logic cuaca dan normalisasi lingkungan hanya dibuat satu kali secara global.

## Out of scope

Fase ini tidak:

- mengubah automation lampu atau AC produksi;
- mengganti referensi PirateWeather yang sudah ada;
- membuat presence Makerspace tanpa sensor fisik;
- menghapus entity compatibility lama;
- memanggil `switch.turn_on`, `switch.turn_off`, `light.turn_on`, atau service perangkat lain.

## Backup

Sebelum menyalin package:

1. Buka **Settings → System → Backups**.
2. Buat backup konfigurasi Home Assistant.
3. Pastikan salinan package produksi saat ini tersedia.

## Instalasi

Salin:

```text
packages/mws_environment.yaml
```

ke:

```text
/config/packages/mws_environment.yaml
```

Pastikan `/config/configuration.yaml` sudah memuat package directory. Jangan menambahkan include kedua jika package lain di `/config/packages/` sudah aktif.

## Validasi sebelum restart

1. Buka **Developer Tools → YAML**.
2. Jalankan **Check configuration**.
3. Jangan restart jika pemeriksaan gagal.
4. Jika valid, restart Home Assistant.

## Verifikasi entity

Setelah restart, buka **Developer Tools → States** dan pastikan entity berikut tersedia:

```text
sensor.mws_open_meteo_outlook
sensor.mws_bmkg_outlook
sensor.mws_weather_condition
sensor.mws_light_environment_candidate
sensor.mws_light_environment
binary_sensor.smp_it_room_presence
input_select.mws_light_environment_state
automation.mws_confirm_global_light_environment
```

Nilai yang valid untuk sensor outlook/environment adalah:

```text
UNKNOWN
NIGHT
DARK
CLOUDY
BRIGHT
```

`sensor.mws_open_meteo_outlook` dan `sensor.mws_bmkg_outlook` tidak menghasilkan `NIGHT`; state tersebut hanya ditentukan oleh `sun.sun` pada sensor environment.

## Confirmation delay

| Candidate | Delay |
|---|---:|
| `NIGHT` | langsung |
| `DARK` | 5 menit |
| `CLOUDY` | 10 menit |
| `BRIGHT` | 15 menit |
| `UNKNOWN` | 5 menit |

Selama delay, atribut `confirmation_pending` pada `sensor.mws_light_environment` bernilai `true`. Jika candidate berubah sebelum delay selesai, timer dibatalkan dan dimulai ulang untuk candidate terbaru.

## Pemeriksaan observer mode

Gunakan template berikut:

```jinja
open_meteo: {{ states('sensor.mws_open_meteo_outlook') }}
open_meteo_condition: {{ state_attr('sensor.mws_open_meteo_outlook', 'condition') }}
open_meteo_cloud: {{ state_attr('sensor.mws_open_meteo_outlook', 'cloud_coverage') }}
open_meteo_precipitation: {{ state_attr('sensor.mws_open_meteo_outlook', 'precipitation') }}
bmkg: {{ states('sensor.mws_bmkg_outlook') }}
bmkg_condition: {{ state_attr('sensor.mws_bmkg_outlook', 'condition') }}
bmkg_cloud: {{ state_attr('sensor.mws_bmkg_outlook', 'cloud_coverage') }}
bmkg_precipitation: {{ state_attr('sensor.mws_bmkg_outlook', 'precipitation') }}
weather_condition: {{ states('sensor.mws_weather_condition') }}
weather_bmkg_description: {{ state_attr('sensor.mws_weather_condition', 'bmkg_description') }}
candidate: {{ states('sensor.mws_light_environment_candidate') }}
stable: {{ states('sensor.mws_light_environment') }}
pending: {{ state_attr('sensor.mws_light_environment', 'confirmation_pending') }}
degraded: {{ state_attr('sensor.mws_light_environment', 'degraded') }}
reason: {{ state_attr('sensor.mws_light_environment', 'reason') }}
presence: {{ states('binary_sensor.smp_it_room_presence') }}
presence_source: {{ state_attr('binary_sensor.smp_it_room_presence', 'source_entity') }}
```

Periksa juga:

1. Saat `sun.sun` menjadi `below_horizon`, candidate berubah ke `NIGHT` tanpa bergantung pada provider cuaca.
2. `binary_sensor.smp_it_room_presence` mengikuti PIR fisik.
3. Saat PIR fisik unavailable, logical presence juga unavailable.
4. Tidak ada switch, light, atau AC yang berubah akibat package ini.
5. Tidak ada error `mws_environment`, `weather.get_forecasts`, atau template di **Settings → System → Logs**.

## Hasil observasi dan tuning presipitasi

Deploy awal sebelum tuning pernah menghasilkan BMKG `DARK` untuk kondisi `Mostly Cloudy` dengan presipitasi `0.3 mm/jam`. Perilaku historis tersebut berasal dari ambang lama `0.1 mm/jam` yang langsung dianggap `DARK` dan bukan lagi hasil yang diharapkan.

Dengan threshold terbaru, contoh yang sama harus menghasilkan:

```yaml
open_meteo:
  state: CLOUDY
  condition: cloudy
  cloud_coverage_percent: 100
  precipitation_mm: 0.0
bmkg:
  state: CLOUDY
  condition: Mostly Cloudy
  cloud_coverage_percent: 100
  precipitation_mm_per_hour: 0.3
light_environment:
  candidate: CLOUDY
  reason: open_meteo_cloudy
```

Setelah menyalin package terbaru, jalankan **Check configuration** dan restart Home Assistant. Jika stable state sebelumnya `DARK`, candidate akan berubah lebih dahulu menjadi `CLOUDY`. Stable state baru berubah setelah confirmation delay `CLOUDY` selama 10 menit, selama candidate tidak berubah kembali.

Untuk kondisi siang seperti Open-Meteo `sunny`, BMKG `Partly Cloudy`, presipitasi BMKG di bawah `0.1 mm/jam`, dan elevasi matahari minimal `25°`, hasil yang diharapkan adalah candidate `BRIGHT` dengan reason `high_sun_dry_partial_cloud_override`. Stable state berubah menjadi `BRIGHT` setelah confirmation delay 15 menit.

## Masa observasi

Amati minimum satu siklus siang–malam sebelum menghubungkan automation area. Catat:

- waktu perubahan candidate dan stable state;
- kondisi Open-Meteo dan BMKG;
- setiap periode `UNKNOWN` atau degraded;
- perbedaan provider;
- apakah confirmation delay mencegah perubahan berulang.

Jangan mengubah state melalui **Developer Tools → States → Set state** untuk pengujian produksi.

## Rollback

Jika config check atau startup bermasalah:

1. Hapus atau pindahkan `/config/packages/mws_environment.yaml` keluar dari package directory.
2. Jalankan **Check configuration**.
3. Restart Home Assistant hanya jika pemeriksaan valid.

Rollback ini tidak memerlukan perubahan pada package IT Room atau Makerspace karena Fase 1 belum menghubungkan normalizer ke automation produksi.
