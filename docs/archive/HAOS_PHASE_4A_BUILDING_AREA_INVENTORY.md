# HAOS Phase 4A Building Area Inventory

Fase ini menginventaris koridor, tangga, lobby, pintu masuk, outdoor, dan security lighting sebelum membuat automation Building Area.

Tidak ada service call, perubahan state, atau deployment automation pada fase ini.

## Mengapa inventaris diperlukan

Policy Fase 4 dapat menjaga lampu tertentu tetap menyala sepanjang malam dan setelah jam kerja. Karena itu, sistem harus mengetahui secara eksplisit:

- entity lampu atau relay yang benar;
- gedung, lantai, dan area fisiknya;
- pembagian gang lampu;
- lampu yang termasuk security lighting;
- lampu yang boleh mengikuti presence;
- sensor presence yang benar-benar mencakup area tersebut.

Nama ruangan hanya digunakan untuk menemukan candidate saat inventaris. Automation akhir wajib menggunakan metadata dan entity logis, bukan kondisi berdasarkan nama area.

## Scope

- Mengumpulkan candidate `light` dan `switch` dari Home Assistant.
- Mengumpulkan candidate motion, occupancy, dan presence.
- Memetakan area bersama ke gedung, lantai, gang, dan fungsi keselamatan.
- Menentukan satu pilot area berisiko rendah untuk Fase 4B.

## Out of scope

- Menyalakan atau mematikan perangkat.
- Membuat automation outdoor/night policy.
- Mengubah entity ID produksi.
- Menghapus PirateWeather.
- Menganggap lampu sebagai security lighting tanpa konfirmasi lapangan.

## Prasyarat

1. Masuk ke Home Assistant menggunakan akun Admin.
2. Pastikan perangkat sudah ditempatkan pada Area HA yang benar jika informasinya diketahui.
3. Buka **Developer Tools → Template**.
4. Jalankan template di bawah satu per satu.
5. Jangan menggunakan **Developer Tools → Actions** pada fase ini.

## 1. Daftar seluruh lampu dan switch

Template ini bersifat read-only. Daftar `switch` dapat mencakup AC atau perangkat lain; jangan menganggap semuanya sebagai lampu.

```jinja
{% for entity in (states.light | list + states.switch | list) | sort(attribute='entity_id') %}
- entity_id: {{ entity.entity_id }}
  name: {{ entity.name }}
  domain: {{ entity.domain }}
  state: {{ entity.state }}
  available: {{ entity.state not in ['unknown', 'unavailable'] }}
  area: {{ area_name(entity.entity_id) or 'UNASSIGNED' }}
  device_class: {{ entity.attributes.device_class | default('') }}
{% else %}
- Tidak ada entity light atau switch
{% endfor %}
```

Simpan output lengkap. Entity dengan `area: UNASSIGNED` perlu diperiksa melalui **Settings → Devices & services → Entities** sebelum automation dibuat.

## 2. Cari candidate Building Area

Filter nama berikut hanya membantu discovery. Hasilnya belum boleh langsung dipakai sebagai policy automation.

```jinja
{% set keywords = [
  'outdoor', 'outside', 'exterior', 'koridor', 'corridor',
  'tangga', 'stair', 'lobby', 'entrance', 'pintu', 'gate',
  'security', 'emergency', 'teras', 'hallway'
] %}
{% for entity in (states.light | list + states.switch | list) | sort(attribute='entity_id') %}
  {% set haystack = (entity.entity_id ~ ' ' ~ entity.name ~ ' ' ~ (area_name(entity.entity_id) or '')) | lower %}
  {% if keywords | select('in', haystack) | list | count > 0 %}
- entity_id: {{ entity.entity_id }}
  name: {{ entity.name }}
  state: {{ entity.state }}
  available: {{ entity.state not in ['unknown', 'unavailable'] }}
  area: {{ area_name(entity.entity_id) or 'UNASSIGNED' }}
  {% endif %}
{% else %}
- Tidak ada candidate berdasarkan nama
{% endfor %}
```

Jika hasil kosong, gunakan daftar lengkap pada langkah 1 dan klasifikasikan secara manual.

## 3. Daftar candidate presence Building Area

```jinja
{% for entity in states.binary_sensor | sort(attribute='entity_id') %}
  {% set device_class = entity.attributes.device_class | default('', true) | lower %}
  {% set haystack = (entity.entity_id ~ ' ' ~ entity.name) | lower %}
  {% if device_class in ['motion', 'occupancy', 'presence']
        or 'motion' in haystack
        or 'occupancy' in haystack
        or 'presence' in haystack %}
- entity_id: {{ entity.entity_id }}
  name: {{ entity.name }}
  state: {{ entity.state }}
  available: {{ entity.state not in ['unknown', 'unavailable'] }}
  device_class: {{ device_class }}
  area: {{ area_name(entity.entity_id) or 'UNASSIGNED' }}
  {% endif %}
{% else %}
- Tidak ada candidate presence
{% endfor %}
```

Sensor motion fisik nantinya harus dibungkus sebagai entity logis `presence`, seperti `binary_sensor.smp_it_room_presence`. Jangan gunakan sensor dari area lain hanya karena namanya terlihat mirip.

## 4. Verifikasi sumber environment global

```jinja
time: {{ now().isoformat() }}
light_environment:
  state: {{ states('sensor.mws_light_environment') }}
  candidate: {{ state_attr('sensor.mws_light_environment', 'candidate_state') }}
  pending: {{ state_attr('sensor.mws_light_environment', 'confirmation_pending') }}
  reason: {{ state_attr('sensor.mws_light_environment', 'reason') }}
sun:
  state: {{ states('sun.sun') }}
  elevation: {{ state_attr('sun.sun', 'elevation') }}
weather_condition: {{ states('sensor.mws_weather_condition') }}
```

Building Area automation nantinya membaca `sensor.mws_light_environment`; tidak membaca Open-Meteo, BMKG, atau PirateWeather secara langsung.

## 5. Tabel klasifikasi wajib

Isi satu baris per area fisik. Gunakan `-` jika belum ada entity, bukan entity perkiraan.

| Logical area ID | Building | Floor | Area type | Lamp gang 1 | Lamp gang 2+ | Security lighting | Night lighting | Presence source | Coverage verified | Notes |
|---|---|---|---|---|---|---|---|---|---|---|
| `...` | TK/SD/SMP | `...` | corridor/stair/lobby/entrance/outdoor | `light...` atau `switch...` | `...` | yes/no | yes/no | `binary_sensor...` atau `-` | yes/no | `...` |

### Arti klasifikasi

- **Security lighting**: tidak boleh dipadamkan oleh jadwal sekolah, holiday, kegagalan provider cuaca, atau kegagalan presence.
- **Night lighting**: harus aktif saat NIGHT dan tetap aktif sampai sunrise release terkonfirmasi.
- **Presence source**: sensor fisik yang cakupannya telah diuji untuk area tersebut; bukan sekadar sensor terdekat.
- **Gang**: kelompok lampu independen yang dapat dikendalikan bersama.

## 6. Verifikasi lapangan tanpa automation baru

Untuk setiap candidate, konfirmasikan:

- label entity cocok dengan perangkat fisik;
- area HA cocok dengan lokasi perangkat;
- satu relay mengontrol gang yang mana;
- status ON/OFF di HA mengikuti status nyata;
- perangkat kembali online setelah restart atau gangguan jaringan;
- security lighting telah disetujui sebagai fungsi keselamatan;
- sensor presence mendeteksi seluruh jalur yang dimaksud;
- sensor presence kembali OFF dan catat clear delay aktual.

Jika pengujian ON/OFF diperlukan, lakukan secara manual dari dashboard HA dengan personel berada di lokasi. Jangan menguji security lighting pada malam hari tanpa rollback dan pengawasan.

## 7. Pilih pilot Fase 4B

Pilot pertama harus memenuhi semua syarat berikut:

- bukan satu-satunya security lighting pada jalur evakuasi;
- entity lampu/relay telah terverifikasi;
- pembagian gang jelas;
- area dan metadata lokasi jelas;
- tersedia rollback manual;
- dampaknya dapat diamati langsung;
- bila policy membutuhkan presence, coverage dan clear delay sudah terverifikasi.

Jangan memilih outdoor/security lighting kritis sebagai pilot pertama. Koridor non-kritis dengan satu atau dua gang biasanya lebih aman, tetapi pemilihan tetap berdasarkan inventaris nyata.

## Kriteria lulus Fase 4A

- Semua candidate Building Area telah dicatat.
- Tidak ada entity produksi yang ditebak.
- Setiap gang lampu memiliki mapping fisik yang jelas.
- Security lighting dan night lighting ditandai secara eksplisit.
- Presence source dan coverage dicatat, atau dinyatakan belum tersedia.
- Satu pilot berisiko rendah telah dipilih.
- Tidak ada state perangkat atau automation yang diubah oleh fase inventaris.

## Hasil inventaris

Tempel output langkah 1–4 dan tabel klasifikasi yang sudah diisi di bawah ini, atau kirimkan hasilnya untuk penyusunan Fase 4B.

```yaml
inventory_status: pending
pilot_area: pending
```
