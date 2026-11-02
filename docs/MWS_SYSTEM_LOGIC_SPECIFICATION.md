# MWS Smart Building Studio

## Product and System Logic Specification

Dokumen ini menjelaskan tujuan produk, arsitektur, logika universal, status implementasi, deployment, dan batas sistem MWS Smart Building Studio.

- Tanggal dokumen: 30 Oktober 2026
- Runtime automation: Home Assistant OS
- Dashboard operasional: React custom panel
- Sumber requirement: `docs/MWS_SMART_BUILDING_STUDIO_PRD.md`
- Sumber implementasi backend: `packages/`

## 1. Tujuan dokumen

Dokumen ini menjadi panduan ringkas untuk:

1. memahami cara sistem mengambil keputusan;
2. menambah area tanpa membuat automation dari awal;
3. membedakan fungsi yang sudah berjalan dari rencana PRD;
4. memeriksa keamanan dan fallback;
5. melakukan deployment dan pengujian HAOS;
6. menjaga React sebagai dashboard, bukan automation engine kedua.

PRD utama tetap menjadi sumber requirement produk. Jika dokumen ini berbeda dengan PRD atau package aktif, gunakan urutan sumber kebenaran berikut:

1. PRD untuk tujuan dan policy produk;
2. package HAOS untuk perilaku runtime yang sedang berjalan;
3. dokumen ini untuk penjelasan dan onboarding.

## 2. Ringkasan produk

MWS Smart Building Studio adalah webapp lokal untuk mengelola dan memantau lampu, AC, presence, jadwal sekolah, overtime, akses pengguna, dan Special Schedule.

Sistem dirancang untuk tiga gedung sekolah: TK, SD, dan SMP. Deployment pilot saat ini berfokus pada area yang sudah memiliki mapping perangkat dan automation.

Tujuan utama:

- mengurangi penulisan YAML dan halaman dashboard berulang;
- menjaga Home Assistant sebagai runtime dan sumber state;
- menyediakan dashboard Admin dan Area User dengan batas akses yang jelas;
- mengendalikan lampu berdasarkan matahari, cuaca, jadwal, presence, dan policy area;
- menjaga perangkat keamanan tetap mengikuti safety policy;
- memungkinkan area baru dibuat dari metadata dan capability.

Tidak termasuk pada versi awal:

- menggantikan Home Assistant;
- automation visual bebas seperti Node-RED;
- denah gedung interaktif;
- machine learning;
- cloud multi-tenant;
- entity ID atau service call bebas dari browser.

## 3. Arsitektur

```mermaid
flowchart TD
    U[Pengguna] --> P[React Custom Panel]
    P -->|Baca state dan panggil protected script| H[Home Assistant]
    H --> A[Authentication dan user context]
    H --> S[Schedule dan safety policy]
    H --> E[Environment normalization]
    H --> R[Area policy]
    R --> D[Perangkat fisik]
    D -->|State aktual| H
    H -->|State dan timer| P
    W[PirateWeather] --> E
    N[sun.sun] --> E
    X[Presence logis] --> R
```

Pembagian tanggung jawab:

| Komponen | Tanggung jawab |
|---|---|
| Home Assistant | Automation, state, timer, service call, authorization, recovery, dan komunikasi perangkat |
| React panel | Dashboard, input pengguna, status, countdown, validasi tampilan, dan protected action |
| `sun.sun` | Penentu siang dan malam |
| PirateWeather | Provider cuaca operasional |
| BMKG | Outlook lokal dan peringatan, bukan trigger lampu tunggal |
| Presence logis | Indikasi keberadaan manusia tanpa bergantung pada tipe sensor fisik |
| Illuminance | Peningkatan masa depan untuk membaca cahaya aktual |

React tidak boleh menentukan izin, timer final, schedule efektif, atau keputusan menyalakan perangkat.

## 4. Model area universal

Sistem tidak seharusnya membuat logika berdasarkan nama seperti `IT Room` atau `Makerspace`. Setiap area didefinisikan melalui metadata dan capability.

Model minimum:

```yaml
id: area-id
name: Area Name
building: building-id
floor: floor-id
category: staff-room

capabilities:
  presence: true
  illuminance: false
  lighting: true
  air_conditioning: true
  overtime: true

lighting_groups:
  - id: group-1
    entity: switch.area_light_1
    priority: 1

sensors:
  presence: binary_sensor.area_presence

policies:
  lighting: room-presence-schedule
  overtime:
    mode: auto_approve
    maximum_duration_minutes: 240
    latest_end_time: "22:00"

schedule:
  school_start: "07:00"
  school_end: "16:00"

settings:
  vacancy_minutes: 10
  stage_off_delay_seconds: 30
```

Perbedaan perilaku antararea berasal dari:

- kategori area;
- capability yang tersedia;
- jumlah dan prioritas grup lampu;
- sensor logis yang dipetakan;
- policy preset;
- schedule;
- timer dan ambang;
- related area;
- klasifikasi security atau emergency.

## 5. Prioritas keputusan global

Urutan ini mencegah schedule biasa mengalahkan aturan keselamatan:

1. proteksi keselamatan dan emergency;
2. Force Close;
3. security lighting;
4. Special Schedule aktif;
5. holiday dan operational calendar;
6. jadwal gedung;
7. overtime valid;
8. Admin override yang belum kedaluwarsa;
9. policy area;
10. presence dan vacancy timer;
11. preferensi Area User yang diizinkan.

```mermaid
flowchart TD
    A[Permintaan atau perubahan state] --> B{Safety atau emergency?}
    B -->|Ya| B1[Jalankan safety policy]
    B -->|Tidak| C{Force Close?}
    C -->|Ya| C1[Blokir output non-essential]
    C -->|Tidak| D{Special Schedule aktif?}
    D -->|Ya| D1[Gunakan policy schedule bertanggal]
    D -->|Tidak| E{Holiday atau jadwal reguler?}
    E --> F{Overtime valid?}
    F --> G[Evaluasi policy area]
    G --> H[Evaluasi presence dan timer]
    H --> I[Terapkan aksi yang diizinkan]
```

Force Close tidak boleh mematikan perangkat emergency atau security essential kecuali konfigurasi secara eksplisit mengizinkannya.

## 6. Pipeline cuaca dan lingkungan cahaya

### 6.1 Sumber operasional

Runtime aktif menggunakan:

- `sun.sun` untuk siang dan malam;
- `weather.pirateweather` untuk cuaca operasional;
- `sensor.mws_light_environment` sebagai input area policy.

Automation area tidak membaca provider cuaca secara langsung. Pergantian provider hanya mengubah lapisan normalisasi.

### 6.2 Pengambilan data

Package `packages/mws_environment.yaml` meminta hourly forecast ketika:

- Home Assistant mulai;
- state PirateWeather berubah;
- interval 15 menit tercapai.

Forecast pertama diperlakukan sebagai kondisi operasional saat ini. Forecast jam berikutnya dipakai untuk `rain_watch` dan tidak menyalakan lampu secara langsung.

### 6.3 Normalisasi outlook

| Kondisi PirateWeather | Hasil |
|---|---|
| `sunny`, `partlycloudy`, `clear-night`, `windy` | BRIGHT |
| `cloudy`, `fog`, `windy-variant` | CLOUDY |
| presipitasi minimal 1 mm atau kondisi hujan/cuaca berat | DARK |
| data kosong atau kondisi tidak dikenal | UNKNOWN |

Aturan daylight tropis: `partlycloudy` pada siang hari tetap BRIGHT. Prediksi hujan hanya menjadi informasi sampai kondisi aktual berubah.

```mermaid
flowchart TD
    T[Trigger start, perubahan cuaca, atau 15 menit] --> F[Ambil hourly forecast PirateWeather]
    F --> C{Forecast tersedia?}
    C -->|Tidak| U[UNKNOWN]
    C -->|Ya| P{Presipitasi >= 1 mm atau cuaca berat?}
    P -->|Ya| D[DARK]
    P -->|Tidak| B{Sunny, partlycloudy, clear-night, windy?}
    B -->|Ya| R[BRIGHT]
    B -->|Tidak| O{Cloudy, fog, windy-variant?}
    O -->|Ya| L[CLOUDY]
    O -->|Tidak| U
```

### 6.4 Weather condition untuk dashboard

`sensor.mws_weather_condition` menyediakan kategori deskriptif:

- CLEAR
- CLEAR_NIGHT
- PARTLY_CLOUDY
- OVERCAST
- DRIZZLE
- RAIN
- HEAVY_RAIN
- THUNDERSTORM
- FOG
- UNKNOWN

Sensor ini digunakan oleh weather pill. Sensor ini tidak menggantikan `sensor.mws_light_environment` sebagai input automation.

### 6.5 Kandidat environment

```mermaid
flowchart TD
    A[Outlook PirateWeather] --> B{State sun.sun}
    B -->|below_horizon| N[NIGHT]
    B -->|bukan above_horizon atau below_horizon| U[UNKNOWN]
    B -->|above_horizon| E{Outlook}
    E -->|BRIGHT dan elevasi < 8 derajat| C[CLOUDY]
    E -->|DARK, CLOUDY, BRIGHT| P[Gunakan outlook]
    E -->|lainnya| U
    N --> K[Environment candidate]
    U --> K
    C --> K
    P --> K
```

`sun.sun` selalu menentukan NIGHT. Outlook BRIGHT pada elevasi matahari kurang dari 8 derajat dibatasi menjadi CLOUDY agar transisi pagi dan sore tidak terlalu agresif.

### 6.6 Konfirmasi state stabil

| Kandidat | Delay |
|---|---:|
| NIGHT | langsung |
| DARK | 5 menit |
| CLOUDY | 10 menit |
| BRIGHT | 15 menit |
| UNKNOWN | 5 menit |

Setelah delay, candidate diperiksa lagi. State final hanya berubah jika candidate masih sama.

```mermaid
flowchart TD
    A[Candidate berubah] --> B[Pilih delay]
    B --> C[Tunggu]
    C --> D{Candidate masih sama?}
    D -->|Tidak| E[Batalkan, automation restart]
    D -->|Ya| F[Perbarui sensor.mws_light_environment]
```

Mode `restart` pada automation konfirmasi memastikan perubahan baru membatalkan delay lama, bukan membuat antrean.

## 7. Policy pencahayaan universal

### 7.1 Input area policy

Setiap area membaca:

- `sensor.mws_light_environment`;
- schedule efektif;
- Force Close dan holiday;
- overtime atau Special Schedule;
- presence logis jika tersedia;
- manual hold atau manual lock;
- status lampu dan kepemilikan aksi;
- vacancy dan runtime timer;
- metadata security lighting.

### 7.2 Guard sebelum aksi

Area policy tidak melakukan aksi jika salah satu kondisi berikut memblokirnya:

- Force Close aktif;
- hari atau schedule tidak valid;
- automation area dinonaktifkan;
- Manual Hold aktif;
- Manual Choice Lock masih berlaku;
- environment UNKNOWN dan tidak ada safety fallback;
- action tidak diizinkan untuk peran pemanggil.

### 7.3 Keputusan pencahayaan

```mermaid
flowchart TD
    A[Environment final] --> B{Guard memblokir?}
    B -->|Ya| Z[Tidak ada aksi non-safety]
    B -->|Tidak| C{Environment}
    C -->|UNKNOWN| Z
    C -->|BRIGHT| D[Matikan lampu milik automation]
    C -->|CLOUDY| E[Gunakan cloudy policy area]
    C -->|DARK atau NIGHT| F{Schedule, overtime, atau special valid?}
    F -->|Tidak| Z
    F -->|Ya| G{Area membutuhkan presence?}
    G -->|Ya| H{Presence aktif dan tidak idle?}
    H -->|Tidak| Z
    H -->|Ya| I[Nyalakan grup sesuai policy]
    G -->|Tidak| I
```

Aturan umum:

- BRIGHT tidak menyalakan lampu non-security.
- CLOUDY memakai jumlah grup sesuai policy area.
- DARK atau NIGHT memakai kebutuhan lampu yang lebih tinggi sesuai category dan schedule.
- Lampu yang dinyalakan manual tidak langsung dibatalkan oleh perubahan cuaca.
- Area dengan presence mematikan lampu setelah vacancy timeout.
- Area tanpa presence membutuhkan runtime limit atau schedule end agar tidak menyala tanpa batas.
- Security lighting tetap mengikuti safety policy.

### 7.4 Kepemilikan state manual dan automation

Automation harus membedakan lampu yang dinyalakan automation dari lampu yang dipilih manual.

| Kondisi | Perilaku |
|---|---|
| Lampu dinyalakan automation | Boleh dimatikan oleh BRIGHT, vacancy, schedule end, atau safety rule |
| Lampu dinyalakan manual | Dipertahankan selama manual lock atau grace timer berlaku |
| Manual Hold | Automation tidak mengubah output area |
| Observer Mode | Automation menghitung keputusan tetapi tidak mengubah output fisik |

## 8. Presence universal

Frontend dan policy menggunakan entity logis `presence`, bukan nama sensor fisik.

Entity logis dapat berasal dari:

- PIR;
- mmWave;
- gabungan PIR dan mmWave;
- template sensor Home Assistant.

```mermaid
flowchart LR
    P[PIR] --> N[Entity presence logis]
    M[mmWave] --> N
    C[Gabungan sensor] --> N
    N --> A[Area policy]
    N --> U[Dashboard]
```

Penggantian sensor fisik tidak boleh memerlukan perubahan dashboard atau area policy.

Jika presence unavailable:

- dashboard menunjukkan sensor bermasalah;
- Admin menerima alert;
- security lighting tidak boleh padam hanya karena sensor gagal;
- ruangan tidak boleh terus menyala tanpa batas;
- fallback ditentukan oleh category dan capability area.

## 9. Schedule universal

### 9.1 Fase hari reguler

| Fase | Pemicu | Perilaku |
|---|---|---|
| Night Policy | matahari terbenam | outdoor dan security lighting mengikuti mapping |
| Dawn Access | fajar dari `sun.sun` | kontrol manual aman untuk staf berizin |
| Pre-cooling | 06.30 | AC terjadwal mulai pre-cooling |
| School Hours | 07.00 | automation reguler aktif |
| Regular Close | 16.00 atau waktu efektif | staged shutdown tanpa overtime |
| Overtime | setelah tutup, jika valid | area relevan tetap aktif sampai selesai |

Dawn Access bukan School Hours. Pre-cooling juga tidak membuka akses automation penuh.

### 9.2 Schedule efektif

```mermaid
flowchart TD
    A[Evaluasi waktu dan tanggal] --> B{Force Close?}
    B -->|Ya| C[Closed, kecuali emergency atau security]
    B -->|Tidak| D{Special Schedule aktif?}
    D -->|Ya| E[Gunakan Special Schedule]
    D -->|Tidak| F{Overtime valid?}
    F -->|Ya| G[Gunakan overtime policy area]
    F -->|Tidak| H{Early Close aktif?}
    H -->|Ya| I[Gunakan waktu Early Close]
    H -->|Tidak| J{Hari operasional?}
    J -->|Ya| K[Gunakan jadwal reguler]
    J -->|Tidak| L[Closed atau holiday]
```

Package `packages/school_schedule_global.yaml` menyediakan operating day, regular hours, Dawn Access, waktu tutup efektif, Early Close, Saturday Open, dan Force Close.

## 10. Overtime

### 10.1 Policy

Setiap area memilih satu mode:

- `auto_approve`;
- `admin_approval`;
- `disabled`.

`auto_approve` tetap harus memiliki maximum duration, latest end time, authorization backend, dan audit trail.

### 10.2 Flow request

```mermaid
flowchart TD
    A[Area User mengajukan overtime] --> B[Ambil caller dari context.user_id]
    B --> C{User terdaftar pada area?}
    C -->|Tidak| X[Tolak]
    C -->|Ya| D{Force Close, holiday, atau hari tidak valid?}
    D -->|Ya| X
    D -->|Tidak| E{Waktu selesai valid?}
    E -->|Tidak| X
    E -->|Ya| F{Approval mode}
    F -->|disabled| X
    F -->|auto_approve| G[Aktifkan overtime area]
    F -->|admin_approval| H[Simpan pending request]
    H --> I{Admin approve?}
    I -->|Ya| G
    I -->|Tidak| J[Tandai rejected]
    G --> K[Area policy aktif sampai end time]
    K --> L[Shutdown dan kembali ke schedule]
```

Implementasi sekarang menggunakan batas maksimum empat jam setelah waktu tutup dan latest end time pukul 22.00 untuk deployment pilot.

React menampilkan timer dari Home Assistant. React tidak menghitung izin overtime sebagai sumber kebenaran.

## 11. Special Schedule

Jenis yang direncanakan dan didukung oleh model PRD:

| Jenis | Auto-on | Manual | Auto-off | Lintas tengah malam |
|---|---|---|---|---|
| SATURDAY_DUTY | tidak untuk perangkat ruangan | ya | wajib | tidak secara default |
| SATURDAY_EVENT | sesuai area policy | ya | wajib | opsional |
| OVERNIGHT_CAMP | sesuai overnight policy | ya | wajib | ya |
| EARLY_CLOSE | tidak relevan | mengikuti jadwal | wajib | tidak |

Flow universal:

```mermaid
flowchart TD
    A[Admin membuat schedule] --> B{Validasi jenis, timestamp, dan target area}
    B -->|Gagal| C[Tolak dengan alasan]
    B -->|Lulus| D[Simpan timestamp dan target]
    D --> E{start_at tercapai?}
    E -->|Belum| E
    E -->|Ya| F{Jenis schedule}
    F -->|SATURDAY_DUTY| G[Manual-first, safety dan auto-off tetap aktif]
    F -->|SATURDAY_EVENT| H[Aktifkan policy activity dan related area]
    F -->|OVERNIGHT_CAMP| I[Aktifkan activity, sleeping, dan night safety policy]
    G --> J{end_at tercapai?}
    H --> J
    I --> J
    J -->|Belum| K[Pulihkan dari timestamp jika HA restart]
    K --> J
    J -->|Ya| L[Shutdown, expire, kembali ke schedule aktual]
```

`packages/special_schedule_v1.yaml` adalah implementasi kandidat untuk target pilot. Config check dan pengujian HAOS tetap wajib sebelum status produksi dikonfirmasi.

## 12. Authorization backend

### 12.1 Prinsip

- Browser tidak boleh mengirim entity ID bebas untuk protected action.
- Backend mengambil identitas pemanggil dari `context.user_id`.
- Allowlist dipetakan per area.
- Admin atau NOC menggunakan allowlist terpisah.
- Menyembunyikan tombol di frontend bukan authorization.
- Service khusus Admin tidak diberikan langsung kepada Area User.

### 12.2 Flow protected action

```mermaid
sequenceDiagram
    participant U as Pengguna
    participant P as React Panel
    participant S as Protected Script
    participant X as Executor
    participant D as Perangkat

    U->>P: Tekan kontrol
    P->>S: Kirim action tetap
    S->>S: Baca context.user_id
    S->>S: Cek allowlist dan policy
    alt Ditolak
        S-->>P: Stop dengan alasan
    else Diizinkan
        S->>X: Aksi langsung atau internal event
        X->>X: Validasi ulang caller dan guard
        X->>D: Service call dengan target backend
        D-->>P: State aktual melalui Home Assistant
    end
```

Untuk AC yang memakai service admin-only, executor memverifikasi ulang originating user context, claimed requester ID, allowlist, jam sekolah, Force Close, holiday, dan timer proteksi kompresor.

### 12.3 Respons perangkat lambat

Protected switch action melakukan:

1. kirim perintah;
2. tunggu satu detik;
3. periksa state;
4. kirim ulang satu kali jika state belum berubah.

Retry dibatasi satu kali agar tidak membuat loop service call ketika perangkat offline.

## 13. Timer dan restart recovery

Home Assistant adalah sumber kebenaran timer. Timer penting memakai state HA atau timestamp yang dapat dipulihkan.

Saat restart:

- environment dihitung ulang;
- timer yang mendukung restore dipulihkan;
- overtime dan Special Schedule valid tetap aktif;
- schedule kedaluwarsa harus di-expire;
- React membaca `finishes_at` atau `remaining` dari HA;
- setting operasional room dipertahankan pada hari yang sama;
- reset harian pukul 00.05 memulihkan default operasional;
- Force Close, allowlist, overtime, Special Schedule, dan safety state tidak ikut direset.

```mermaid
flowchart TD
    A[Home Assistant start] --> B[Tunggu integrasi dan entity siap]
    B --> C[Hitung ulang environment]
    B --> D[Periksa timestamp overtime dan Special Schedule]
    B --> E[Pulihkan timer restore]
    B --> F{Reset harian terlewat?}
    F -->|Ya| G[Pulihkan default operasional]
    F -->|Tidak| H[Pertahankan setting hari yang sama]
    D --> I{Masih valid?}
    I -->|Ya| J[Lanjutkan policy]
    I -->|Tidak| K[Expire dan shutdown]
```

## 14. Reliability dan fallback

| Gangguan | Respons |
|---|---|
| PirateWeather unavailable | NIGHT tetap dari `sun.sun`, environment degraded, gunakan policy aman |
| `sun.sun` unavailable | environment UNKNOWN, hindari perubahan output agresif |
| Illuminance unavailable | gunakan matahari dan cuaca dengan confirmation delay |
| Presence unavailable | alert, fallback per category, jangan menyala tanpa batas |
| Webapp offline | automation HA tetap berjalan |
| Perangkat lambat | retry satu kali, state aktual tetap berasal dari HA |
| HA restart | rekonstruksi state dari helper, timer, dan timestamp |
| Generated config gagal check | jangan deploy atau restart |

UNKNOWN tidak boleh dianggap otomatis sebagai CLOUDY atau DARK. Sistem mempertahankan state aman dan memberi status degraded.

## 15. Deployment

### 15.1 Sumber file

- `packages/` adalah sumber backend yang diedit.
- `frontend/dist-haos/config/packages/` adalah hasil build dan tidak boleh diedit manual.
- `frontend/dist-haos/` boleh dihapus dan dibuat ulang.

### 15.2 Build

Dari folder `frontend`:

```powershell
npm ci
npm run lint
npm run build
npm run build:haos
npm run check:scripts
```

### 15.3 Urutan HAOS

1. buat backup Home Assistant dan file aktif;
2. jalankan `npm run build:haos`;
3. salin package staging ke `/config/packages/`;
4. jalankan Developer Tools, YAML, Check configuration;
5. jangan restart jika check gagal;
6. restart jika valid;
7. periksa entity dan trace automation;
8. salin panel bundle ke `/config/www/mws-building/`;
9. perbarui cache key `module_url`;
10. hard refresh browser atau buka ulang Companion App.

### 15.4 Rollback

1. pulihkan package dan bundle dari backup;
2. kembalikan cache key panel sebelumnya;
3. jalankan Check configuration;
4. restart hanya jika valid;
5. jalankan self-check versi yang dipulihkan.

## 16. Validasi minimum

### 16.1 Environment

Pastikan:

- `sun.sun` di bawah horizon menghasilkan NIGHT;
- `sunny` dan `partlycloudy` pada siang hari menghasilkan BRIGHT;
- `cloudy`, `fog`, dan `windy-variant` menghasilkan CLOUDY;
- presipitasi minimal 1 mm atau cuaca berat menghasilkan DARK;
- BRIGHT dengan elevasi di bawah 8 derajat menghasilkan kandidat CLOUDY;
- stable boleh tertinggal dari candidate selama confirmation delay.

### 16.2 Authorization

Pastikan:

- user tanpa assignment ditolak;
- action ON ditolak saat Force Close;
- action yang membutuhkan schedule ditolak di luar waktu valid;
- entity ID bebas tidak diterima dari browser;
- AC admin-only melewati executor dan validasi ulang;
- retry switch tidak berjalan tanpa batas.

### 16.3 Restart

Pastikan:

- environment dihitung ulang;
- timer aktif dipulihkan;
- overtime valid tetap aktif;
- schedule kedaluwarsa berhenti;
- lampu manual tidak diambil alih tanpa policy yang mengizinkan;
- reset harian tidak menghapus safety atau access configuration.

## 17. Status implementasi per 30 Oktober 2026

Status berikut berasal dari file repository saat dokumen dibuat. Status produksi tetap harus dikonfirmasi melalui HAOS config check dan pengujian perangkat.

| Kemampuan | Status repository | Catatan |
|---|---|---|
| React custom panel | Implemented | HAOS tetap sumber kebenaran |
| PirateWeather operational source | Implemented | Pipeline aktif hanya membaca PirateWeather dan `sun.sun` |
| Environment normalization | Implemented | Candidate dan confirmation delay tersedia |
| Weather pill categories | Implemented | Menggunakan `sensor.mws_weather_condition` |
| Presence entity logis | Pilot | Mapping awal tersedia untuk deployment pilot |
| Schedule reguler | Implemented | Operating day, Dawn Access, Early Close, Saturday Open, Force Close |
| Protected Area User action | Implemented untuk pilot | Allowlist dan backend guard aktif |
| Protected NOC action | Implemented untuk pilot | Action tetap dan allowlist NOC |
| Overtime | Implemented untuk pilot | Satu pending request queue untuk area yang dikelola saat ini |
| Timer dan daily reset | Implemented untuk pilot | HA menjadi sumber countdown |
| Special Schedule | Repository candidate | Wajib config check dan uji HAOS |
| Area manifest read-only | Repository candidate | Dasar perluasan area berbasis metadata |
| Universal configuration builder | Parsial | UI dan model awal tersedia, generator/deploy penuh belum dinyatakan selesai |
| Building Area staged lighting | Planned | Memerlukan inventaris grup dan priority |
| Security lighting seluruh gedung | Planned | Memerlukan klasifikasi perangkat |
| Illuminance sensor lokal | Planned | Belum tersedia |
| BMKG runtime integration | Planned atau evaluasi | Bukan input runtime cuaca aktif saat ini |
| Related-area reference count | Planned | Diperlukan untuk beberapa overtime bersamaan |
| Tiga gedung lengkap | Planned | Inventaris area belum lengkap |

## 18. Risiko dan keputusan terbuka

Sebelum ekspansi, pemilik sistem perlu mengonfirmasi:

- inventaris area per gedung dan lantai;
- category setiap area;
- jumlah grup lampu dan priority;
- perangkat security atau emergency essential;
- mapping AC dan proteksi kompresor;
- area dengan presence atau illuminance;
- overtime mode, maximum duration, dan latest end time;
- related area untuk overtime dan kegiatan;
- vacancy timeout dan stage-off delay;
- activity dan sleeping area untuk Overnight Camp.

Tanpa data tersebut, builder boleh menyimpan draft tetapi tidak boleh menghasilkan konfigurasi yang tampak siap produksi.

## 19. Roadmap yang disarankan

1. stabilkan pilot dan observasi perangkat fisik;
2. selesaikan manifest area sebagai sumber metadata;
3. inventarisasi Building Area dan security lighting;
4. terapkan satu policy universal pada satu koridor pilot;
5. validasi staged lighting dan failure fallback;
6. perluas ke outdoor dan common area;
7. selesaikan reference count overtime dan Special Schedule;
8. selesaikan validation, YAML generation, backup, dan controlled deployment pada builder.

Ekspansi sebaiknya menambah data area dan mapping entity. Jangan membuat dashboard atau automation baru untuk setiap nama ruangan jika capability dan policy-nya sama.

## 20. Referensi repository

- `docs/MWS_SMART_BUILDING_STUDIO_PRD.md`
- `docs/HAOS_PIRATEWEATHER_ONLY_DEPLOYMENT.md`
- `docs/V2_TEST_CHECKLIST.md`
- `docs/jh-building-control-v2-haos-integration.md`
- `packages/mws_environment.yaml`
- `packages/school_schedule_global.yaml`
- `packages/room_user_actions_v2.yaml`
- `packages/noc_actions_v2.yaml`
- `packages/overtime_request_v2.yaml`
- `packages/room_timer_controls_v2.yaml`
- `packages/special_schedule_v1.yaml`
- `frontend/src/config/areaManifest.ts`

## 21. Aturan pemeliharaan dokumen

Perbarui dokumen ini ketika:

- state atau delay environment berubah;
- sumber cuaca operasional berubah;
- urutan prioritas schedule berubah;
- protected action atau authorization berubah;
- capability area baru diperkenalkan;
- status implementasi berubah;
- deployment atau rollback berubah.

Jangan mengubah bagian status menjadi Implemented hanya karena file sudah ada. Status Implemented membutuhkan build atau config check yang relevan dan pengujian runtime sesuai risikonya.
