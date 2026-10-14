# HAOS Phase 3B Weather Panel Migration

Fase 3B memindahkan panel React/Vite dari PirateWeather ke Open-Meteo tanpa mengubah automation lampu.

## Scope

Panel Building Control menggunakan:

- `weather.mws_open_meteo` untuk kondisi current, suhu, dan forecast;
- `sensor.mws_weather_condition` untuk label cuaca Indonesia;
- `sun.sun` untuk sunrise dan sunset pada dialog detail cuaca.

PirateWeather tetap terpasang selama masa evaluasi, tetapi tidak lagi menjadi sumber panel aktif.

## Out of scope

Fase ini tidak:

- mengubah `sensor.mws_light_environment` atau automation lampu;
- menghapus integrasi dan entity PirateWeather;
- mengubah package Home Assistant;
- menambahkan humidity palsu saat Open-Meteo tidak menyediakannya.

## Prasyarat

Pastikan entity berikut tersedia dan bukan `unavailable`:

```text
weather.mws_open_meteo
sensor.mws_weather_condition
sun.sun
```

Kategori `sensor.mws_weather_condition` yang didukung:

```text
CERAH
CERAH_BERAWAN
BERAWAN
GERIMIS
HUJAN
HUJAN_LEBAT
BADAI_PETIR
KABUT
UNKNOWN
```

## Test lokal

Dari folder `frontend`:

```powershell
npm run dev
```

Buka URL yang ditampilkan Vite, biasanya:

```text
http://localhost:5173
```

Periksa:

- weather pill menampilkan suhu dan label `Cerah Berawan`;
- weather pill tidak menampilkan humidity;
- klik weather pill tetap menjalankan perilaku lokal tanpa error;
- query `?fault=weather` menampilkan kondisi unavailable sesuai mekanisme preview yang tersedia;
- layout desktop dan mobile tidak berubah.

Hentikan Vite setelah pengujian lokal selesai.

## Build

Dari folder `frontend`:

```powershell
npm run lint
npm run build
npm run build:haos
```

Artifact panel berada di:

```text
frontend/dist-haos/config/www/mws-building/mws-building-panel.js
```

## Backup

Sebelum menyalin artifact baru:

1. Buka **Settings > System > Backups** dan buat backup konfigurasi.
2. Simpan salinan file berikut:

```text
/config/www/mws-building/mws-building-panel.js
```

3. Catat nilai `panel_custom.module_url` yang sedang aktif.

## Instalasi

Salin:

```text
frontend/dist-haos/config/www/mws-building/mws-building-panel.js
```

ke:

```text
/config/www/mws-building/mws-building-panel.js
```

Naikkan cache key pada konfigurasi panel. Contoh:

```yaml
panel_custom:
  - name: mws-building-panel
    url_path: mws-building
    sidebar_title: MWS Smart Building
    sidebar_icon: mdi:office-building-cog
    module_url: /local/mws-building/mws-building-panel.js?v=20261007-openmeteo1
    embed_iframe: true
    require_admin: false
```

Gunakan cache key baru pada setiap deployment panel.

## Validasi sebelum restart

1. Buka **Developer Tools > YAML**.
2. Jalankan **Check configuration**.
3. Jangan restart jika pemeriksaan gagal.
4. Jika valid, restart Home Assistant.
5. Lakukan hard refresh pada browser atau hapus cache WebView Companion App.

## Verifikasi setelah restart

Jalankan template berikut melalui **Developer Tools > Template**:

```jinja
open_meteo:
  state: {{ states('weather.mws_open_meteo') }}
  temperature: {{ state_attr('weather.mws_open_meteo', 'temperature') }}
  supported_features: {{ state_attr('weather.mws_open_meteo', 'supported_features') }}

weather_condition:
  state: {{ states('sensor.mws_weather_condition') }}
  source: {{ state_attr('sensor.mws_weather_condition', 'source') }}
  open_meteo_condition: {{ state_attr('sensor.mws_weather_condition', 'open_meteo_condition') }}
  bmkg_description: {{ state_attr('sensor.mws_weather_condition', 'bmkg_description') }}
```

Hasil yang diharapkan:

- `weather.mws_open_meteo` tersedia;
- suhu pada weather pill sama dengan atribut `temperature` Open-Meteo;
- label panel mengikuti `sensor.mws_weather_condition`, misalnya `CERAH_BERAWAN` tampil sebagai `Cerah Berawan`;
- health item menampilkan `Open-Meteo online`;
- dialog detail menggunakan forecast Open-Meteo;
- tidak ada error baru pada console browser atau log Home Assistant.

## Pemeriksaan interaksi

- Weather pill dapat difokuskan dengan keyboard.
- Enter atau Space membuka detail cuaca pada HAOS.
- Dialog detail dapat ditutup sesuai perilaku modul cuaca yang sudah ada.
- Tampilan tetap terbaca pada desktop dan mobile.
- Loading, missing entity, dan unavailable state tidak membuat panel crash.

## Kriteria lulus

Fase 3B lulus jika:

- panel aktif tidak membaca `weather.pirateweather`;
- current weather dan forecast berasal dari `weather.mws_open_meteo`;
- label kondisi berasal dari `sensor.mws_weather_condition`;
- automation lampu tetap membaca `sensor.mws_light_environment`;
- PirateWeather tetap tersedia untuk evaluasi dan rollback;
- tidak ada error baru pada panel dan Home Assistant.

## Rollback

Jika panel gagal dimuat atau detail cuaca bermasalah:

1. Pulihkan backup `/config/www/mws-building/mws-building-panel.js`.
2. Gunakan cache key rollback yang baru atau kembalikan konfigurasi panel sebelumnya.
3. Jalankan **Check configuration**.
4. Restart Home Assistant jika konfigurasi valid.
5. Hard refresh browser.

Rollback panel tidak membutuhkan perubahan pada automation atau package Home Assistant.
