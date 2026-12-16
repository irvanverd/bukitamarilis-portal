
/**
 * Finance Query Engine untuk MyAmarilis.
 *
 * Fitur:
 * - Pencarian akun berdasarkan NAMA akun.
 * - Pencarian berdasarkan bulan dan tahun.
 * - Total pemasukan dan pengeluaran.
 * - Rincian pemasukan dan pengeluaran.
 * - Pengeluaran rutin dan tidak rutin.
 * - Saldo akhir bulanan.
 * - Ranking Top N pengeluaran terbesar.
 *
 * Penggunaan:
 * const result = buildFinanceQueryResult(financePayload, userMessage);
 * const context = formatFinanceContext(result);
 *
 * Seluruh perhitungan angka dilakukan di TypeScript,
 * bukan oleh AI/Groq.
 */

export type FinanceRow = {
  header?: string;
  group?: string;
  account?: string;
  keterangan?: string;
  [key: string]: unknown;
};

export type KasRow = {
  Tahun?: number | string;
  bulan?: string;
  pemasukan?: number | string;
  pengeluaran?: number | string;
  saldo?: number | string;
  [key: string]: unknown;
};

export type FinanceDashboardPayload = {
  success?: boolean;
  data?: {
    kas?: KasRow[];
    detail?: FinanceRow[];
    summary?: unknown[];
  };
  kas?: KasRow[];
  detail?: FinanceRow[];
};

export type FinanceQueryResult = {
  matched: boolean;
  intent: string;
  question: string;
  month: string | null;
  year: number | null;
  accountName: string | null;
  category: string | null;
  message: string;
  data: Record<string, unknown>;
};

const MONTHS = [
  "januari",
  "februari",
  "maret",
  "april",
  "mei",
  "juni",
  "juli",
  "agustus",
  "september",
  "oktober",
  "november",
  "desember",
];

const MONTH_ALIASES: Record<string, string> = {
  jan: "januari",
  feb: "februari",
  mar: "maret",
  apr: "april",
  jun: "juni",
  jul: "juli",
  agu: "agustus",
  agt: "agustus",
  sep: "september",
  okt: "oktober",
  nov: "november",
  des: "desember",
};

const MONTH_LABELS: Record<string, string> = {
  januari: "Januari",
  februari: "Februari",
  maret: "Maret",
  april: "April",
  mei: "Mei",
  juni: "Juni",
  juli: "Juli",
  agustus: "Agustus",
  september: "September",
  oktober: "Oktober",
  november: "November",
  desember: "Desember",
};

const NUMBER_WORDS: Record<string, number> = {
  satu: 1,
  dua: 2,
  tiga: 3,
  empat: 4,
  lima: 5,
  enam: 6,
  tujuh: 7,
  delapan: 8,
  sembilan: 9,
  sepuluh: 10,
};

function normalize(value: unknown): string {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function numberValue(value: unknown): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value !== "string" || !value.trim()) {
    return 0;
  }

  const parsed = Number(
    value.replace(/[^\d,.-]/g, "").replace(",", "."),
  );

  return Number.isFinite(parsed) ? parsed : 0;
}

function getData(payload: FinanceDashboardPayload) {
  return {
    kas: payload?.data?.kas ?? payload?.kas ?? [],
    detail: payload?.data?.detail ?? payload?.detail ?? [],
  };
}

function detectMonth(question: string): string | null {
  const q = normalize(question);

  for (const month of MONTHS) {
    if (new RegExp(`\\b${month}\\b`).test(q)) {
      return MONTH_LABELS[month];
    }
  }

  for (const [alias, month] of Object.entries(MONTH_ALIASES)) {
    if (new RegExp(`\\b${alias}\\b`).test(q)) {
      return MONTH_LABELS[month];
    }
  }

  return null;
}

function detectYear(
  question: string,
  kas: KasRow[],
): number | null {
  const match = question.match(/\b(20\d{2})\b/);

  if (match) {
    return Number(match[1]);
  }

  const years = [
    ...new Set(
      kas
        .map((row) => Number(row.Tahun))
        .filter(Number.isFinite),
    ),
  ];

  return years.length === 1 ? years[0] : null;
}

function detectCategory(question: string): string | null {
  const q = normalize(question);

  if (/\b(pemasukan|pendapatan|penerimaan)\b/.test(q)) {
    return "PEMASUKAN";
  }

  if (/\b(tidak rutin|non rutin|insidentil|insidental)\b/.test(q)) {
    return "PENGELUARAN TIDAK RUTIN";
  }

  if (/\b(rutin|operasional)\b/.test(q)) {
    return "PENGELUARAN RUTIN";
  }

  if (/\b(pengeluaran|belanja|biaya)\b/.test(q)) {
    return "PENGELUARAN";
  }

  if (/\bsaldo\b/.test(q)) {
    return "SALDO AKHIR";
  }

  return null;
}

/**
 * Mendeteksi pertanyaan keuangan.
 */
export function isFinanceQuestion(question: string): boolean {
  return /\b(kas|ipl|iuran|keuangan|pemasukan|pendapatan|pengeluaran|belanja|biaya|saldo|rutin|akun|tagihan|gaji|token listrik|kebersihan|parit|sapu|potong rumput|pkk|wilayah)\b/i.test(
    question,
  );
}

/**
 * Mendeteksi permintaan Top N pengeluaran.
 *
 * Contoh:
 * - 5 pengeluaran terbesar bulan Agustus
 * - Top 10 pengeluaran September
 * - 3 biaya terbesar bulan Januari
 * - lima pengeluaran terbesar bulan Agustus
 */
function detectTopExpenseLimit(question: string): number | null {
  const q = normalize(question);

  const asksTopExpense =
    /\b(terbesar|tertinggi|paling besar|top|terbanyak)\b/.test(q) &&
    /\b(pengeluaran|belanja|biaya)\b/.test(q);

  if (!asksTopExpense) {
    return null;
  }

  const numericMatch = q.match(
    /\b(\d+)\s+(?:pengeluaran|biaya|belanja)\b/,
  );

  if (numericMatch) {
    return Math.min(Math.max(Number(numericMatch[1]), 1), 20);
  }

  const words = Object.keys(NUMBER_WORDS).join("|");
  const wordMatch = q.match(
    new RegExp(`\\b(${words})\\s+(?:pengeluaran|biaya|belanja)\\b`),
  );

  if (wordMatch) {
    return NUMBER_WORDS[wordMatch[1]];
  }

  return 5;
}

/**
 * Pencarian akun berdasarkan nama akun.
 * Tidak menggunakan kode akun.
 */
function findAccountByName(
  question: string,
  rows: FinanceRow[],
): FinanceRow | null {
  const q = normalize(question);

  const candidates = rows.filter(
    (row) => row.header === "D" && row.keterangan,
  );

  let best: {
    row: FinanceRow;
    score: number;
  } | null = null;

  const ignored = new Set([
    "gaji",
    "petugas",
    "wilayah",
    "biaya",
    "pembayaran",
    "dan",
    "untuk",
  ]);

  for (const row of candidates) {
    const name = normalize(row.keterangan);

    if (!name) continue;

    let score = q.includes(name)
      ? 100 + name.length
      : 0;

    const tokens = name
      .split(" ")
      .filter(
        (token) =>
          token.length >= 4 && !ignored.has(token),
      );

    const hits = tokens.filter((token) =>
      new RegExp(`\\b${token}\\b`).test(q),
    ).length;

    if (tokens.length && hits) {
      score = Math.max(
        score,
        20 + (hits / tokens.length) * 50 + hits * 3,
      );
    }

    if (score > (best?.score ?? 0)) {
      best = { row, score };
    }
  }

  return best && best.score >= 23
    ? best.row
    : null;
}

/**
 * Mengambil nominal berdasarkan kolom bulan.
 */
function amountForMonth(
  row: FinanceRow,
  month: string,
): number {
  return numberValue(row[month]);
}

/**
 * Format nominal Rupiah.
 */
function formatIDR(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

/**
 * Menghitung dan menentukan hasil query keuangan.
 */
export function buildFinanceQueryResult(
  payload: FinanceDashboardPayload,
  question: string,
): FinanceQueryResult {
  const { kas, detail } = getData(payload);

  const month = detectMonth(question);
  const year = detectYear(question, kas);
  const category = detectCategory(question);
  const q = normalize(question);

  const asksDetail =
    /\b(rincian|detail|per akun|komponen|apa saja|daftar)\b/.test(q);

  const asksIncome =
    /\b(pemasukan|pendapatan|penerimaan)\b/.test(q);

  const asksRoutine =
    /\b(rutin|operasional)\b/.test(q) &&
    !/\b(tidak rutin|non rutin)\b/.test(q);

  const asksNonRoutine =
    /\b(tidak rutin|non rutin|insidentil|insidental)\b/.test(q);

  const asksExpense =
    /\b(pengeluaran|belanja|biaya)\b/.test(q);

  const asksBalance = /\bsaldo\b/.test(q);

  const asksAllMonths =
    /\b(setahun|tahunan|semua bulan|tiap bulan|per bulan|12 bulan)\b/.test(
      q,
    );

  // Deteksi permintaan ranking pengeluaran.
  const topExpenseLimit = detectTopExpenseLimit(question);

  if (!isFinanceQuestion(question)) {
    return {
      matched: false,
      intent: "not_finance",
      question,
      month,
      year,
      accountName: null,
      category,
      message: "Bukan pertanyaan keuangan.",
      data: {},
    };
  }

  /**
   * 1. TOP N PENGELUARAN TERBESAR
   *
   * Harus diproses sebelum ringkasan kas bulanan.
   * Jika tidak, pertanyaan Top 5 hanya akan menghasilkan total
   * pengeluaran dari tabel kas.
   */
  if (month && topExpenseLimit !== null) {
    const expenses = detail
      .filter((row) => {
        if (row.header !== "D") {
          return false;
        }

        const group = normalize(row.group);

        return group.includes("pengeluaran");
      })
      .map((row) => ({
        akun: String(row.keterangan ?? ""),
        kelompok: String(row.group ?? ""),
        nilai: amountForMonth(row, month),
      }))
      .filter((row) => row.nilai > 0)
      .sort((a, b) => b.nilai - a.nilai)
      .slice(0, topExpenseLimit)
      .map((row, index) => ({
        peringkat: index + 1,
        ...row,
        nilaiFormat: formatIDR(row.nilai),
      }));

    const totalTopExpenses = expenses.reduce(
      (sum, row) => sum + row.nilai,
      0,
    );

    return {
      matched: true,
      intent: "top_expenses",
      question,
      month,
      year,
      accountName: null,
      category: "PENGELUARAN",
      message:
        expenses.length > 0
          ? `${expenses.length} pengeluaran terbesar bulan ${month}${year ? ` ${year}` : ""} berhasil ditemukan.`
          : `Tidak ditemukan rincian pengeluaran untuk bulan ${month}.`,
      data: {
        bulan: month,
        tahun: year,
        jumlah: expenses.length,
        totalTopExpenses,
        totalTopExpensesFormat: formatIDR(totalTopExpenses),
        pengeluaranTerbesar: expenses,
      },
    };
  }

  /**
   * 2. PENCARIAN AKUN SPESIFIK
   */
  const account = findAccountByName(question, detail);

  if (account) {
    const name = String(account.keterangan);

    const monthly = MONTHS.map((m) => ({
      bulan: MONTH_LABELS[m],
      nilai: amountForMonth(account, MONTH_LABELS[m]),
    }));

    const selected = month
      ? {
          bulan: month,
          nilai: amountForMonth(account, month),
        }
      : null;

    return {
      matched: true,
      intent: selected
        ? "account_month"
        : "account_series",
      question,
      month,
      year,
      accountName: name,
      category: String(account.group ?? ""),
      message: selected
        ? `${name} pada ${month}${year ? ` ${year}` : ""}: ${formatIDR(selected.nilai)}.`
        : `Data bulanan untuk akun ${name} tersedia.`,
      data: {
        akun: name,
        kelompok: account.group ?? null,
        tahun: year,
        ...(selected
          ? {
              bulan: selected.bulan,
              nilai: selected.nilai,
              nilaiFormat: formatIDR(selected.nilai),
            }
          : {}),
        ...(!month || asksAllMonths
          ? { bulanan: monthly }
          : {}),
      },
    };
  }

  /**
   * 3. SALDO AKHIR
   */
  if (asksBalance && month) {
    const balanceRow = detail.find(
      (row) =>
        row.header === "T" &&
        normalize(row.keterangan) === "saldo akhir",
    );

    if (balanceRow) {
      const value = amountForMonth(balanceRow, month);

      return {
        matched: true,
        intent: "balance_month",
        question,
        month,
        year,
        accountName: "SALDO AKHIR",
        category: "SALDO AKHIR",
        message: `Saldo akhir ${month}${year ? ` ${year}` : ""}: ${formatIDR(value)}.`,
        data: {
          bulan: month,
          tahun: year,
          saldoAkhir: value,
          saldoAkhirFormat: formatIDR(value),
        },
      };
    }
  }

  const kasForYear = kas.filter(
    (row) =>
      year == null || Number(row.Tahun) === year,
  );

  /**
   * 4. TOTAL PEMASUKAN / PENGELUARAN BULANAN
   *
   * Jangan jalankan bagian ini untuk pertanyaan Top N.
   */
  if (
    month &&
    topExpenseLimit === null &&
    !asksDetail &&
    !asksRoutine &&
    !asksNonRoutine &&
    (asksIncome || asksExpense)
  ) {
    const kasRow = kasForYear.find(
      (row) => normalize(row.bulan) === normalize(month),
    );

    if (kasRow) {
      const key = asksIncome
        ? "pemasukan"
        : "pengeluaran";

      const value = numberValue(kasRow[key]);

      return {
        matched: true,
        intent: key,
        question,
        month,
        year,
        accountName: null,
        category,
        message: `Total ${key} ${month}${year ? ` ${year}` : ""}: ${formatIDR(value)}.`,
        data: {
          bulan: month,
          tahun: Number(kasRow.Tahun),
          [key]: value,
          nilaiFormat: formatIDR(value),
        },
      };
    }
  }

  /**
   * 5. RINCIAN AKUN PER KATEGORI
   */
  if (
    month &&
    (asksDetail ||
      asksRoutine ||
      asksNonRoutine ||
      asksExpense ||
      asksIncome)
  ) {
    let rows = detail.filter(
      (row) => row.header === "D",
    );

    if (asksIncome) {
      rows = rows.filter((row) =>
        normalize(row.group).includes("pemasukan"),
      );
    } else if (asksRoutine) {
      rows = rows.filter((row) =>
        normalize(row.group).includes("pengeluaran rutin"),
      );
    } else if (asksNonRoutine) {
      rows = rows.filter((row) =>
        normalize(row.group).includes(
          "pengeluaran tidak rutin",
        ),
      );
    } else if (asksExpense) {
      rows = rows.filter((row) =>
        normalize(row.group).includes("pengeluaran"),
      );
    }

    const entries = rows
      .map((row) => ({
        akun: row.keterangan,
        kelompok: row.group,
        nilai: amountForMonth(row, month),
      }))
      .filter((entry) => entry.nilai !== 0);

    const totalRow = detail.find((row) => {
      if (row.header !== "T") {
        return false;
      }

      const group = normalize(row.group);

      if (asksRoutine) {
        return group === "total pengeluaran rutin";
      }

      if (asksNonRoutine) {
        return group.includes("tidak rutin");
      }

      if (asksExpense) {
        return group === "total pengeluaran";
      }

      if (asksIncome) {
        return group === "total pemasukan";
      }

      return false;
    });

    const total = totalRow
      ? amountForMonth(totalRow, month)
      : entries.reduce(
          (sum, entry) => sum + entry.nilai,
          0,
        );

    return {
      matched: true,
      intent: "account_details",
      question,
      month,
      year,
      accountName: null,
      category,
      message: `Rincian ${category ?? "keuangan"} bulan ${month}: ${entries.length} akun. Total ${formatIDR(total)}.`,
      data: {
        bulan: month,
        tahun: year,
        kategori: category,
        jumlahAkun: entries.length,
        total,
        totalFormat: formatIDR(total),
        rincian: entries,
      },
    };
  }

  /**
   * 6. FALLBACK RINGKASAN KAS
   */
  const monthly = kasForYear.map((row) => ({
    tahun: Number(row.Tahun),
    bulan: row.bulan,
    pemasukan: numberValue(row.pemasukan),
    pengeluaran: numberValue(row.pengeluaran),
    saldo: numberValue(row.saldo),
  }));

  return {
    matched: true,
    intent: "dashboard_summary",
    question,
    month,
    year,
    accountName: null,
    category,
    message:
      "Ringkasan tersedia, tetapi akun atau jenis transaksi belum dapat ditentukan dari pertanyaan.",
    data: {
      tahun: year,
      bulanan: monthly,
    },
  };
}

/**
 * Format hasil query menjadi konteks untuk AI/Groq.
 */
export function formatFinanceContext(
  result: FinanceQueryResult,
): string {
  return [
    "DATA KEUANGAN MYAMARILIS (sudah dipilih dan dihitung oleh TypeScript):",
    `Intent: ${result.intent}`,
    `Pertanyaan: ${result.question}`,
    `Ringkasan: ${result.message}`,
    `Data: ${JSON.stringify(result.data)}`,
    "ATURAN JAWABAN:",
    "- Jawab hanya berdasarkan data yang diberikan.",
    "- Jangan mengarang angka atau nama akun.",
    "- Jangan menghitung ulang nominal.",
    "- Untuk intent top_expenses, tampilkan daftar sesuai urutan peringkat.",
    "- Gunakan format Rupiah yang sudah tersedia pada nilaiFormat.",
    "- Jika data tidak memuat jawaban, jelaskan bahwa data belum tersedia.",
  ].join("\n");
}
