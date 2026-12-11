# Cek Tagihan Warga — API Privat dengan Login

## Tujuan
Pertanyaan tentang tagihan IPL, histori pembayaran, dan informasi unit hanya boleh dijawab untuk warga yang sudah login dan identitasnya telah diverifikasi oleh backend.

## Prinsip wajib
**Jangan percaya `blok`, `blokid`, nama, nomor HP, atau identitas lain yang dikirim langsung oleh browser/LLM sebagai bukti autentikasi.** Backend harus memperoleh identitas warga dari sesi login yang sah, kemudian menentukan unit/blok yang boleh diakses berdasarkan sesi tersebut.

## Arsitektur yang disarankan

```text
Browser MyAmarilis (warga login)
       |
       | Secure, HttpOnly session cookie
       v
Chatbot API / Backend MyAmarilis
       |
       | validasi session + authorization
       v
MCP tool / service internal
       |
       v
IPL API / sumber data tagihan
```

Untuk chatbot WhatsApp, gunakan mekanisme verifikasi identitas yang terpisah (misalnya nomor WhatsApp yang sudah ditautkan dan OTP). Jangan menganggap anggota grup WhatsApp otomatis berhak melihat tagihan.

## Rancangan endpoint (contoh kontrak)

Endpoint di bawah adalah **usulan**, perlu disesuaikan dengan backend aplikasi yang benar-benar digunakan.

### Tagihan aktif
`GET /api/chatbot/me/ipl`

### Histori pembayaran
`GET /api/chatbot/me/ipl/history?limit=12`

### Detail periode tertentu
`GET /api/chatbot/me/ipl/2026-12`

Semua endpoint privat harus:
- Membutuhkan sesi login yang valid.
- Mengambil identitas warga dari session cookie/token yang diverifikasi server.
- Menentukan blok/unit di server dari identitas tersebut.
- Mengabaikan atau menolak `blokid` yang dikirim oleh klien sebagai dasar otorisasi.
- Mengembalikan hanya data milik akun yang sedang login.

Contoh respons tagihan:
```json
{
  "ok": true,
  "resident": {
    "display_name": "Nama Tampilan"
  },
  "unit": {
    "label": "A-01"
  },
  "bills": [
    {
      "period": "2026-12",
      "amount": 250000,
      "status": "UNPAID",
      "due_date": "2026-12-20"
    }
  ],
  "updated_at": "2026-12-11T09:00:00+07:00"
}
```

Respons di atas hanya contoh struktur; gunakan skema dan status aktual dari sistem IPL.

## Rekomendasi sesi login
Jika aplikasi saat ini menyimpan objek `warga_session` di `localStorage`, jangan gunakan objek itu sebagai bukti autentikasi pada server. Isi localStorage dapat diubah oleh pengguna melalui browser.

Pola yang lebih aman:
1. Setelah verifikasi login berhasil, backend membuat session ID acak yang sulit ditebak.
2. Backend menyimpan session ID beserta identitas akun dan masa berlaku di penyimpanan server (database/Redis atau penyimpanan sesi yang sesuai).
3. Browser menerima cookie dengan atribut `HttpOnly`, `Secure`, dan `SameSite` yang sesuai.
4. Setiap request chatbot mengirim cookie secara otomatis ke domain yang sama.
5. Backend memvalidasi sesi, masa berlaku, status akun, dan hak akses.
6. Logout mencabut sesi di server dan menghapus cookie.

Jangan menyimpan password, token API rahasia, atau session credential dalam Markdown maupun prompt AI.

## MCP tools yang disarankan

### `get_my_ipl_bills`
Tanpa parameter identitas warga. Tool mengambil konteks autentikasi dari backend tepercaya, bukan dari input model.

### `get_my_ipl_history`
Input opsional: `limit` dan filter periode. Identitas warga tetap berasal dari sesi tepercaya.

### Konteks autentikasi
Pola yang paling aman untuk chatbot web adalah:
- Frontend memanggil backend chatbot pada origin yang sama.
- Backend memvalidasi cookie dan membuat konteks pengguna terverifikasi.
- Backend memanggil service/MCP privat dengan identitas internal yang ditandatangani atau melalui kanal server-to-server.
- MCP tool tidak menerima `blokid` bebas dari model sebagai otorisasi.

Jika implementasi MCP berjalan terpisah, gunakan token internal berumur pendek yang ditandatangani backend dan audience/scope terbatas. Jangan meneruskan cookie browser mentah ke model atau log.

## Alur percakapan chatbot
1. Pengguna bertanya: “Berapa tagihan IPL saya?”
2. Backend memeriksa sesi login.
3. Jika belum login: chatbot meminta pengguna login melalui halaman MyAmarilis.
4. Jika sudah login: backend memanggil `get_my_ipl_bills`.
5. Chatbot menjawab hanya berdasarkan hasil API dan menyertakan periode/status serta waktu pembaruan.
6. Jika API tidak menemukan tagihan, chatbot menyampaikan hasil tersebut tanpa membuat nominal sendiri.

## Proteksi tambahan
- Terapkan authorization pada setiap request, bukan hanya saat widget dibuka.
- Cegah IDOR: pengguna tidak boleh mengganti parameter unit untuk membaca tagihan orang lain.
- Terapkan rate limit, CSRF protection untuk pola cookie yang memerlukannya, validasi input, dan audit log.
- Minimalkan data pribadi pada respons ke model; cukup nama tampilan/unit seperlunya.
- Jangan tampilkan histori lengkap jika pengguna hanya meminta tagihan bulan berjalan.
- Pastikan cache tidak membagikan respons privat antar pengguna (`Cache-Control: no-store` untuk data privat).

## Instruksi AI
- Jika status autentikasi tidak tersedia/invalid, jangan panggil API privat.
- Jangan meminta pengguna mengetik nomor blok atau nama sebagai pengganti login.
- Jangan pernah menjawab tagihan warga lain.
- Jangan mengarang nominal, status, tanggal jatuh tempo, atau histori.
- Jika tool privat tidak tersedia, arahkan pengguna ke Portal Warga setelah login.
