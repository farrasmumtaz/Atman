# ATMAN — preview konsep

Frontend Next.js, TypeScript, Tailwind CSS, Three.js, dan GSAP. Gunakan Node 24 dan npm, sesuai lingkungan yang telah diuji (tes memakai dukungan TypeScript bawaan Node):

```powershell
npm.cmd install
npm.cmd run dev
```

Pemeriksaan: `npm.cmd run test`, `npm.cmd run typecheck`, `npm.cmd run build`. Setelah build, `npm.cmd start` menjalankan preview produksi lokal.

## Konten dan aset

Pemilik mengizinkan dummy pada sesi 25 Oktober 2026: signature bernama ATMAN, serta komposisi/produk ilustratif. Data di `src/lib/products.ts` semuanya berstatus concept. Banner preview, penjelasan notes, noindex, robots disallow, dan sitemap kosong mencegahnya dianggap katalog resmi. Jangan menghapus penanda tersebut sebelum data serta domain produksi disetujui.

Botol adalah model prosedural Three.js buatan lokal: kaca persegi dengan tepi lembut, tutup hitam, leher metalik. Ini konsep kemasan, bukan pemodelan kemasan aktual. Ilustrasi botol fallback dan botanical notes berupa SVG lokal. Tidak ada model/foto pihak ketiga yang dipaketkan. Pencarian model menemukan alternatif [Prop Bottle oleh Quaternius (CC0)](https://poly.pizza/m/uRzqB8lopZ), tetapi file tersebut tidak digunakan; geometri lokal lebih sesuai arah galeri dan tidak membutuhkan unduhan model.

Montserrat disajikan lokal dari paket @fontsource; tidak ada fetch font/texture/CDN saat halaman dibuka. Three.js dan GSAP dimuat saat client aktif. Kontrol putar dan jeda tersedia; preferensi reduced motion dihormati, dan SVG muncul saat WebGL tidak tersedia. Drag desktop tersedia; sentuhan tetap dipakai untuk scroll, tombol panah untuk putar pada ponsel.

Harga, volume, klaim ketahanan, testimoni, kontak, dan tautan pembelian tidak diisi. Tidak ada analytics, backend, database, login, atau checkout. Halaman detail menggunakan data statis; slug tidak dikenal menghasilkan 404.

## Sebelum publikasi resmi

Ganti dummy dengan data dan kemasan yang dikonfirmasi. Lengkapi harga/ukuran, kanal resmi dan pemetaan produk/varian, foto serta izin/alt text. Evaluasi layanan dan privasi aktual, konfirmasi domain/canonical serta metadata berbagi, kemudian ubah robots/sitemap/noindex secara sengaja. Jalankan pemeriksaan browser, aksesibilitas, build, dan tautan nyata. Deployment tidak termasuk pekerjaan saat ini.

## Verifikasi lokal

Build, typecheck, dan satu regression check data konsep lulus. Browser Brave: WebGL, jeda/putar manual, tab notes dengan klik/keyboard, navigasi detail dan kembali diperiksa. Pemeriksaan viewport 1440/768/390 tidak menemukan overflow horizontal. Utama serta tiga detail merespons 200; slug tidak dikenal 404. Robots dan sitemap sesuai preview.

Inspector desain menghasilkan 0 FAIL dan 4 WARN dengan dua pengecualian eksplisit (tanpa empat foto nyata dan CTA yang dideteksi sebagai eyebrow). Ini bukan lulus tanpa pengecualian. Catatan arah desain, penilaian internal, screenshot, dan batasnya tersedia di `.taste-skill/critique.md`. Kegagalan WebGL dan reduced motion memiliki fallback di kode tetapi belum disimulasikan pada runtime. Belum ada uji perangkat fisik atau performa lapangan.

## Arsitektur landing scroll 3D

Landing saat ini memakai komponen JSX di src/components/story: satu Canvas R3F fixed full-screen di belakang section transparan. GSAP mengubah progress 0–1; useFrame menerapkan damping pada satu grup botol dan kamera. Lenis aktif di desktop; mobile memakai scroll native, DPR 1, material lebih ringan, dan tanpa contact shadow. Event mouse berasal dari pembungkus halaman, bukan canvas yang pointer-events:none.

Untuk mengganti geometri placeholder, tempatkan aset berizin di public/models/atman.glb lalu isi BOTTLE_MODEL_URL dalam bottle-model.jsx. Loader menormalisasi tinggi model ke ruang koreografi; belum diuji dengan GLB produk nyata. Halaman detail produk tetap memakai viewer sebelumnya.

Regresi tambahan: tiga tes data/koreografi dan build lulus. .taste-skill/story-checks/results.json mencatat identitas canvas tetap sama di tujuh posisi scroll, mode statis, kehilangan konteks WebGL, prefers-reduced-motion, dan DPR mobile. Inspector terbaru di .taste-skill/story-verified/report.json masih menandai lopsided: pengukuran DOM menganggap sisi yang ditempati botol canvas fixed sebagai ruang kosong. Jangan menyebut inspector ini lulus penuh; screenshot scroll menjadi bukti pendamping. Catatan hasil inspector lama di atas bukan hasil versi landing terbaru.
