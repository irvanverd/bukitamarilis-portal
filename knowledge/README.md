# MyAmarilis — Knowledge Base MCP

Paket knowledge base Markdown untuk chatbot/AI Agent MyAmarilis.

## Isi paket
- `01-profil-myamarilis.md` — profil dan fungsi portal.
- `02-kegiatan-warga.md` — informasi kegiatan/komunitas yang bersifat publik.
- `03-pengurus-rt.md` — struktur pengurus (template untuk data nama/jabatan yang perlu disalin dan diverifikasi dari halaman resmi).
- `04-kontak-penting.md` — panduan direktori kontak penting; nomor harus disinkronkan dari halaman resmi.
- `05-transparansi-keuangan-api.md` — metode mengambil data keuangan secara langsung melalui API.
- `06-tagihan-warga-api-login.md` — metode cek tagihan IPL melalui API khusus pengguna yang sudah login.
- `07-arsitektur-chatbot-dan-keamanan.md` — aturan akses, autentikasi, dan perilaku chatbot.

## Prinsip sumber data
1. Markdown menyimpan informasi relatif statis: profil, petunjuk layanan, kegiatan, pengurus, dan penjelasan umum.
2. Data keuangan dan tagihan warga **tidak disimpan sebagai angka statis di Markdown**. Chatbot harus memanggil API saat diperlukan agar data selalu terbaru.
3. Data tagihan/unit hanya boleh diakses setelah identitas pengguna diverifikasi di sisi server.
4. Jangan memasukkan NIK, nomor HP pribadi, alamat rinci, histori IPL, atau data penghuni ke knowledge base publik.

## Catatan verifikasi
Konten yang diketahui dari halaman publik website ditulis sebagai ringkasan. Nama pengurus, nomor telepon, rincian agenda, dan informasi yang dapat berubah perlu disalin/ditinjau ulang dari halaman resmi sebelum dipakai produksi.

Website: https://www.myamarilis.id/
