# Transparansi Keuangan — Integrasi API

## Tujuan
Informasi keuangan di halaman Transparansi MyAmarilis harus diambil secara langsung melalui API saat pengguna bertanya. Jangan menyimpan saldo, pemasukan, pengeluaran, atau rekap IPL yang berubah-ubah sebagai fakta permanen di Markdown.

Halaman publik: https://www.myamarilis.id/transparansi

Komponen yang ditampilkan pada halaman transparansi mencakup:
- Tren arus keuangan kas.
- Top 5 pengeluaran dan pemasukan.
- Laporan pertanggungjawaban (LPJ).
- Grafik rekap IPL.

## Arsitektur yang disarankan

```text
Chatbot / AI Agent
       |
       v
MCP Tool: get_finance_summary / get_finance_report
       |
       v
Backend API MyAmarilis (server-side)
       |
       v
Sumber data keuangan (mis. Sheet/API internal)
```

AI tidak boleh mengakses database atau Google Sheet secara langsung. MCP tool memanggil endpoint backend yang melakukan validasi, mengambil data, lalu mengembalikan hasil terstruktur.

## Rancangan endpoint (contoh kontrak)

Nama endpoint berikut adalah **usulan desain**, bukan klaim bahwa endpoint tersebut sudah tersedia.

### Ringkasan kas
`GET /api/chatbot/finance/summary?period=2026-12`

Contoh respons:
```json
{
  "ok": true,
  "period": "2026-12",
  "currency": "IDR",
  "opening_balance": 12500000,
  "income": 4200000,
  "expense": 2750000,
  "closing_balance": 13950000,
  "updated_at": "2026-12-11T09:00:00+07:00"
}
```

### Rincian transaksi / LPJ
`GET /api/chatbot/finance/report?period=2026-12&type=expense`

Contoh respons:
```json
{
  "ok": true,
  "period": "2026-12",
  "type": "expense",
  "items": [
    {
      "date": "2026-12-03",
      "description": "Contoh transaksi",
      "amount": 250000,
      "category": "Operasional"
    }
  ],
  "updated_at": "2026-12-11T09:00:00+07:00"
}
```

Gunakan data transaksi sebenarnya dari backend; contoh di atas hanya ilustrasi bentuk JSON.

## MCP tools yang disarankan

### `get_finance_summary`
Input:
- `period` (opsional, format `YYYY-MM` atau rentang yang disepakati).

Output:
- Saldo awal.
- Total pemasukan.
- Total pengeluaran.
- Saldo akhir.
- Waktu pembaruan data.

### `get_finance_report`
Input:
- `period`.
- `type`: `income`, `expense`, atau `all`.
- `limit` (opsional).

Output:
- Daftar transaksi yang memang boleh dipublikasikan.
- Total per kategori bila tersedia.
- Waktu pembaruan data.

## Aturan akses dan keamanan
- Informasi yang ditampilkan pada halaman Transparansi publik dapat disajikan untuk semua pengguna.
- Jangan mengembalikan data rekening, kredensial, identitas pribadi, atau bukti transaksi yang tidak dimaksudkan untuk publik.
- Validasi parameter periode dan batasi jumlah record.
- Simpan kredensial sumber data di environment variable server, bukan di prompt, Markdown, atau frontend.
- Catat log pemanggilan tanpa menyimpan data sensitif yang tidak diperlukan.

## Instruksi AI
1. Panggil tool API untuk pertanyaan saldo/nominal terkini.
2. Sebutkan periode dan `updated_at` pada jawaban.
3. Jika API gagal, jelaskan bahwa data terkini belum dapat diambil; jangan mengganti dengan angka lama.
4. Untuk penjelasan umum mengenai cara membaca laporan, gunakan dokumen ini.
