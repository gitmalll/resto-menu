# Birthday Dinner Deck (Draft Konsep)

Deck menu untuk makan malam ulang tahun privat di rumah. Satu kartu tampil pada satu waktu, berisi lima kartu: pembuka, tiga course, dan penutup. Dibangun dengan Astro, Tailwind CSS v4, dan TypeScript.

Status: draft konsep. Sebagian nama, deskripsi, alergen, dan foto masih placeholder. Halaman ini tidak memiliki harga, form reservasi, atau kanal pemesanan.

## Design Read

Deck menu dinner privat di rumah dengan suasana ruang makan malam yang tenang, dial ENERGY 1 / RHYTHM 2 / MOTION 2.

## Keputusan desain

- Palet: ink gelap (`#0f0e0c`), ivory hangat (`#f0e9dc`), muted (`#b9ae9c`), dan satu aksen kuningan (`#c9a45c`). Aksen dipakai pada eyebrow, nomor course, garis, progress, dan fokus.
- Tipografi: Cormorant Garamond untuk judul dan nama hidangan, Jost untuk teks isi. Font di-host sendiri lewat Fontsource.
- Layout: satu deck di tengah halaman dengan kartu pembuka, kartu course, dan kartu penutup. Navigasi dan progress berada tepat di bawah kartu, sehingga perpindahan terasa seperti membalik halaman menu.
- Kartu course: foto di atas teks pada mobile, lalu terbagi dua kolom mulai `md`. Foto memakai `object-cover`; slot foto mobile memakai rasio 3:2. Course II menampilkan prompt "Would you prefer creamy or savory?" dengan tombol Creamy dan Savory; memilih opsi mengganti foto, judul, deskripsi, dan alergen dengan crossfade pendek.
- Data: `src/data/menu.json` berisi pembuka, tiga course, dan penutup. Course II punya `options` untuk Creamy Truffle Pasta dan Pan-Seared Ribeye. Jumlah kartu, indikator progress, dan daftar "View all" mengikuti data course; nama Main Course di "View all" mengikuti opsi yang aktif.
- Tanpa harga dan reservasi: halaman ini hanya untuk dibaca, bukan untuk memesan. Tidak ada form, input, atau tautan kontak.
- Gerak (MOTION 2): header, garis, dan deck masuk dengan fade halus; perpindahan kartu memakai crossfade dan animasi tinggi 420ms; opsi Main Course bertukar dengan crossfade panel dan foto sekitar 300ms tanpa mengubah tinggi kartu; dialog muncul dengan fade dan geser 10px. Tidak ada loop atau pantulan.
- Aksesibilitas: navigasi keyboard, tombol dengan `aria-disabled` di ujung deck, toggle pilihan dengan `aria-pressed` dan pengumuman live, progress bar berlabel, fokus yang terlihat, target sentuh minimal 44px, dialog native untuk "View all", dan dukungan `prefers-reduced-motion`.

## Struktur project

```text
public/images/
  onion-rings.jpg
  placeholder-dish.svg
src/
  components/
    ClosingCard.astro
    CourseCard.astro
    DeckOverview.astro
    Footer.astro
    Header.astro
    MenuDeck.astro
    OpeningCard.astro
  data/menu.json
  layouts/BaseLayout.astro
  pages/index.astro
  scripts/course-choice.ts
  scripts/deck.ts
  styles/global.css
  types/menu.ts
```

## Cara kerja deck

- **Previous / Next**: berpindah satu kartu. Di kartu pertama dan terakhir, tombol berhenti bekerja dan ditandai `aria-disabled="true"` agar fokus tidak hilang.
- **Pilihan course** (saat ini Main Course): Creamy dan Savory adalah tombol toggle dengan `aria-pressed`; default-nya Creamy. Memilih opsi mengganti foto, judul, deskripsi, dan alergen tanpa mengubah tinggi kartu, memperbarui label slide, dan mengumumkan pilihan lewat live region. Pilihan bertahan saat pindah kartu dan tercermin di dialog "View all". Tanpa JavaScript, opsi pertama tetap tampil.
- **Keyboard**: `ArrowLeft` dan `ArrowRight` berpindah kartu; `Tab`, `Enter`, dan `Space` menjalankan tombol pilihan. Saat dialog "View all" terbuka, tombol panah tidak menggerakkan deck.
- **Swipe**: geser horizontal dengan mouse atau sentuhan. Ambang geser 48px, gerakan vertikal tetap dipakai untuk menggulir halaman.
- **Progress**: label kartu, nomor `01 / 05`, dan progress bar diperbarui setiap pindah kartu. Pembaca layar mendapat pengumuman lewat live region.
- **View all**: membuka dialog native berisi ringkasan lima kartu. Dialog bisa ditutup dengan tombol Close, `Escape`, atau klik di luar panel. Fokus kembali ke tombol pembuka dialog.
- **Back to start**: kembali ke kartu pembuka dan memindahkan fokus ke kartu tersebut.
- **Reduced motion**: animasi dan transisi dimatikan; perpindahan kartu tetap berfungsi, termasuk swipe.

## Mengubah data menu

Semua konten deck ada di `src/data/menu.json`.

- `opening`: `eyebrow`, `title`, dan `subtitle`. Bila `title` memiliki koma, bagian setelah koma pertama tampil italic; judul saat ini, "Nia's Day.", tidak memiliki koma sehingga tampil utuh.
- `courses[]`: `id`, `course` (angka Romawi), `role`, `name`, `description`, `photo`, dan `photoAlt`. Field opsional: `allergen`, `finishNote`, `choicePrompt`, dan `options`.
- `options[]` (bila ada): setiap item memiliki `label`, `name`, `description`, `allergen`, `photo`, dan `photoAlt`. Course dengan `options` menampilkan `choicePrompt` dan tombol pilihan. Samakan field `name`, `description`, `allergen`, `photo`, dan `photoAlt` di level course dengan opsi pertama agar tampilan awal dan metadata tetap konsisten. `id` course dipakai untuk sinkronisasi teks di dialog "View all", jadi jaga agar tetap unik.
- `closing`: `eyebrow`, `title`, dan `note`.

Deck saat ini menghitung total kartu dari `courses.length + 2`. Menambah atau mengurangi course akan memperbarui jumlah kartu, progress, dan daftar "View all" secara otomatis. Teks yang menyebut jumlah course tetap harus diperbarui manual, misalnya judul pembuka, meta title/description di `src/pages/index.astro`, dan catatan penutup.

## Mengganti foto

1. Simpan foto di `public/images/`.
2. Ganti `photo` pada course terkait, atau pada item `options[]` bila course punya pilihan, menjadi path publik, misalnya `/images/pan-seared-ribeye.jpg`.
3. Perbarui `photoAlt` yang bersesuaian agar menjelaskan isi foto. Untuk course dengan `options`, samakan juga `photo`/`photoAlt` di level course dengan opsi pertama.
4. Gunakan foto beresolusi minimal 1200px. Slot foto memotong gambar dengan `object-cover`, jadi letakkan subjek utama di bagian tengah.

## Placeholder yang harus diganti

- Nama, deskripsi, dan alergen hidangan: contoh, belum diverifikasi. Konfirmasi alergen dari resep dan bahan yang benar-benar dipakai. Alergen Pan-Seared Ribeye masih ditandai "Not yet confirmed."
- Foto hidangan: foto kedua opsi Main Course dan Dessert masih memakai `placeholder-dish.svg`. Appetizer sudah memakai `onion-rings.jpg`; perbarui `photoAlt` agar sesuai dengan foto final.
- Pilihan minuman di kartu penutup: belum ada daftar merek atau menu resmi, baru catatan umum bahwa house pour atau zero-proof opsional.
- Detail acara seperti tanggal, tamu, dan lokasi: tidak ditampilkan di halaman ini.

## Cara menjalankan

Butuh Node.js 22.23.4 atau lebih baru.

```powershell
npm install
npm run dev
```

Perintah lain:

```powershell
npm run check    # astro check
npm run build    # astro check && astro build
npm run preview  # pratinjau hasil build
```

## Status

Draft, belum siap dipublikasikan sampai nama hidangan, deskripsi, alergen (termasuk Pan-Seared Ribeye), dan foto resmi menggantikan placeholder.
