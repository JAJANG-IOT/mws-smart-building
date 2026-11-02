# Junior High Building Control V2 QA Checklist

Gunakan checklist ini sebelum mempromosikan dan setelah memasang V2 di Home Assistant OS.

## Local preview

Jalankan dari `frontend/`:

```powershell
npm ci
npm run dev
```

| Tampilan | URL |
| --- | --- |
| NOC/Admin | `http://localhost:5173/` |
| IT Room user | `http://localhost:5173/?role=user&room=it-room` |
| Makerspace user | `http://localhost:5173/?role=user&room=makerspace` |

## Failure-state preview

`fault=` hanya berlaku pada local preview dan tidak mengubah state Home Assistant. Beberapa fault dapat dipisahkan dengan koma.

| Skenario | URL suffix | Hasil yang diharapkan |
| --- | --- | --- |
| Weather unavailable | `?fault=weather` | Weather health unavailable, UI tetap dapat digunakan |
| IT occupancy missing | `?fault=it-sensor` | Occupancy unavailable, bukan false occupied atau clear |
| IT light missing | `?fault=it-light` | Light unavailable dan control tidak terlihat berfungsi |
| IT automation warning | `?fault=it-automation` | IT Room menampilkan warning |
| Makerspace left light missing | `?fault=maker-left` | Left light unavailable tanpa merusak halaman |
| Makerspace right light missing | `?fault=maker-right` | Right light unavailable tanpa merusak halaman |
| Makerspace automation warning | `?fault=maker-automation` | Makerspace menampilkan warning |
| School holiday | `?fault=holiday` | Akses mengikuti holiday policy |
| Outside school hours | `?fault=outside-hours` | Building Closed kecuali overtime aktif |
| Semua timer missing | `?fault=timer` | Timer dock unavailable tanpa crash |
| IT timer missing | `?fault=it-timer` | IT timer dock unavailable |
| Makerspace timer missing | `?fault=maker-timer` | Makerspace timer dock unavailable |
| Beberapa failure | `?fault=weather,it-sensor,maker-left` | Failure tampil bersama tanpa overlap atau crash |
| Stress preview | `?fault=all` | Failure umum tampil bersama tanpa crash |

Legacy alert preview tetap tersedia melalui `?alerts=warning` dan `?alerts=critical`.

## Visual dan responsive

- [ ] Desktop 1920 x 1080 benar
- [ ] Laptop viewport benar
- [ ] Mobile 414 x 896 portrait benar
- [ ] Mobile 390 x 844 portrait benar
- [ ] Mobile 844 x 390 landscape benar
- [ ] Companion App portrait benar
- [ ] Companion App landscape benar
- [ ] Tidak ada horizontal page overflow
- [ ] Tidak ada card overlap atau text clipping
- [ ] Safe-area spacing diterapkan
- [ ] Touch target tetap dapat digunakan
- [ ] Dialog berada di dalam panel dan close button terlihat
- [ ] Time picker berada di atas parent dialog
- [ ] Settings tidak menutup room timer content
- [ ] Alert Center dapat scroll secara internal
- [ ] Metric rail dapat di-swipe bila tersedia
- [ ] Weather pill ringkas, sejajar, dan menampilkan state yang benar
- [ ] `School Hours` tidak terpotong pada Room User

## Keyboard dan accessibility

- [ ] Semua control dapat dijangkau dengan Tab dan Shift+Tab
- [ ] Urutan focus mengikuti urutan visual
- [ ] Enter atau Space mengaktifkan button
- [ ] Escape menutup dialog
- [ ] Focus kembali ke pemicu setelah dialog ditutup
- [ ] Focus indicator terlihat
- [ ] Status tidak dibedakan hanya dengan warna
- [ ] Reduced-motion preference dihormati

## NOC/Admin Building Overview

- [ ] Building Status sesuai state HAOS
- [ ] Active Rooms count benar
- [ ] Active Alerts count benar
- [ ] System Health sesuai entity yang dipantau
- [ ] IT Room state benar
- [ ] Makerspace state benar
- [ ] Alert Center membuka dan menutup
- [ ] Force Close confirmation membuka
- [ ] Resume Normal Schedule sesuai current state
- [ ] Manage Schedule membuka

## IT Room

- [ ] Occupancy state benar
- [ ] Lighting state benar
- [ ] AC Expected State benar
- [ ] Overtime state benar
- [ ] Lighting control bekerja
- [ ] Manual Hold bekerja
- [ ] Overtime control bekerja
- [ ] Automation status benar
- [ ] Recent-state timestamps diperbarui
- [ ] Vacancy timer benar
- [ ] Room-idle timer benar

## Makerspace

- [ ] Left Lighting state benar
- [ ] Right Lighting state benar
- [ ] Natural Light state benar
- [ ] Overtime state benar
- [ ] Left Lighting control bekerja
- [ ] Right Lighting control bekerja
- [ ] Observer Mode bekerja
- [ ] Smart Lamp Automation bekerja
- [ ] Maximum lamp ON timer bekerja

## Schedule dan safety

- [ ] Weekday Close tersimpan
- [ ] Saturday School tersimpan
- [ ] Saturday Close tersimpan
- [ ] Early Close Today bekerja
- [ ] Early Close Time hidden atau disabled ketika Early Close tidak aktif
- [ ] Holiday handling benar
- [ ] Force Close selalu mengalahkan room controls dan overtime
- [ ] Force Close menutup managed rooms
- [ ] Force Close membatalkan overtime sesuai policy
- [ ] Resume Normal Schedule memulihkan protected schedule behavior
- [ ] Holiday policy memblokir overtime approval

## Special Schedule

Jalankan skenario ini pada maintenance window dengan waktu mulai dan selesai yang singkat. Gunakan `script.mws_set_special_schedule` dan user dalam `input_text.mws_noc_user_ids`.

### Validasi dan authorization

- [ ] User non-NOC tidak dapat membuat atau membersihkan Special Schedule
- [ ] Jenis selain `SATURDAY_DUTY`, `SATURDAY_EVENT`, dan `OVERNIGHT_CAMP` ditolak
- [ ] `end_at` yang sama atau sebelum `start_at` ditolak
- [ ] Schedule tanpa IT Room maupun Makerspace ditolak
- [ ] Schedule bertanggal masa depan tersimpan tetapi belum aktif
- [ ] `binary_sensor.school_special_active` hanya ON di antara `start_at` dan `end_at`
- [ ] Schedule baru mengganti single slot lama dan mematikan area target lama

### Saturday Duty

- [ ] Saturday Duty membuka kontrol manual hanya pada area terpilih
- [ ] Saturday Duty tidak menyalakan lampu atau AC secara otomatis
- [ ] Area yang tidak dipilih tetap Closed
- [ ] Holiday dapat dioverride hanya pada area terpilih
- [ ] Lampu manual tetap mengikuti vacancy atau maximum-runtime protection
- [ ] `end_at` mematikan area dan menghapus schedule

### Saturday Event

- [ ] Saturday Event menjalankan automation hanya pada area terpilih
- [ ] IT Room AC dapat menyala melalui policy acara
- [ ] IT Room lampu otomatis tetap memerlukan kondisi Dark dan presence
- [ ] Makerspace menerapkan policy Bright, Dim, atau Dark saat acara mulai
- [ ] Area yang tidak dipilih tidak menerima auto-on
- [ ] `end_at` menjalankan hard shutdown dan menghapus schedule

### Overnight Camp dan recovery

- [ ] Overnight Camp tetap aktif setelah melewati tengah malam
- [ ] Perubahan global operating day ke Closed tidak mematikan area camp yang masih valid
- [ ] Force Close tetap mematikan semua area target camp
- [ ] Melepas Force Close mengaktifkan kembali schedule hanya jika timestamp masih valid
- [ ] Restart HA saat schedule aktif mempertahankan schedule dan state manual yang aman
- [ ] Restart HA setelah `end_at` membersihkan schedule dan mematikan area target
- [ ] Schedule yang selesai tidak aktif lagi pada minggu berikutnya
- [ ] `script.mws_clear_special_schedule` mematikan target sebelum membersihkan helper

## Overtime workflow

- [ ] Room User dapat memilih end time yang valid
- [ ] Room User dapat memilih reason
- [ ] Submit membuat status Pending
- [ ] Pending request tidak dapat ditimpa request lain
- [ ] NOC melihat pending request
- [ ] NOC Approve bekerja
- [ ] NOC Reject bekerja
- [ ] Room User melihat Approved atau Rejected
- [ ] User dapat mengirim request baru setelah rejection
- [ ] Request tidak dapat melewati Force Close

## Role dan authorization

- [ ] HA Admin/Owner masuk ke NOC/Admin
- [ ] Assigned IT Room user hanya melihat IT Room
- [ ] Assigned Makerspace user hanya melihat Makerspace
- [ ] Unassigned user gagal tertutup
- [ ] Assignment ambigu gagal tertutup
- [ ] Mengubah URL tidak memberi akses room lain
- [ ] Room-user Quick Controls memakai protected HA scripts
- [ ] Backend scripts menolak unauthorized physical actions
- [ ] NOC Approve/Reject memerlukan NOC allowlisted user ID
- [ ] Room actions memerlukan room allowlisted user ID
- [ ] Room User tidak dapat mengakses NOC safety controls
- [ ] Room User tidak dapat mengakses diagnostics atau configuration controls

## Failure dan reconnect

- [ ] Weather entity unavailable tidak membuat UI crash
- [ ] Occupancy unavailable tampil jelas
- [ ] Room entity unavailable tampil jelas
- [ ] HA reconnect memulihkan state
- [ ] Browser refresh memulihkan dashboard role yang benar
- [ ] Service failure menampilkan feedback yang berguna
- [ ] Rapid double tap tidak membuat unsafe duplicate action
- [ ] Timer pulih setelah refresh atau reconnect

## Release gate

- [ ] `npm run lint` pass
- [ ] `npm run build` pass
- [ ] `npm run build:haos` pass
- [ ] Sembilan staged package terpasang dan Check configuration pass
- [ ] NOC dan room-user allowlist sudah diisi
- [ ] Desktop test terhadap real HA entities pass
- [ ] Companion App portrait dan landscape pass
- [ ] Force Close dan Resume diuji pada maintenance window
- [ ] Overtime request sampai hasil keputusan diuji end-to-end
- [ ] Saturday Duty, Saturday Event, expiry, dan restart recovery diuji
- [ ] Overnight Camp lintas tengah malam diuji sebelum production enablement
- [ ] Previous known-good bundle tersedia untuk rollback
- [ ] Tidak ada blocker tersisa
- [ ] Known non-blocking issues terdokumentasi
