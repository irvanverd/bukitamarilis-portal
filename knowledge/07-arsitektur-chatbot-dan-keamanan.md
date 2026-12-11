# Arsitektur Chatbot MyAmarilis dan Kebijakan Akses

## Cakupan
Chatbot MyAmarilis dapat ditempatkan di seluruh halaman website dan melayani:
- Pengunjung publik: informasi portal, kegiatan, pengurus, kontak penting, dan transparansi publik.
- Warga login: layanan personal yang diizinkan, termasuk tagihan IPL dan histori pembayaran milik akun sendiri.

Riwayat percakapan mengikuti sesi (session), sesuai rancangan chatbot.

## Sumber jawaban

| Jenis informasi | Sumber utama | Login |
|---|---|---|
| Profil dan petunjuk portal | Markdown | Tidak |
| Kegiatan warga | Markdown + sumber kegiatan terbaru | Tidak |
| Pengurus | Markdown/halaman resmi | Tidak |
| Kontak penting | Markdown/halaman resmi | Tidak |
| Ringkasan keuangan publik | API keuangan | Tidak |
| Tagihan IPL pribadi | API privat | Wajib |
| Histori pembayaran pribadi | API privat | Wajib |
| Data unit/penghuni | API privat | Wajib dan sesuai otorisasi |

## Pemilihan sumber
- Gunakan Markdown untuk informasi yang relatif statis.
- Gunakan API untuk informasi yang berubah atau bersifat personal.
- API harus mengembalikan metadata waktu pembaruan.
- Jika sumber gagal, chatbot harus mengakui bahwa data belum dapat diambil.

## Alur akses
```text
Pengguna
   |
   v
Chatbot widget di website
   |
   v
Backend chatbot
   |
   +--> Pertanyaan umum --> Markdown Knowledge Base
   |
   +--> Keuangan publik --> Finance API
   |
   +--> Tagihan pribadi --> Validasi login
                                |
                       +--------+--------+
                       |                 |
                    Tidak login       Login valid
                       |                 |
                 Minta login       IPL API privat
                                         |
                                  Jawaban milik warga
```

## Aturan untuk model AI
- Klasifikasikan pertanyaan berdasarkan sumber data yang dibutuhkan.
- Jangan menyimpulkan bahwa pengguna login hanya dari pernyataan pengguna.
- Status login harus berasal dari backend tepercaya.
- Jangan memasukkan token, cookie, password, atau kredensial ke konteks model.
- Jangan mencampur data privat antar sesi.
- Jangan menyajikan angka dari contoh dokumentasi sebagai data nyata.
- Cantumkan periode dan waktu pembaruan saat menjawab data API.

## Implementasi bertahap
1. Simpan dokumen Markdown ini di folder knowledge MCP.
2. Implementasikan Finance API untuk data transparansi publik.
3. Implementasikan sesi server-side untuk Portal Warga.
4. Buat endpoint privat `/api/chatbot/me/...` yang menggunakan sesi tersebut.
5. Hubungkan MCP tools ke endpoint melalui backend server-to-server.
6. Uji akses tanpa login, sesi kedaluwarsa, pergantian akun, dan upaya mengganti ID unit.
7. Uji agar cache dan log tidak membocorkan data antar warga.

## Catatan implementasi MyAmarilis
Jika mekanisme login yang sedang digunakan masih menyimpan `warga_session` di localStorage dan frontend membaca `blok` untuk memanggil API IPL, itu belum cukup sebagai autentikasi server-side untuk chatbot. Backend perlu memvalidasi sesi yang tidak dapat dipalsukan dari sisi browser sebelum membuka data privat.
