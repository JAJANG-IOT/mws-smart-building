# HAOS Phase 0 Entity Inventory

Fase ini hanya menginventaris entity dan atribut yang sudah tersedia di Home Assistant. Jangan mengubah package, automation, entity ID, atau perangkat produksi pada fase ini.

## Tujuan

Data ini diperlukan untuk menentukan:

- entity Open-Meteo yang menjadi sumber cuaca operasional utama;
- entity BMKG untuk outlook lokal dan peringatan;
- entity PirateWeather yang masih digunakan selama masa transisi;
- sensor fisik untuk logical presence IT Room dan Makerspace;
- atribut provider yang benar-benar tersedia sebelum membuat `sensor.mws_light_environment`.

## Cara menjalankan

1. Buka Home Assistant menggunakan akun Admin.
2. Buka **Developer Tools → Template**.
3. Jalankan setiap template di bawah secara terpisah.
4. Salin hasilnya ke bagian **Hasil inventaris** atau kirim hasilnya untuk diperiksa.
5. Jangan mengubah state melalui Developer Tools.

Hapus atau samarkan koordinat, API key, token, dan data pribadi jika ada di output. Entity ID, state cuaca, nama atribut, dan nilai sensor operasional perlu dipertahankan.

## 1. Daftar semua weather entity

```jinja
{% for entity in states.weather | sort(attribute='entity_id') %}
- entity_id: {{ entity.entity_id }}
  name: {{ entity.name }}
  state: {{ entity.state }}
  available: {{ entity.state not in ['unknown', 'unavailable'] }}
  attributes: {{ entity.attributes | to_json }}
{% else %}
- Tidak ada weather entity
{% endfor %}
```

Yang perlu diperhatikan:

- Entity Open-Meteo
- Entity PirateWeather
- Entity BMKG jika BMKG menyediakan domain `weather`
- Atribut `cloud_coverage`, `precipitation`, `precipitation_probability`, `humidity`, dan `temperature`
- Unit setiap atribut

## 2. Cari entity Open-Meteo, BMKG, dan PirateWeather di semua domain

```jinja
{% for entity in states | sort(attribute='entity_id') %}
  {% set entity_id = entity.entity_id | lower %}
  {% set name = entity.name | default('', true) | lower %}
  {% if 'open_meteo' in entity_id
        or 'open meteo' in name
        or 'open-meteo' in name
        or 'bmkg' in entity_id
        or 'bmkg' in name
        or 'pirateweather' in entity_id
        or 'pirate weather' in name %}
- entity_id: {{ entity.entity_id }}
  name: {{ entity.name }}
  state: {{ entity.state }}
  attributes: {{ entity.attributes | to_json }}
  {% endif %}
{% endfor %}
```

Output kosong tidak selalu berarti integrasi belum terpasang. Nama entity dapat telah diubah. Konfirmasikan juga melalui **Settings → Devices & services → Integrations**.

## 3. Daftar candidate motion, occupancy, dan presence

```jinja
{% for entity in states.binary_sensor | sort(attribute='entity_id') %}
  {% set entity_id = entity.entity_id | lower %}
  {% set name = entity.name | default('', true) | lower %}
  {% set device_class = entity.attributes.device_class | default('', true) | lower %}
  {% if device_class in ['motion', 'occupancy', 'presence']
        or 'motion' in entity_id
        or 'occupancy' in entity_id
        or 'presence' in entity_id
        or 'motion' in name
        or 'occupancy' in name
        or 'presence' in name %}
- entity_id: {{ entity.entity_id }}
  name: {{ entity.name }}
  state: {{ entity.state }}
  available: {{ entity.state not in ['unknown', 'unavailable'] }}
  device_class: {{ entity.attributes.device_class | default('not set', true) }}
  attributes: {{ entity.attributes | to_json }}
  {% endif %}
{% else %}
- Tidak ada binary sensor
{% endfor %}
```

Untuk setiap candidate, catat area fisik yang benar. Jangan menetapkan sensor IT Room sebagai sensor Makerspace hanya karena lokasinya berdekatan.

## 4. Periksa `sun.sun`

```jinja
entity_id: sun.sun
state: {{ states('sun.sun') }}
available: {{ states('sun.sun') not in ['unknown', 'unavailable'] }}
elevation: {{ state_attr('sun.sun', 'elevation') }}
next_rising: {{ state_attr('sun.sun', 'next_rising') }}
next_setting: {{ state_attr('sun.sun', 'next_setting') }}
attributes: {{ states.sun.sun.attributes | to_json if states.sun.sun is defined else 'unavailable' }}
```

`sun.sun` harus tersedia karena akan menjadi sumber authoritative untuk state `NIGHT`.

## 5. Verifikasi integrasi dan asal entity

Buka **Settings → Devices & services → Integrations**, lalu catat:

| Integrasi | Terpasang | Nama config entry | Entity utama | Catatan |
|---|---|---|---|---|
| Open-Meteo | Ya | Open-Meteo | `weather.mws_open_meteo` | Aktif; atribut current tidak memuat cloud coverage atau precipitation |
| BMKG | Ya | BMKG Weather (`bmkg_id`) | `weather.bmkg_sawah_lama` | Outlook dan warning lokal terverifikasi; polling masih perlu dikonfirmasi |
| PirateWeather | Ya | Pirate Weather | `weather.pirateweather` | Weather aktif, tetapi sensor humidity/temperature/UV/AQI hasil restore berstatus unavailable; transitional |
| Sun | Ya | Sun | `sun.sun` | Aktif dan menyediakan elevation; authoritative untuk NIGHT |
| Zigbee/ZHA/Zigbee2MQTT | Ya, jenis perlu dikonfirmasi | Perlu dikonfirmasi di UI | `binary_sensor.it_motion_sensor_zigbee_occupancy` | Sensor occupancy IT Room ditemukan; pengujian fisik belum dilakukan |

Untuk weather entity yang ditemukan, buka entity tersebut dan periksa **Related → Integration** agar provider tidak disimpulkan hanya dari nama entity.

## 6. Uji perubahan sensor secara read-only

Lakukan saat aman dan tanpa mengoperasikan lampu secara manual:

1. Amati state candidate sensor IT Room.
2. Bergerak di IT Room dan pastikan sensor berubah menjadi `on`.
3. Tinggalkan area dan catat berapa lama sampai kembali `off`.
4. Ulangi untuk sensor Makerspace jika tersedia.
5. Catat jika state berubah ke `unknown` atau `unavailable`.

| Area | Entity fisik | State terdeteksi | Clear delay aktual | Cakupan benar | Catatan |
|---|---|---:|---:|---|---|
| IT Room | `binary_sensor.it_motion_sensor_zigbee_occupancy` | `on` dan `off` terverifikasi | 30 detik | Ya | `device_class: occupancy`; tidak mengalami `unavailable` saat pengujian |
| Makerspace | Belum ditemukan | Tidak dapat diuji | Tidak dapat diuji | Tidak dapat diuji | Candidate lain hanya kamera iPhone dan tidak boleh diasumsikan sebagai presence Makerspace |

## 7. Hasil inventaris

Isi ringkasan berikut setelah pemeriksaan:

```yaml
sun:
  entity_id: sun.sun
  available: true
  state_observed: above_horizon
  elevation_attribute: 55.89
  next_rising_observed: "2026-10-06T22:34:34.885865+00:00"
  next_setting_observed: "2026-10-06T10:47:35.990436+00:00"

open_meteo:
  installed: true
  integration_name: Open-Meteo
  entity_id: weather.mws_open_meteo
  state_observed: cloudy
  attributes_observed:
    temperature_celsius: 33.7
    wind_bearing_degrees: 14
    wind_speed_km_per_hour: 8.0
    supported_features: 3
  missing_current_attributes:
    - cloud_coverage
    - precipitation
    - precipitation_probability
  forecast_types:
    hourly:
      verified: true
      access: weather.get_forecasts
      response_key: weather.mws_open_meteo.forecast
      fields_observed:
        - datetime
        - condition
        - cloud_coverage
        - precipitation
        - temperature
        - apparent_temperature
        - dew_point
        - pressure
        - wind_bearing
        - wind_gust_speed
        - wind_speed
        - humidity
      precipitation_probability_available: false
      samples:
        - datetime: "2026-10-06T08:00:00+00:00"
          condition: cloudy
          cloud_coverage_percent: 100
          precipitation_mm: 0
        - datetime: "2026-10-06T09:00:00+00:00"
          condition: cloudy
          cloud_coverage_percent: 100
          precipitation_mm: 0
        - datetime: "2026-10-06T10:00:00+00:00"
          condition: cloudy
          cloud_coverage_percent: 91
          precipitation_mm: 0
  phase_1_note: Fetch hourly forecast using weather.get_forecasts; current weather attributes do not contain cloud coverage or precipitation.

bmkg:
  installed: true
  integration_name: BMKG Weather
  weather_entity_id: weather.bmkg_sawah_lama
  state_observed: cloudy
  outlook_entity_ids:
    - sensor.bmkg_sawah_lama_cloud_cover
    - sensor.bmkg_sawah_lama_precipitation
    - sensor.bmkg_sawah_lama_weather_condition
    - sensor.bmkg_sawah_lama_weather_code
  warning_entity_ids:
    - sensor.bmkg_sawah_lama_active_warnings_province
    - sensor.bmkg_sawah_lama_province_warning_title
    - sensor.bmkg_sawah_lama_province_warning_description
    - binary_sensor.bmkg_sawah_lama_home_in_alert_area
  update_frequency: integration_default
  observed_values:
    cloud_cover_percent: 100
    precipitation_mm_per_hour: 0.3
    weather_condition: Mostly Cloudy
    weather_code: 3
    active_warnings_province: 0
    home_in_alert_area: false
  excluded_from_light_environment:
    - national warning entities
    - earthquake entities

pirateweather:
  installed: true
  entity_id: weather.pirateweather
  state_observed: partlycloudy
  attributes_observed:
    temperature_celsius: 33.9
    humidity_percent: 59
    cloud_coverage_percent: 41.0
    supported_features: 7
  restored_entities_unavailable:
    - sensor.pirateweather_air_quality_index
    - sensor.pirateweather_humidity
    - sensor.pirateweather_temperature
    - sensor.pirateweather_uv_index
  role: transitional

presence:
  it_room:
    physical_entity_id: binary_sensor.it_motion_sensor_zigbee_occupancy
    device_class: occupancy
    initial_state_observed: "off"
    on_state_verified: true
    off_state_verified: true
    clear_delay: 30 seconds
    coverage_correct: true
    unavailable_observed: false
  makerspace:
    physical_entity_id: null
    device_class: null
    on_state_verified: false
    off_state_verified: false
    clear_delay: tidak dapat diuji
    note: Sensor presence fisik belum ditemukan; kamera iPhone bukan pengganti yang terverifikasi.
```

## Exit criteria Fase 0

Fase 0 selesai jika:

- entity dan integration asal Open-Meteo terverifikasi;
- atribut Open-Meteo yang tersedia sudah dicatat;
- entity BMKG untuk outlook dan warning terverifikasi, atau dinyatakan belum terpasang;
- `sun.sun` tersedia dan atribut `elevation` dapat dibaca;
- sensor fisik IT Room telah diuji;
- sensor fisik Makerspace ditemukan dan diuji, atau dinyatakan belum tersedia;
- tidak ada perubahan pada automation produksi.

Status: **Fase 0 selesai**.

Seluruh sumber yang dibutuhkan untuk normalisasi awal sudah terverifikasi. Sensor presence Makerspace dinyatakan belum terpasang dan tidak boleh digantikan dengan sensor IT Room atau kamera iPhone. Fase 1 dapat membuat package normalisasi secara additive dan menjalankannya lebih dahulu dalam mode observasi.