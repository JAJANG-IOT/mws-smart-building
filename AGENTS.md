# MWS Smart Building Studio

## Sumber kebenaran

- Baca `docs/MWS_SMART_BUILDING_STUDIO_PRD.md` sebelum merencanakan atau mengimplementasikan fitur produk.
- Home Assistant adalah sumber kebenaran dan runtime automation. Webapp menangani dashboard, konfigurasi, validasi, dan deployment terkontrol.
- Jika code, task, dan PRD bertentangan, laporkan konflik sebelum mengubah perilaku.
- Jangan mengubah automation produksi atau pekerjaan lokal yang tidak terkait dengan task aktif.

## Pemilihan skill

Sebelum bekerja, klasifikasikan task dan gunakan skill yang tersedia sesuai kebutuhan. Jangan memuat semua skill tanpa alasan.

### Ponytail

- Gunakan `ponytail` untuk pekerjaan coding, bug fix, refactor, desain teknis, atau pemilihan dependency.
- Default ke mode `full`: pahami alur terkait terlebih dahulu, lalu pilih solusi paling sederhana yang benar.
- Cari dan gunakan pola yang sudah ada sebelum membuat helper, abstraction, component, atau dependency baru.
- Jangan membuat scaffolding, configurability, atau abstraction untuk kebutuhan yang belum ada.
- Jangan menyederhanakan security, backend authorization, validation, error handling penting, accessibility, atau keselamatan automation.
- Gunakan `ponytail-review` bila task secara khusus meminta review over-engineering.
- Gunakan `ponytail-audit` hanya bila task meminta audit seluruh repository.

### Antislop

- Antislop berlaku **selama perancangan dan implementasi**, bukan hanya sebagai audit akhir.
- Gunakan core `antislop` untuk seluruh pekerjaan UI.
- Tambahkan `antislop-ui` untuk visual, layout, component, warna, tipografi, dan motion.
- Tambahkan `antislop-human` untuk accessibility, keyboard, focus, contrast, status, dan kebutuhan pengguna nyata.
- Tambahkan `antislop-layoutmobile` untuk responsive layout dan mobile interaction.
- Tambahkan `antislop-copywriting` saat menulis atau mengubah label, helper text, alert, dialog, CTA, dan product copy.
- Tambahkan `antislop-code` hanya untuk task yang berfokus pada kebersihan komentar code.
- Bila task UI selesai, jalankan Delivery Gate Antislop dan sertakan bukti build serta pemeriksaan interaction yang benar-benar dilakukan.
- Jika skill tidak tersedia pada agent yang sedang digunakan, jangan mengunduh instruksi secara otomatis. Terapkan aturan proyek ini dan laporkan skill yang tidak tersedia.

## Arsitektur dan akses

- Jangan membuat React menjadi automation engine kedua.
- Gunakan metadata area dan capability, bukan kondisi berdasarkan nama ruangan seperti `IT Room` atau `Makerspace`.
- Automation area membaca entity logis yang dinormalisasi, bukan provider cuaca atau perangkat secara langsung.
- `sun.sun` menentukan siang dan malam, Open-Meteo adalah provider operasional utama, BMKG adalah outlook lokal dan sumber peringatan, PirateWeather hanya transitional.
- Abstraksikan motion sensor saat ini sebagai entity logis `presence` agar sensor dapat diganti tanpa menulis ulang dashboard.
- Area User hanya dapat mengakses assigned area, safe controls, monitoring, dan overtime request.
- Admin memiliki akses penuh sesuai PRD.
- Permission wajib ditegakkan di backend. Menyembunyikan tombol di frontend bukan authorization.
- Jangan menerima entity ID bebas dari browser untuk service call yang dilindungi.

## Acuan UI MWS

Acuan utama UI dan design system:

- Repository: https://github.com/MWS-MAD-Labs/MWS-UI-Kit
- Package: `mws-ui-kit`
- Dokumentasi agent: https://github.com/MWS-MAD-Labs/MWS-UI-Kit/blob/main/docs/AI_AGENT_GUIDE.md
- Panduan developer: https://github.com/MWS-MAD-Labs/MWS-UI-Kit/blob/main/docs/DEVELOPER_GUIDELINES.md

Aturan penggunaan:

- Periksa versi dan API MWS UI Kit yang tersedia sebelum implementasi. Jangan menebak nama component atau props.
- Gunakan component dan semantic token dari MWS UI Kit sebelum membuat component atau CSS baru.
- Gunakan `mws-ui-kit/style.css` satu kali di application root ketika package mulai dipakai.
- Pilih Space theme `shield` karena produk ini menangani operations dan facilities. Gunakan `data-space="shield"` pada root yang sesuai.
- Gunakan semantic CSS variables seperti `--mws-color-text-primary`, `--mws-color-surface-card`, dan `--mws-color-brand-primary`; hindari hard-coded color jika token tersedia.
- Gunakan `MwsLogo` dari kit untuk logo resmi. Jangan membuat ulang atau menghasilkan logo MWS.
- Pertahankan karakter MWS yang compassionate, human-centered, warm, values-led, joyful, clear, dan beautiful, tetapi prioritaskan keterbacaan serta kecepatan scan untuk dashboard operasional.
- Jangan menyalin contoh UI Kit secara mentah. Susun layar berdasarkan kebutuhan Building Studio dalam PRD.
- Jangan menambahkan `mws-ui-kit` sampai task implementasi UI membutuhkannya dan kompatibilitas package telah diperiksa.

## Icon

Acuan icon:

- https://lucide.dev/
- Untuk React gunakan package resmi `lucide-react`.

Aturan penggunaan:

- Gunakan Lucide hanya jika icon membantu mengenali aksi, status, perangkat, navigasi, atau lokasi.
- Pilih icon berdasarkan makna, bukan karena tampilannya menarik. Contoh: `Lightbulb` untuk lampu, `Snowflake` atau `AirVent` untuk AC, `Clock` untuk overtime, `TriangleAlert` untuk warning.
- Jangan memakai sparkle, magic, robot, lightning, atau icon dekoratif generik untuk membuat UI terlihat modern.
- Jangan memakai icon sebagai satu-satunya label untuk aksi yang ambigu. Sertakan teks atau accessible name.
- Icon dekoratif harus tersembunyi dari assistive technology. Icon informatif harus memiliki label yang dapat diakses.
- Konsistenkan ukuran dan stroke melalui token atau wrapper bersama yang sudah ada. Jangan membuat wrapper baru bila props component sudah cukup.
- Import icon secara individual agar tree-shaking bekerja. Hindari dynamic icon loader kecuali daftar icon memang berasal dari data runtime.
- Jika `lucide-react` dipakai langsung oleh application code, nyatakan sebagai direct dependency. Jangan mengandalkan dependency transitif dari MWS UI Kit.

Pemakaian Lucide merupakan keputusan produk yang eksplisit. Agar tetap sesuai Antislop, setiap icon harus relevan dan bukan dekorasi default.

## Aturan UI/UX

- Arah visual: enterprise NOC/BMS yang tenang, jelas, dan tetap menggunakan identitas MWS SHIELDSpace.
- Design Read awal: dashboard operasional gedung untuk Admin dan Area User, dial `ENERGY 1 / RHYTHM 2 / MOTION 1`.
- Satu layar memiliki satu focal point operasional yang jelas.
- Warna menunjukkan makna status, bukan dekorasi, dan tidak boleh menjadi satu-satunya pembeda.
- Gunakan satu shared `AreaDashboard`; tampilkan fitur berdasarkan permission, jangan duplikasi dashboard per role.
- Jangan membuat drag-and-drop automation editor atau denah interaktif pada versi pertama.
- Minimum tap target 44px. Body text umumnya 14px sampai 16px; secondary text minimum 12px.
- Semua tampilan data wajib memiliki loading, empty, dan error state.
- Semua control harus berfungsi atau tidak ditampilkan. Jangan membuat dead button atau navigation palsu.
- Dialog wajib mendukung Escape, focus trap, initial focus yang masuk akal, dan focus restoration.
- Pastikan keyboard navigation, visible focus, responsive layout, dan WCAG AA contrast.
- Motion hanya untuk feedback, state transition, atau perhatian pada alert penting.
- Jangan mengarang statistik, status gedung, identitas pengguna, testimonial, atau klaim operasional.

## Cara kerja

- Kerjakan satu fase PRD atau satu feature kecil per branch.
- Sebelum edit, baca file terkait dan telusuri caller atau flow yang terdampak.
- Sebutkan scope dan out-of-scope ketika task berpotensi melebar.
- Pilih diff terkecil yang menyelesaikan root cause dan tetap konsisten dengan codebase.
- Jangan menambah dependency tanpa memeriksa apakah platform, codebase, atau dependency yang sudah ada telah menyelesaikan kebutuhan.
- Jangan edit generated file secara manual.
- Jangan stage, commit, push, reset, atau membatalkan perubahan tanpa instruksi eksplisit pengguna.

## Validasi

Untuk frontend, jalankan pemeriksaan yang relevan dari folder `frontend`:

```powershell
npm run lint
npm run build
npm run build:haos
```

Untuk konfigurasi Home Assistant:

- Periksa sintaks YAML.
- Jalankan Home Assistant configuration check jika environment tersedia.
- Jangan deploy jika validasi gagal.
- Pertahankan backup dan rollback path untuk deployment.

Sebelum menyatakan task selesai:

- Review diff dan pastikan tidak ada file di luar scope.
- Laporkan command validasi yang dijalankan beserta hasilnya.
- Untuk UI, periksa desktop, mobile, keyboard, loading, empty, error, serta setiap interaction yang diubah.
- Jika suatu pemeriksaan tidak dapat dijalankan, katakan secara eksplisit. Jangan mengklaim PASS tanpa bukti.
