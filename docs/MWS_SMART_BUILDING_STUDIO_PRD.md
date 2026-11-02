# Product Requirements Document

## MWS Smart Building Studio

**Status:** Validasi operasional aktif
**Versi:** 0.5
**Tanggal:** 30 Oktober 2026
**Cakupan awal:** Gedung TK, SD, dan SMP
**Platform otomasi:** Home Assistant OS
**Aplikasi:** Webapp lokal untuk dashboard operasional dan configuration builder

## 1. Ringkasan

MWS Smart Building Studio adalah webapp lokal untuk mengelola otomasi lampu, AC, presence sensor, jadwal sekolah, overtime, akses pengguna, dan monitoring tiga gedung sekolah.

Webapp tidak menggantikan Home Assistant. Home Assistant tetap menjalankan automation, menyimpan state, berkomunikasi dengan perangkat, dan menegakkan aturan keselamatan. Webapp menyediakan cara yang lebih cepat untuk membuat area, memetakan entity, memilih policy, mengatur parameter, memantau gedung, dan menjalankan kontrol yang diizinkan tanpa menulis ulang dashboard dan YAML untuk setiap ruangan.

Sistem mencakup:

- Gedung TK
- Gedung SD
- Gedung SMP
- Area bersama seperti koridor, tangga, lobby, sisi luar gedung, dan pintu masuk
- Staff Room
- Class Room
- Perangkat lampu dan AC
- Human presence sensor
- Informasi matahari, cuaca, dan intensitas cahaya jika sensor tersedia
- Jadwal sekolah, hari libur, piket, acara Sabtu, dan camp menginap
- Overtime dengan approval policy yang dapat ditentukan per area

## 2. Tujuan produk

1. Mengurangi penulisan YAML dan dashboard secara berulang ketika menambahkan gedung, lantai, area, sensor, atau perangkat.
2. Menyediakan satu dashboard admin untuk tiga gedung.
3. Memberikan dashboard terbatas kepada pengguna sesuai area yang ditugaskan.
4. Menyalakan lampu berdasarkan kebutuhan cahaya, cuaca, presence, kategori area, dan jadwal.
5. Menjalankan AC sebelum sekolah dimulai agar ruangan siap digunakan.
6. Menjaga lampu koridor dan outdoor tetap aman pada malam hari, termasuk setelah jam kerja dan pada hari libur.
7. Mematikan perangkat ruangan di luar jam operasional kecuali terdapat overtime atau Special Schedule yang valid.
8. Menyediakan logic bertahap untuk area yang memiliki lebih dari satu gang atau kelompok lampu.

## 3. Bukan tujuan versi pertama

Versi pertama tidak mencakup:

- Penggantian Home Assistant sebagai automation runtime
- Visual programming bebas seperti Node-RED
- Denah gedung interaktif
- Penempatan sensor dengan koordinat
- Machine learning untuk memprediksi penggunaan ruangan
- Cloud service atau akses publik melalui internet
- Billing, multi-tenant, atau dukungan organisasi eksternal
- Automation policy yang dapat ditulis bebas oleh Area User

## 4. Istilah

| Istilah | Definisi |
|---|---|
| Building | Salah satu gedung TK, SD, atau SMP |
| Floor | Lantai dalam sebuah gedung |
| Area | Unit kontrol, misalnya IT Room, Classroom 201, koridor lantai 1, atau outdoor TK |
| Staff Room | Area kerja staf yang memiliki pengguna tertentu |
| Class Room | Ruang belajar yang mengikuti jadwal sekolah dan kebijakan kelas |
| Building Area | Area bersama seperti koridor, lobby, tangga, pintu masuk, dan outdoor |
| Gang | Kelompok lampu independen dalam satu area |
| Presence | Indikasi keberadaan manusia, bukan sekadar gerakan |
| School Hours | Jam sekolah reguler, pukul 07.00 sampai 16.00 pada hari operasional |
| Dawn Access | Fase sejak fajar ketika staf berizin dapat mengontrol perangkat secara manual sebelum School Hours |
| AC Pre-cooling | Periode AC menyala 30 menit sebelum sekolah atau acara otomatis dimulai |
| Overtime | Perpanjangan akses area setelah jam reguler berdasarkan approval policy area |
| Special Schedule | Jadwal bertanggal dan sekali pakai untuk piket, acara Sabtu, camp, atau Early Close |
| Saturday Duty | Piket Sabtu dengan kontrol manual, proteksi keselamatan, dan auto-off |
| Saturday Event | Acara Sabtu dengan automation yang hanya berlaku pada area dan waktu terpilih |
| Overnight Camp | Acara menginap yang dapat melintasi tengah malam dan memakai overnight policy |
| Related Area | Area pendukung yang dibutuhkan oleh area lain, misalnya koridor dan pintu masuk saat overtime atau acara |
| Security Lighting | Lampu yang tetap aktif untuk keamanan walaupun gedung tutup |

## 5. Struktur lokasi

Sistem harus mendukung hierarki berikut:

```text
Site
├── TK
│   ├── Floor
│   └── Areas
├── SD
│   ├── Floor
│   └── Areas
└── SMP
    ├── Floor
    └── Areas
```

Floor digunakan untuk organisasi dashboard, lokasi alert, dan kontrol kelompok yang aman. Automation utama tetap ditentukan oleh area, policy, sensor, jadwal, dan related area.

### 5.1 Inventaris awal gedung

Ketiga gedung memiliki dua lantai. Inventaris awal dari pemilik sistem:

| Gedung | Lantai | Ruang yang diketahui | Total awal |
|---|---|---|---:|
| TK | Lantai 1 | 3 Class Room, 2 toilet | 5 |
| TK | Lantai 2 | 1 dapur, 1 Class Room, 7 Staff Room atau area staf, 1 UKS, 4 toilet | 14 |
| SMP | Lantai 1 | 10 ruang total, termasuk 1 dapur, 3 Class Room, dan 1 toilet | 10 |
| SMP | Lantai 2 | 6 Class Room, 2 room belum diklasifikasikan, 4 toilet | 12 |
| SD | Lantai 1 | 7 Class Room, 3 toilet, 1 dapur, 3 room belum diklasifikasikan | 14 |
| SD | Lantai 2 | 8 Class Room, 5 room belum diklasifikasikan | 13 |

Catatan inventaris:

- Lima dari sepuluh ruang SMP Lantai 1 belum memiliki klasifikasi atau nama fungsi.
- Istilah `room` dan `staff` pada inventaris awal harus diganti dengan nama area final saat survey.
- Koridor, tangga, lobby, pintu masuk, outdoor, ruang utilitas, dan gang lampu belum termasuk dalam hitungan di atas kecuali disebutkan secara eksplisit.
- Toilet dapat memiliki lighting policy sendiri, tetapi tidak otomatis dianggap memiliki AC atau overtime.
- Dapur, UKS, dan ruang staf harus dipetakan sebagai area terpisah jika perangkat atau policy-nya berbeda.

Setiap area minimal memiliki:

- ID unik
- Nama
- Gedung
- Lantai
- Kategori
- Daftar gang lampu
- Daftar AC jika tersedia
- Presence sensor jika tersedia
- Illuminance sensor jika tersedia
- Policy yang digunakan
- Related area jika diperlukan

## 6. Peran dan akses

### 6.1 Area User

Area User hanya dapat mengakses area yang ditugaskan kepadanya.

Area User dapat:

- Melihat status area yang ditugaskan
- Melihat status lampu, AC, presence, automation, timer, dan overtime
- Mengontrol perangkat yang terdapat dalam allowlist area
- Mengirim perintah AC ON/OFF untuk assigned IT Room hanya selama jam sekolah reguler, setelah backend memvalidasi user, schedule, Force Close, holiday, dan proteksi kompresor
- Melihat countdown Minimum ON atau Minimum OFF saat kontrol AC masih dikunci
- Mengajukan overtime atau mengaktifkannya langsung jika area memakai policy `auto_approve`
- Melihat status dan waktu selesai overtime

Area User tidak dapat:

- Mengakses area yang tidak ditugaskan
- Mengubah timer automation
- Mengubah policy atau jenis automation
- Mengubah jadwal sekolah
- Mengubah mapping entity
- Menambah atau menghapus gedung, lantai, area, atau perangkat
- Menyetujui overtime
- Membuka halaman configuration builder
- Mengakses Home Assistant Settings atau Developer Tools melalui webapp

### 6.2 Admin

Admin dapat:

- Mengakses dashboard semua gedung dan area
- Membuka tampilan area yang sama seperti Area User
- Mengontrol semua perangkat yang dikelola sistem
- Menyetujui atau menolak overtime pada area yang memerlukan approval
- Mengubah jadwal, hari operasional, dan Special Schedule
- Mengubah timer dan parameter automation
- Menentukan policy area
- Memetakan sensor dan perangkat
- Menetapkan pengguna ke satu atau beberapa area
- Menambah gedung, lantai, dan area
- Melihat alert dan diagnostic
- Memvalidasi, menghasilkan, dan memasang konfigurasi Home Assistant

Semua izin harus diperiksa di backend. Menyembunyikan tombol pada frontend tidak dianggap sebagai pengamanan.

Action perangkat yang menggunakan service khusus Admin, seperti `mqtt.publish`, tidak boleh diberikan langsung kepada Area User. Script Area User harus memvalidasi caller dan menerbitkan request internal dengan action tetap. Automation executor wajib memverifikasi ulang `context.user_id`, claimed requester ID, assigned-area allowlist, jam sekolah reguler, Force Close, holiday, dan guard perangkat sebelum menjalankan action khusus Admin dalam system context. Event tanpa originating user context atau dengan requester ID yang tidak cocok harus ditolak. Implementasi IT Room menggunakan event internal `mws_room_user_it_ac_requested` dan automation executor khusus; topic serta payload MQTT tetap ditentukan backend dan tidak diterima dari browser.

## 7. Jadwal dasar

Konfigurasi awal:

| Parameter | Nilai awal |
|---|---:|
| School start | 07.00 |
| School end | 16.00 |
| AC pre-cooling start | 06.30 |
| Regular AC end | 16.00, atau akhir overtime yang valid |

Semua gedung menggunakan jadwal dasar yang sama. Jadwal harus dapat diubah oleh Admin tanpa mengubah source code.

Sistem harus mendukung:

- Jadwal bersama untuk TK, SD, dan SMP
- Override per gedung bila kebutuhan operasional berubah di masa depan
- Hari sekolah reguler
- Dawn Access sejak fajar
- Holiday calendar
- Saturday Duty sekali pakai
- Saturday Event sekali pakai
- Overnight Camp yang dapat melintasi tengah malam
- Early Close sekali pakai
- Force Close
- Overtime per area

### 7.1 Fase hari sekolah reguler

| Fase | Pemicu awal | Perilaku |
|---|---|---|
| Night policy | Senja | Outdoor dan security lighting aktif sesuai mapping, koridor memakai grup malam |
| Dawn Access | Fajar dari `sun.sun` | Lampu outdoor malam dilepas sesuai sunrise policy dan staf berizin dapat kontrol manual |
| Pre-cooling | 06.30 | AC area terjadwal mulai pre-cooling |
| School Hours | 07.00 | Automation sekolah reguler aktif |
| Regular Close | 16.00 | Area tanpa overtime menjalankan staged shutdown |
| Overtime | Setelah 16.00 jika valid | Area dan related area tetap aktif sampai request terakhir selesai |

Dawn Access bukan School Hours. Fase ini tidak membuka automation penuh, tetapi mengizinkan kontrol manual yang aman bagi staf berizin. Pre-cooling juga tidak mengubah status gedung menjadi School Hours.

### 7.2 Special Schedule

Special Schedule menggunakan `start_at` dan `end_at` bertanggal lengkap. Schedule otomatis kedaluwarsa setelah `end_at`, tidak berulang pada minggu berikutnya, dan harus dipulihkan jika Home Assistant restart saat schedule masih valid.

| Jenis | Auto-on | Manual control | Auto-off | Dapat lintas tengah malam |
|---|---|---|---|---|
| `SATURDAY_DUTY` | Tidak untuk perangkat ruangan | Ya, untuk pengguna berizin | Wajib | Tidak secara default |
| `SATURDAY_EVENT` | Ya, sesuai area policy | Ya, untuk pengguna berizin | Wajib | Opsional |
| `OVERNIGHT_CAMP` | Ya, sesuai overnight policy | Ya, untuk pengguna berizin | Wajib | Ya |
| `EARLY_CLOSE` | Tidak relevan | Mengikuti jadwal reguler | Wajib pada waktu tutup | Tidak |

`SATURDAY_DUTY` bersifat manual-first, bukan automation-off. Authorization, vacancy confirmation, maximum runtime, security lighting, recovery setelah restart, dan shutdown pada waktu selesai tetap berjalan.

`SATURDAY_EVENT` mengaktifkan automation hanya untuk activity area dan related area yang dipilih. Pre-cooling dapat dimulai sebelum acara berdasarkan parameter schedule.

`OVERNIGHT_CAMP` membedakan activity area, sleeping area, dan related area. Koridor, toilet, entrance, serta outdoor menggunakan night atau safety policy. Lampu utama area tidur tidak boleh diasumsikan menyala sepanjang malam.

### 7.3 Prioritas schedule efektif

Urutan evaluasi schedule:

1. Proteksi keselamatan dan emergency rule.
2. Force Close.
3. Special Schedule aktif, termasuk Overnight Camp.
4. Overtime yang valid.
5. Early Close.
6. Jadwal reguler.
7. Holiday atau Closed.

Force Close mengalahkan kegiatan biasa, tetapi tidak mematikan perangkat emergency atau security essential. Special Schedule dapat membuka area pada hari libur hanya untuk area dan related area yang tercantum.

## 8. Sumber keputusan pencahayaan

Sistem menggunakan kombinasi `sun.sun`, PirateWeather, dan BMKG. Illuminance sensor lokal belum tersedia. PirateWeather menjadi provider cuaca operasional, sedangkan BMKG menyediakan outlook lokal dan peringatan.

Pembagian tanggung jawab:

| Sumber | Fungsi utama |
|---|---|
| `sun.sun` | Menentukan siang, malam, sunset, sunrise, dan elevasi matahari |
| PirateWeather | Sumber cuaca operasional, forecast per jam, precipitation, dan cloud cover |
| BMKG | Sumber prakiraan lokal Indonesia, outlook, dan peringatan dini |
| Motion sensor | Menentukan aktivitas area pada deployment awal |
| Illuminance sensor | Peningkatan masa depan untuk mengukur cahaya aktual di lokasi |

Urutan keputusan pencahayaan fase awal:

1. Force Close dan aturan keselamatan
2. Kategori area
3. Jadwal atau overtime
4. `sun.sun`
5. PirateWeather
6. BMKG
7. Motion atau presence
8. Vacancy timer
9. Manual override yang masih berlaku

Automation area tidak boleh membaca provider secara langsung. Semua sumber dinormalisasi menjadi satu entity logis, misalnya `sensor.mws_light_environment`. Pergantian provider tidak boleh mengharuskan perubahan pada setiap automation area.

Jika illuminance sensor lokal ditambahkan kemudian, sensor tersebut menjadi sumber utama kondisi cahaya aktual. `sun.sun` dan PirateWeather tetap digunakan untuk konteks serta forecast, sedangkan BMKG tetap menjadi outlook lokal dan sumber peringatan.

### 8.1 Aturan kombinasi provider

- `sun.sun` bersifat authoritative untuk keputusan NIGHT.
- PirateWeather menjadi sumber operasional pada siang hari.
- BMKG menjadi outlook lokal dan sumber peringatan, bukan trigger lampu tunggal.
- Kondisi PirateWeather yang lebih gelap dapat menaikkan kebutuhan lampu lebih cepat.
- Saat PirateWeather melaporkan `sunny` atau `partlycloudy` pada siang hari, kondisi dinormalisasi menjadi BRIGHT.
- Perubahan ke BRIGHT memerlukan konfirmasi lebih ketat agar lampu tidak mati terlalu cepat.
- Perbedaan data PirateWeather dan outlook BMKG dapat dicatat untuk evaluasi, tetapi BMKG tidak mengubah automation lampu.

Tabel kebijakan normalisasi sementara:

| `sun.sun` | Kondisi operasional | State normalisasi |
|---|---|---|
| Below horizon | Apa pun | NIGHT |
| Above horizon | Presipitasi aktual minimal 1 mm atau kondisi hujan, badai, hujan es, atau salju | DARK |
| Above horizon | `sunny`, `partlycloudy`, `clear-night`, atau `windy` | BRIGHT setelah confirmation delay |
| Above horizon | `cloudy`, `fog`, atau `windy-variant` | CLOUDY |
| Above horizon | Kondisi tidak dikenal atau provider unavailable | UNKNOWN |

BMKG menyediakan prakiraan per tiga jam dan diperbarui dua kali sehari. Data tersebut digunakan sebagai outlook, pembanding, dan sumber peringatan. BMKG tidak boleh dianggap sebagai pembacaan kondisi cahaya aktual.

Kondisi cuaca deskriptif disediakan secara global melalui `sensor.mws_weather_condition` dengan kategori `CLEAR`, `CLEAR_NIGHT`, `PARTLY_CLOUDY`, `OVERCAST`, `DRIZZLE`, `RAIN`, `HEAVY_RAIN`, `THUNDERSTORM`, `FOG`, dan `UNKNOWN`. Sensor ini menggunakan PirateWeather sebagai sumber operasional. Kategori tersebut bersifat informatif dan tidak menggantikan `sensor.mws_light_environment` sebagai input automation lampu.

Panel Building Control menggunakan `sensor.mws_weather_condition` sebagai sumber kondisi untuk label dan ikon. Suhu, kelembapan, detail, dan forecast dibaca dari `weather.pirateweather`. Jika sensor kondisi atau PirateWeather unavailable, panel menampilkan status unavailable tanpa menggantinya dengan kondisi cuaca buatan.

**Keputusan operasional 14 Oktober 2026:** keputusan environment dan label cuaca produksi menggunakan `sun.sun` dan forecast PirateWeather tanpa fallback provider otomatis. BMKG tetap menjadi outlook lokal dan sumber peringatan, bukan input kondisi cahaya aktual.

**Aturan daylight tropis:** pada siang hari, kondisi `sunny` dan `partlycloudy` selalu dinormalisasi sebagai BRIGHT. Probabilitas hujan dan tutupan awan forecast tetap ditampilkan melalui atribut outlook dan `rain_watch`, tetapi tidak menyalakan lampu sebelum kondisi aktual berubah. Kondisi `cloudy`, `fog`, dan `windy-variant` dinormalisasi sebagai CLOUDY. Presipitasi aktual minimal 1 mm atau kondisi hujan dan cuaca berat dinormalisasi sebagai DARK. Kondisi yang tidak dikenal dinormalisasi sebagai UNKNOWN, bukan diasumsikan mendung.

## 9. Klasifikasi kondisi cahaya

Sistem menggunakan state logis, bukan membaca satu perubahan cuaca secara langsung.

| State | Contoh sumber | Hasil umum |
|---|---|---|
| NIGHT | Matahari di bawah horizon dan belum melewati sunrise release | Building Area menggunakan night policy |
| DARK | Lux di bawah ambang gelap atau hujan lebat | Kebutuhan lampu tinggi |
| CLOUDY | Berawan dan lux menurun | Kebutuhan lampu sedang |
| BRIGHT | Lux cukup dan cuaca tidak memerlukan bantuan lampu | Lampu mengikuti presence atau dimatikan |
| UNKNOWN | Sensor utama unavailable atau data tidak konsisten | Gunakan fallback aman dan buat alert |

Setiap perubahan state harus memakai:

- Durasi konfirmasi agar perubahan sesaat tidak langsung mengubah lampu
- Ambang masuk dan keluar yang berbeda atau hysteresis
- Minimum ON time
- Minimum OFF time

Nilai durasi dan ambang harus menjadi parameter Admin. Nilai final ditentukan saat commissioning berdasarkan sensor dan kondisi lokasi.

Nilai awal confirmation delay:

| Perubahan | Durasi awal |
|---|---:|
| Menjadi NIGHT | Mengikuti `sun.sun` |
| Menjadi DARK | 5 menit |
| Menjadi CLOUDY | 10 menit |
| Menjadi BRIGHT | 15 menit |
| Menjadi UNKNOWN | 5 menit sebelum alert |

## 10. Policy lampu Building Area

Policy ini berlaku untuk koridor, tangga, lobby, pintu masuk, sisi luar, dan area bersama lain.

### 10.1 Malam

Ketika kondisi memasuki NIGHT:

- Gang lampu yang ditandai sebagai night lighting menyala
- Lampu tetap menyala setelah jam kerja
- Lampu tetap menyala pada hari libur
- Lampu tetap menyala sampai sistem memastikan pagi sudah cukup terang
- Jadwal sekolah tidak boleh mematikan security lighting

Matahari terbit tidak langsung mematikan lampu. Sistem harus menunggu kondisi terang terkonfirmasi menggunakan lux atau durasi setelah sunrise.

### 10.2 Hujan atau kondisi sangat gelap

Ketika hujan atau kondisi DARK terkonfirmasi:

- Semua gang yang diizinkan oleh policy area menyala
- Pada malam hari, lampu mengikuti night policy
- Pada siang hari, lampu dapat mengikuti presence dan minimum ON time sesuai tipe area

### 10.3 Berawan

Ketika kondisi CLOUDY terkonfirmasi:

- Area satu gang menyalakan gang tersebut jika presence diperlukan dan terdeteksi
- Area dengan beberapa gang menyalakan setengah jumlah gang, dibulatkan ke atas
- Gang dipilih berdasarkan urutan prioritas yang dikonfigurasi

### 10.4 Terang

Ketika kondisi BRIGHT:

- Lampu non-security yang dinyalakan automation dimatikan setelah BRIGHT terkonfirmasi
- Presence tidak menyalakan lampu pada BRIGHT kecuali policy area secara eksplisit mengizinkan gang minimum
- Lampu yang dinyalakan manual tidak langsung dibatalkan hanya karena kondisi menjadi BRIGHT
- Ketika presence hilang melewati vacancy timeout, gang dimatikan bertahap
- Security lighting tetap mengikuti safety dan night policy

### 10.5 Dawn Access dan pagi sebelum cukup terang

Saat fajar terdeteksi:

- Sistem memasuki Dawn Access, bukan School Hours
- Staf berizin dapat menjalankan kontrol manual yang aman
- Outdoor night lighting dimatikan setelah sunrise release terpenuhi
- Indoor dan koridor yang dipetakan dapat tetap menyala otomatis selama kondisi DARK atau CLOUDY sesuai policy
- Ketika BRIGHT terkonfirmasi, lampu yang dinyalakan automation dimatikan
- Lampu manual dipertahankan selama masih diperlukan, kemudian dimatikan oleh vacancy atau schedule end

Untuk koridor indoor pada pagi hari:

- Lampu tidak harus menyala penuh hanya karena matahari belum terang
- Jika tidak ada presence, lampu non-security tetap mati kecuali policy area tidak membutuhkan presence
- Jika presence terdeteksi, nyalakan gang minimum atau jumlah gang sesuai tingkat kegelapan
- Outdoor dan security lighting tetap mengikuti night policy sampai sunrise release terpenuhi

Pemisahan ini memungkinkan aktivitas staf sejak fajar tanpa menganggap sekolah sudah buka dan tanpa menyalakan seluruh koridor.

## 11. Policy lampu ruangan

Policy ini berlaku untuk Staff Room dan Class Room.

### 11.1 Dalam jam operasional

- NIGHT atau DARK dengan presence: semua gang yang diperlukan menyala
- CLOUDY dengan presence: satu gang atau setengah gang menyala
- BRIGHT dengan presence: automation tidak menyalakan lampu kecuali lux berada di bawah ambang kenyamanan
- Manual ON pada BRIGHT dapat dipertahankan selama presence aktif atau manual lock belum kedaluwarsa
- Tidak ada presence: lampu dimatikan setelah vacancy timeout dan pemeriksaan ulang

**Pengecualian commissioning Makerspace:** selama sensor presence dan illuminance lokal belum tersedia, `BRIGHT` dan `CLOUDY` mematikan kedua lampu otomatis. `DARK` terkonfirmasi menyalakan kedua lampu selama School Hours atau Overtime. Manual ON pada `BRIGHT` atau `CLOUDY` berlaku 60 menit. Prediksi hujan satu jam ke depan hanya menjadi informasi dan tidak menyalakan lampu secara langsung.

**Pengecualian commissioning IT Room:** `BRIGHT` dan `CLOUDY` mematikan lampu yang dinyalakan automation, tetapi tidak membatalkan pilihan manual. `DARK` terkonfirmasi hanya menyalakan lampu ketika presence aktif selama School Hours atau Overtime. Prediksi hujan satu jam ke depan hanya menjadi informasi dan tidak menyalakan lampu secara langsung.

### 11.2 Di luar jam operasional dan hari libur

- Lampu ruangan tetap mati
- Presence saja tidak boleh membuka akses automation reguler
- Manual control Area User ditolak, kecuali terdapat overtime atau Special Schedule yang valid
- Admin tetap dapat menjalankan kontrol manual dengan konfirmasi

### 11.3 Overtime

Jika overtime aktif berdasarkan approval policy area:

- Area kembali menggunakan presence dan lighting policy sampai waktu overtime berakhir
- Related area masuk support mode sesuai kebutuhan
- Lampu ruangan tidak harus menyala jika tidak ada presence
- Ketika overtime berakhir, perangkat kembali mengikuti schedule

### 11.4 Saturday Duty

- Automation tidak menyalakan lampu ruangan secara otomatis
- Pengguna berizin dapat menyalakan lampu secara manual
- Vacancy confirmation dapat mematikan perangkat lebih awal ketika area kosong
- Schedule end wajib mematikan semua lampu non-security

### 11.5 Saturday Event dan Overnight Camp

- Saturday Event menggunakan policy ruangan normal pada activity area yang dipilih
- Overnight Camp menggunakan activity, sleeping, dan related-area policy
- Sleeping area tidak menyalakan seluruh lampu utama sepanjang malam
- Schedule end menjalankan staged shutdown dan mengembalikan area ke policy waktu aktual

## 12. Gang lampu dan staged control

Setiap area dapat memiliki satu atau lebih gang.

Contoh:

```yaml
lighting_groups:
  - id: gang-1
    priority: 1
  - id: gang-2
    priority: 2
  - id: gang-3
    priority: 3
  - id: gang-4
    priority: 4
```

Aturan default:

| Kondisi | Satu gang | Lebih dari satu gang |
|---|---:|---:|
| BRIGHT | 0 atau 1 berdasarkan lux dan presence | Gang minimum berdasarkan lux dan presence |
| CLOUDY | 1 | Setengah jumlah gang, dibulatkan ke atas |
| DARK atau hujan | 1 | Semua gang |
| Vacancy timeout tercapai | Mati | Mati bertahap dari prioritas terendah |

Urutan mati bertahap:

1. Matikan gang dengan prioritas paling rendah.
2. Tunggu stage-off delay.
3. Periksa kembali presence.
4. Jika tetap tidak ada presence, matikan gang berikutnya.
5. Ulangi sampai semua gang non-security mati.

Jika presence kembali saat proses berlangsung, proses mati dibatalkan dan policy menghitung ulang kebutuhan lampu.

## 13. Policy AC ruangan

### 13.1 Hari operasional

- AC mulai otomatis pukul 06.30
- Tujuannya adalah pre-cooling sebelum sekolah mulai pukul 07.00
- AC reguler berhenti pukul 16.00
- Jadwal dapat berbeda per gedung atau area jika Admin mengubahnya

### 13.2 Hari libur dan hari non-operasional

- AC tidak menjalankan pre-cooling reguler
- AC tetap mati kecuali Admin memberikan override, overtime aktif, atau Special Schedule otomatis yang mencantumkan area tersebut
- Saturday Duty tidak menyalakan AC otomatis; kontrol manual di luar jam sekolah reguler hanya tersedia bagi Admin
- Room User hanya dapat mengirim perintah AC ON maupun OFF selama `binary_sensor.school_regular_hours_open` aktif, tetap mengikuti assigned area, Force Close, holiday guard, dan proteksi kompresor. Overtime dan Special Schedule tidak membuka kontrol manual Room User; automation AC tetap mengikuti policy masing-masing
- Admin dapat mengirim perintah AC di luar jam sekolah selama guard penutupan dan proteksi kompresor mengizinkan
- Perintah AC menggunakan IR satu arah. `input_boolean.it_room_ac_expected_state` mencatat command state terakhir, bukan konfirmasi bahwa AC fisik benar-benar berubah
- Saturday Event dan Overnight Camp dapat menjalankan pre-cooling berdasarkan `start_at` dan `precool_minutes`

### 13.3 Overtime

Jika overtime disetujui:

- AC area dapat beroperasi sampai batas overtime
- AC tetap menyala sampai overtime berakhir, tanpa dipadamkan oleh vacancy timer
- Motion atau presence sensor tidak mengubah status AC selama overtime
- Ketika overtime berakhir, AC dimatikan dan area kembali mengikuti jadwal reguler

### 13.4 Proteksi

Policy AC harus mendukung:

- Minimum ON duration sebelum perintah OFF normal diizinkan
- Minimum OFF duration sebelum perintah ON diizinkan
- Countdown waktu tunggu pada kontrol Room User, dibaca dari timer Home Assistant dan diperbarui setiap detik saat timer aktif
- Tombol AC dikunci selama timer terkait aktif dan kembali tersedia setelah timer selesai
- Batas maksimum runtime
- Status unavailable
- Manual override dengan expiry
- Force Close

Integrasi thermostat atau target temperature berada di luar logic awal dan dapat ditambahkan setelah perangkat AC mendukung kontrol suhu yang andal.

## 14. Presence policy

Frontend dan policy menggunakan entity logis `presence`, bukan nama atau jenis sensor fisik.

Contoh:

```text
binary_sensor.smp_it_room_presence
binary_sensor.sd_floor_1_corridor_presence
```

Entity logis dapat bersumber dari:

- mmWave human presence sensor
- PIR atau motion sensor yang digunakan saat ini
- Gabungan PIR dan mmWave
- Template sensor Home Assistant

Deployment awal tetap memakai motion sensor. Motion sensor harus diekspos melalui entity logis `presence` agar penggantian ke human presence sensor tidak mengharuskan perubahan dashboard atau policy.

Parameter per area:

- Presence confirmation delay
- Presence clear delay
- Vacancy timeout
- Stage-off delay

Jika sensor presence unavailable:

- Area User menerima status sensor bermasalah
- Admin menerima alert
- Sistem memakai fallback sesuai kategori area
- Building Area security lighting tidak boleh padam hanya karena sensor gagal
- Ruangan tidak boleh terus menyala tanpa batas, kecuali Admin mengaktifkan override

## 15. Overtime

### 15.1 Pengajuan

Area User mengirim:

- Area, dipilih hanya dari assignment user
- Waktu selesai yang diminta
- Alasan

User tidak dapat mengirim area ID atau entity ID bebas. Backend memetakan assignment pengguna ke area dan protected action yang diizinkan.

### 15.2 Approval policy

Setiap area memilih salah satu policy:

- `auto_approve`: request valid langsung aktif tanpa konfirmasi Admin
- `admin_approval`: request menunggu keputusan Admin
- `disabled`: area tidak menerima overtime

`auto_approve` wajib memiliki batas durasi, batas waktu selesai, authorization backend, dan audit trail. Area berisiko tinggi dapat menggunakan `admin_approval`.

Untuk request yang menunggu approval, Admin melihat:

- Gedung
- Lantai
- Area
- Nama pengguna
- Alasan
- Waktu selesai
- Related area yang akan terpengaruh

Admin dapat approve atau reject.

### 15.3 Dampak aktivasi

Ketika request aktif melalui auto-approve atau persetujuan Admin:

- Policy ruangan tetap aktif sampai overtime selesai
- AC dapat mengikuti overtime policy
- Related corridor dan entrance masuk support mode
- Area lain tetap mengikuti jadwal normal

Beberapa overtime yang memakai related area yang sama harus dihitung sebagai reference count. Related area baru keluar dari support mode setelah seluruh overtime terkait selesai.

## 16. Prioritas keselamatan

Urutan prioritas global:

1. Proteksi keselamatan dan emergency rule
2. Force Close
3. Perangkat yang ditandai sebagai security lighting
4. Special Schedule aktif
5. Holiday dan operational calendar
6. Jadwal gedung
7. Overtime yang valid
8. Admin override yang belum kedaluwarsa
9. Area policy
10. Presence dan vacancy timer
11. Preferensi Area User yang diizinkan

Force Close tidak boleh mematikan perangkat yang diklasifikasikan sebagai emergency atau security essential kecuali konfigurasi area secara eksplisit mengizinkannya.

## 17. Dashboard Area User

Dashboard menampilkan:

- Nama gedung, lantai, dan area
- Status gedung
- Jam akses hari ini
- Presence
- Kondisi cahaya
- Status cuaca yang relevan
- Lampu per gang
- Status AC sebagai command state terakhir, dengan label yang menjelaskan bahwa tidak tersedia physical feedback
- Timer aktif
- Countdown AC dengan bahasa sederhana, misalnya `Wait 2:35 before turning AC off.`
- Alasan kontrol AC dikunci saat Force Close, holiday, di luar jam sekolah, request sedang dikirim, atau cooldown aktif
- Status automation
- Status overtime
- Tombol kontrol yang diizinkan
- Form Request Overtime

Dashboard tidak menampilkan:

- Timer settings
- Policy editor
- Entity ID
- Access management
- Deploy controls
- Link ke Home Assistant configuration

## 18. Dashboard Admin

Navigasi utama:

```text
Overview
Buildings
Areas
Overtime
Schedule
Alerts
Configuration
```

Admin dapat memfilter berdasarkan:

- TK, SD, atau SMP
- Lantai
- Kategori area
- Status aktif
- Alert
- Overtime

Admin dapat membuka area dengan tampilan dasar yang sama seperti Area User. UI menambahkan fungsi Admin untuk timer, policy, mapping, access, diagnostic, dan override.

## 19. Configuration Builder

Alur konfigurasi area:

1. Pilih gedung dan lantai.
2. Masukkan nama serta ID area.
3. Pilih kategori area.
4. Tambahkan gang lampu dan urutan prioritas.
5. Tambahkan AC jika tersedia.
6. Pilih presence dan illuminance sensor.
7. Pilih policy preset.
8. Atur timeout dan ambang.
9. Pilih related area.
10. Preview logic dalam bahasa manusia.
11. Validate.
12. Generate.
13. Deploy setelah konfirmasi Admin.

Policy preset awal:

- Building Corridor Lighting
- Outdoor Night and Weather Lighting
- Staff Room Presence and Schedule
- Class Room Presence and Schedule
- Room AC Pre-cooling and Overtime

## 20. Model konfigurasi minimum

```yaml
id: smp-it-room
name: IT Room
building: smp
floor: floor-1
category: staff-room

lighting_groups:
  - id: gang-1
    entity: switch.smp_it_room_light_1
    priority: 1
  - id: gang-2
    entity: switch.smp_it_room_light_2
    priority: 2

air_conditioners:
  - id: ac-1
    entity: switch.smp_it_room_ac

sensors:
  presence: binary_sensor.smp_it_room_presence
  illuminance: sensor.smp_it_room_illuminance

policies:
  lighting: staff-room-presence-schedule
  air_conditioning: room-ac-precooling-overtime
  overtime:
    mode: auto_approve
    maximum_duration_minutes: 240
    latest_end_time: "22:00"

schedule:
  school_start: "07:00"
  school_end: "16:00"
  ac_start: "06:30"
  ac_end: "16:00"

settings:
  vacancy_minutes: 10
  stage_off_delay_seconds: 30

related_areas:
  - smp-floor-1-corridor
  - smp-main-entrance
```

### 20.1 Model Special Schedule

```yaml
id: smp-camp-2026-10-24
kind: OVERNIGHT_CAMP
title: Camp Siswa SMP
start_at: "2026-10-24T16:00:00+07:00"
end_at: "2026-10-25T08:00:00+07:00"

activity_areas:
  - smp-hall

sleeping_areas:
  - smp-classroom-01
  - smp-classroom-02

related_areas:
  - smp-floor-1-corridor
  - smp-toilet-floor-1
  - smp-main-entrance
  - smp-outdoor

precool_minutes: 30
auto_shutdown: true
```

`auto_shutdown` wajib untuk semua Special Schedule dan tidak dapat dinonaktifkan oleh Area User. `start_at` dan `end_at` disimpan sebagai timestamp agar schedule dapat direkonstruksi setelah restart dan dapat melintasi tengah malam.

### 20.2 Flow schedule dan pencahayaan pagi

```mermaid
flowchart TD
    Night[Night policy] --> Dawn{Fajar dari sun.sun}
    Dawn --> Access[Dawn Access]
    Access --> Manual[Kontrol manual staf berizin]
    Access --> Light{Light environment}
    Light -->|DARK| On[Nyalakan grup yang dipetakan]
    Light -->|CLOUDY| Partial[Nyalakan grup sesuai cloudy policy]
    Light -->|BRIGHT terkonfirmasi| Off[Matikan lampu milik automation]
    Light -->|UNKNOWN| Hold[Pertahankan state aman dan buat alert]
    Access --> Precool{06.30 dan hari valid?}
    Precool -->|Ya| AC[Mulai pre-cooling]
    Precool -->|Tidak| Wait[Tunggu School Hours]
    AC --> School[School Hours 07.00]
    Wait --> School
```

### 20.3 Flow Special Schedule

```mermaid
flowchart TD
    Create[Admin membuat schedule] --> Validate{Validasi waktu, area, dan policy}
    Validate -->|Gagal| Reject[Tolak dengan alasan]
    Validate -->|Lulus| Persist[Simpan timestamp dan audit]
    Persist --> Start{start_at tercapai?}
    Start -->|Belum| Wait[Tunggu]
    Wait --> Start
    Start -->|Ya| Type{Jenis schedule}
    Type -->|Saturday Duty| ManualOnly[Manual-first dan proteksi auto-off]
    Type -->|Saturday Event| Event[Automation activity dan related area]
    Type -->|Overnight Camp| Camp[Activity, sleeping, dan night safety policy]
    ManualOnly --> End{end_at tercapai?}
    Event --> End
    Camp --> End
    End -->|Belum| Recover[Pulihkan dari timestamp setelah restart]
    Recover --> End
    End -->|Ya| Shutdown[Staged shutdown]
    Shutdown --> Expire[Expire dan kembali ke policy waktu aktual]
```

## 21. Validasi konfigurasi

Builder harus menolak atau memperingatkan kondisi berikut:

- ID gedung, lantai, area, atau gang duplikat
- Entity tidak ditemukan
- Satu entity dikontrol dua area tanpa persetujuan eksplisit
- Presence policy aktif tetapi sensor tidak tersedia
- Gang tidak memiliki priority unik
- Vacancy timeout nol atau negatif
- AC start lebih lambat daripada AC end tanpa overnight flag
- Overtime `auto_approve` tanpa maximum duration atau latest end time
- Overtime menggunakan mode selain `auto_approve`, `admin_approval`, atau `disabled`
- Special Schedule tidak memiliki `start_at`, `end_at`, jenis, atau area yang valid
- `end_at` tidak berada setelah `start_at`
- Saturday Duty mencoba mengaktifkan auto-on perangkat ruangan
- Overnight Camp tidak memetakan related area keselamatan yang diperlukan
- Related area mengarah ke area yang tidak ada
- Area User mendapat action di luar allowlist
- Security lighting tidak memiliki fallback saat sensor gagal
- Generated YAML gagal Home Assistant config check

## 22. Reliability dan fallback

### PirateWeather unavailable

- NIGHT tetap ditentukan oleh `sun.sun`
- Gunakan policy aman tanpa mengarang kondisi cuaca
- Tandai sistem cuaca sebagai degraded
- Buat alert untuk Admin

### BMKG unavailable

- Gunakan PirateWeather dan `sun.sun`
- Automation operasional tetap berjalan
- Buat alert untuk Admin jika gangguan melewati batas waktu

### PirateWeather dan BMKG unavailable

- NIGHT tetap ditentukan oleh `sun.sun`
- Building Area mempertahankan security lighting
- Pada jam sekolah, motion dapat mengaktifkan gang minimum sesuai policy
- Di luar jam sekolah, ruangan tetap mati tanpa overtime
- Pertahankan state aman dan hindari perubahan lampu berulang
- Buat alert prioritas tinggi untuk Admin

### Illuminance unavailable

- Gunakan PirateWeather, BMKG, dan `sun.sun`
- Hindari perubahan cepat dengan confirmation delay

### Presence unavailable

- Building Area mempertahankan security lighting
- Ruangan menggunakan timeout maksimum yang aman
- Buat alert untuk Admin

### Home Assistant restart

- Automation harus menghitung ulang state setelah startup
- Timer penting harus dipulihkan atau dihitung dari timestamp
- Dashboard membaca atribut `finishes_at` atau `remaining` dari timer Home Assistant untuk menampilkan countdown. React tidak menentukan keputusan izin dan tidak menjadi sumber kebenaran timer
- Overtime dan Special Schedule yang belum berakhir harus tetap aktif
- Schedule yang sudah melewati `end_at` harus di-expire dan menjalankan recovery shutdown
- Perangkat tidak boleh bergantung pada state React
- Setting operasional room (Smart Control, Observer Mode, Manual Hold, threshold cahaya, dan durasi timer konfigurabel) dipulihkan saat restart di hari yang sama. Setiap pukul 00.05 waktu lokal HA, Smart Control dan lamp auto-off kembali ON, Observer Mode dan Manual Hold kembali OFF, serta angka konfigurasi kembali ke default package. Startup menjalankan catch-up jika batas reset terlewat saat HA offline. Instalasi pertama menginisialisasi default tersebut.
- Reset setting harian tidak mengubah Force Close, Vacation Mode, assigned-area allowlist, jadwal, approval policy, proteksi kompresor, state AC, atau overtime/Special Schedule yang masih valid. Automation HA internal tetap menggunakan `initial_state: true` untuk menjaga safety dan recovery; pause operasional dilakukan melalui helper Smart Control, bukan menonaktifkan automation safety.

### Network atau webapp offline

- Home Assistant tetap menjalankan automation
- Dashboard offline tidak menghentikan policy
- Perubahan konfigurasi yang belum berhasil deploy tetap berstatus draft

## 23. Logging dan audit

Sistem mencatat minimal:

- Waktu keputusan
- Area
- Trigger
- State cahaya
- State PirateWeather
- Outlook BMKG
- Status ketersediaan provider
- Presence
- Jadwal, Special Schedule, atau overtime
- ID, jenis, waktu mulai, dan waktu selesai Special Schedule
- Approval mode dan status overtime
- Action yang dijalankan
- Alasan keputusan
- Sumber manual action
- User yang melakukan action sensitif
- Requested action dan hasil revalidasi executor untuk kontrol yang memakai service khusus Admin
- Waktu command AC terakhir dan expected state; catatan audit tidak boleh menyatakan keberhasilan fisik tanpa feedback perangkat
- Hasil deployment

Contoh alasan:

```text
Turned on gang 1 and gang 2 because SMP Floor 1 Corridor is occupied and light state is CLOUDY.
```

## 24. Metrik operasional

Metrik hanya ditampilkan jika berasal dari data nyata Home Assistant.

Metrik yang dapat dipertimbangkan:

- Jumlah area aktif
- Perangkat unavailable
- Overtime pending
- Manual override aktif
- Runtime AC per area
- Runtime lampu per gang
- Jumlah keputusan fallback akibat sensor gagal

Penghematan energi tidak boleh diklaim sebelum tersedia baseline dan pengukuran yang dapat diverifikasi.

## 25. Acceptance criteria versi pertama

Versi pertama diterima ketika:

1. Admin dapat melihat TK, SD, dan SMP dari satu dashboard.
2. Admin dapat memfilter area berdasarkan gedung dan lantai.
3. Area User hanya dapat melihat serta mengontrol assigned area.
4. Area User tidak dapat mengubah timer, policy, mapping, atau jadwal.
5. Lampu Building Area menjalankan night policy setelah sunset dan pada hari libur.
6. Security lighting tidak mati hanya karena jam sekolah berakhir.
7. Lampu ruangan mati di luar jam operasional tanpa overtime atau Special Schedule aktif.
8. Dawn Access mengizinkan kontrol manual staf sejak fajar tanpa membuka School Hours.
9. Lampu pagi yang dinyalakan automation mati setelah BRIGHT terkonfirmasi.
10. Lampu manual tidak langsung dibatalkan ketika kondisi menjadi BRIGHT dan tetap memiliki expiry atau vacancy shutdown.
11. AC menyala pukul 06.30 dan berhenti pukul 16.00 pada hari operasional tanpa overtime.
12. AC tidak menjalankan pre-cooling pada hari libur tanpa Special Schedule otomatis.
13. Overtime aktif memperpanjang policy hanya untuk area dan related area yang relevan, serta mempertahankan AC area sampai overtime berakhir.
14. Area dengan `auto_approve` dapat mengaktifkan overtime tanpa konfirmasi Admin setelah lolos validasi backend.
15. Saturday Duty tidak melakukan auto-on perangkat ruangan dan tetap melakukan auto-off.
16. Saturday Event menjalankan automation hanya pada area dan related area terpilih.
17. Overnight Camp bertahan melewati tengah malam, mempertahankan safety lighting, dan berakhir otomatis.
18. Special Schedule tidak berulang pada minggu berikutnya.
19. CLOUDY menyalakan gang secara parsial sesuai policy.
20. DARK atau hujan menyalakan gang yang diperlukan.
21. Vacancy mematikan beberapa gang secara bertahap.
22. Presence yang kembali membatalkan staged shutdown.
23. Sensor unavailable menghasilkan fallback dan alert.
24. Home Assistant restart tidak menghapus overtime atau Special Schedule yang masih valid.
25. Admin dapat membuat area baru melalui builder tanpa menulis halaman dashboard baru.
26. Generated configuration lulus Home Assistant config check sebelum deployment.
27. Automation tetap berjalan ketika webapp tidak dibuka.
28. `sun.sun` menentukan NIGHT tanpa bergantung pada provider cuaca.
29. PirateWeather dinormalisasi melalui entity logis sebelum dipakai area policy.
30. PirateWeather unavailable tidak menghentikan keputusan NIGHT atau policy keselamatan.
31. BMKG ditampilkan dengan atribusi `Sumber data: BMKG`.
32. Automation area tidak membaca entity provider cuaca secara langsung.
33. Room User IT Room dapat mengirim perintah AC ON/OFF selama jam sekolah reguler tanpa memperoleh akses langsung ke `mqtt.publish`.
34. Executor AC menolak request tanpa originating user context, requester ID yang tidak cocok, user di luar allowlist IT Room, Force Close, holiday, jam sekolah tertutup, atau compressor timer aktif.
35. Room User tidak dapat menggunakan overtime atau Special Schedule untuk membuka kontrol manual AC di luar jam sekolah reguler.
36. Dashboard menampilkan Minimum ON/OFF countdown dari state timer Home Assistant dan menonaktifkan tombol AC selama countdown aktif.
37. Status AC dijelaskan sebagai command state terakhir dan tidak dianggap sebagai physical feedback.
38. Setting operasional room bertahan saat restart pada hari yang sama, kembali ke default pukul 00.05, dan melakukan catch-up saat startup jika reset terlewat.
39. Reset setting harian tidak mengubah Force Close, Vacation Mode, allowlist, jadwal, proteksi AC, expected state AC, atau overtime/Special Schedule yang masih valid.

## 26. Rencana implementasi

### Fase 1: Normalisasi

- Buat entity presence logis
- Pasang PirateWeather sebagai provider operasional
- Integrasikan API resmi BMKG berdasarkan kode wilayah `adm4`
- Buat entity normalisasi cuaca dan cahaya
- Definisikan tiga gedung dan lantainya
- Definisikan area dan gang lampu
- Klasifikasikan security lighting
- Catat related area

### Fase 2: Manifest read-only

- Simpan metadata area dalam manifest
- Gunakan manifest untuk dashboard
- Pertahankan automation aktif yang sudah ada

### Fase 3: Policy baru berisiko rendah

- Terapkan generator pada satu koridor
- Terapkan staged lighting
- Validasi PirateWeather dan BMKG terhadap kondisi lapangan
- Validasi `sun.sun`, policy unavailable, dan motion
- Catat perbedaan data selama evaluasi

### Fase 4: Outdoor dan common areas

- Tambahkan outdoor night policy
- Tambahkan sunrise release
- Tambahkan security-light protection

### Fase 5: Ruangan dan AC

- Terapkan Staff Room policy
- Terapkan Class Room policy
- Pisahkan Dawn Access, pre-cooling, dan School Hours
- Terapkan AC pre-cooling dan overtime
- Terapkan protected Room User AC request executor untuk MQTT admin-only
- Tampilkan Minimum ON/OFF countdown dan command-state copy pada dashboard Room User
- Pertahankan setting room saat restart dan pulihkan default operasional setiap hari pukul 00.05
- Status implementasi pilot IT Room: deployed dan berjalan pada HAOS; perlu observasi operasional berkelanjutan untuk respons IR fisik dan timing perangkat

### Fase 6: Overtime dan Special Schedule

- Terapkan approval policy per area
- Dukung beberapa overtime aktif dan reference count related area
- Terapkan Saturday Duty manual-first
- Terapkan Saturday Event
- Terapkan Overnight Camp lintas tanggal
- Persist schedule menggunakan timestamp dan pulihkan setelah restart
- Jalankan auto-off dan staged shutdown pada `end_at`

### Fase 7: Builder dan deployment

- Form konfigurasi
- Preview logic
- Validation
- Generate YAML
- Backup dan deploy

### Fase 8: Evaluasi provider operasional

- Evaluasi akurasi dan ketersediaan PirateWeather di lapangan
- Pertahankan PirateWeather sebagai sumber operasional selama memenuhi kebutuhan produksi
- Pertahankan BMKG sebagai sumber lokal dan peringatan
- Ganti provider hanya melalui entity normalisasi jika keputusan operasional berubah
- Pastikan automation area hanya membaca entity normalisasi

## 27. Keputusan peningkatan dari konsep awal

PRD ini menambahkan beberapa proteksi terhadap konsep awal:

1. Arsitektur menggunakan PirateWeather sebagai sumber operasional, BMKG sebagai sumber lokal dan peringatan, serta `sun.sun` sebagai sumber keputusan siang atau malam.
2. Sunset dan sunrise memakai confirmation delay agar lampu tidak berubah terlalu cepat.
3. Outdoor dan security lighting dipisahkan dari koridor indoor pada pagi hari.
4. Gang lampu memiliki priority agar staged ON dan staged OFF konsisten.
5. Dawn Access dipisahkan dari School Hours agar staf dapat kontrol manual sejak fajar tanpa membuka automation sekolah penuh.
6. AC overtime tetap menyala sampai waktu overtime berakhir, sesuai keputusan operasional pemilik sistem.
7. Overtime memakai approval policy per area, dengan `auto_approve` yang tetap dibatasi dan diaudit.
8. Saturday Duty bersifat manual-first, sedangkan Saturday Event menjalankan automation pada area terpilih.
9. Overnight Camp memakai timestamp lintas tanggal dan membedakan activity, sleeping, serta related area.
10. Semua Special Schedule bersifat sekali pakai dan memiliki auto-off wajib.
11. Related area memakai reference count agar koridor tidak mati ketika masih mendukung overtime atau kegiatan lain.
12. Sensor failure memiliki fallback dan alert.
13. Semua manual override memiliki expiry agar tidak tertinggal permanen.
14. Provider cuaca dapat diganti tanpa mengubah area policy karena automation membaca entity normalisasi.
15. BMKG wajib ditampilkan dengan atribusi sumber sesuai ketentuan API resminya.

## 28. Hal yang perlu dikonfirmasi sebelum implementasi

1. Nama dan fungsi lima ruang SMP Lantai 1 yang belum diklasifikasikan.
2. Nama serta fungsi dua room SMP Lantai 2, tiga room SD Lantai 1, dan lima room SD Lantai 2.
3. Apakah tujuh area staf TK Lantai 2 merupakan tujuh ruangan terpisah atau tujuh posisi dalam satu area.
4. Daftar koridor, tangga, lobby, pintu masuk, dan outdoor pada setiap gedung.
5. Jumlah gang lampu dan urutan prioritas setiap area.
6. Lampu mana yang termasuk security atau emergency essential.
7. Daftar ruangan yang memiliki AC dan harus menjalankan pre-cooling pukul 06.30.
8. Batas maksimum overtime dan latest end time per kategori area.
9. Area yang memakai `auto_approve`, `admin_approval`, atau `disabled` untuk overtime.
10. Area yang dapat dipakai untuk piket, acara Sabtu, activity camp, dan sleeping camp.
11. Lampu minimum untuk koridor, toilet, entrance, dan outdoor selama camp.
12. Vacancy timeout dan stage-off delay awal untuk motion sensor.
13. Rencana lokasi illuminance sensor jika perangkat tersebut ditambahkan kemudian.
