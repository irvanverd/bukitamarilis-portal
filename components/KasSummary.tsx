"use client";

import { useEffect, useState } from "react";
import { getClientCache, saveClientCache } from "@/lib/client-cache";

interface KasData {
  pemasukan: number;
  pengeluaran: number;
  saldo: number;
  periode: string;
  lastupdatetime: string;
  totalWarga: number;
  totalStatusHuni: number;
}

interface KasSummaryProps {
  onOpenNotulen?: () => void;
}

const CACHE_KEY = "kas-summary";

const BULAN_INDEX: Record<string, number> = {
  januari: 1,
  februari: 2,
  maret: 3,
  april: 4,
  mei: 5,
  juni: 6,
  juli: 7,
  agustus: 8,
  september: 9,
  oktober: 10,
  november: 11,
  desember: 12,
};

const isClosedFlag = (val: any): boolean => {
  if (val === true || val === 1) return true;
  const s = String(val ?? "").trim().toUpperCase();
  return ["TRUE", "1", "Y", "YES", "CLOSE", "CLOSED", "V"].includes(s);
};

export default function KasSummary({ onOpenNotulen }: KasSummaryProps) {
  const [kas, setKas] = useState<KasData>({
    pemasukan: 0,
    pengeluaran: 0,
    saldo: 0,
    periode: "-",
    lastupdatetime: "-",
    totalWarga: 0,
    totalStatusHuni: 0,
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadKas = async () => {
      // =====================================================
      // 1. LOCALSTORAGE
      // =====================================================
      const cached = getClientCache<KasData>(CACHE_KEY);

      if (cached?.data) {
        setKas({
          ...cached.data,
          periode: cached.data.periode || "-",
          totalWarga: Number(cached.data.totalWarga ?? 0),
          totalStatusHuni: Number(cached.data.totalStatusHuni ?? 0),
        });
        setLoading(false);
      }

      // =====================================================
      // 2. BACKGROUND REQUEST
      // =====================================================
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => {
          controller.abort();
        }, 10000);

        try {
          const res = await fetch("/api/finance?action=getFinanceData", {
            cache: "no-store",
            signal: controller.signal,
          });

          if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
          }

          const json = await res.json();

          if (!json?.success) {
            throw new Error(json?.message || "Gagal mengambil data keuangan");
          }

          const data = json.data;
          if (!Array.isArray(data)) {
            throw new Error("Data kas bukan array");
          }

          // =====================================================
          // 3. CARI PERIODE flagClose PALING TERAKHIR
          // =====================================================
          const closedItems = data
            .filter((item: any) => isClosedFlag(item.flagClose ?? item.flagclose))
            .sort((a: any, b: any) => {
              const tahunA = Number(a.Tahun ?? a.tahun ?? 0);
              const tahunB = Number(b.Tahun ?? b.tahun ?? 0);
              if (tahunA !== tahunB) return tahunA - tahunB;

              const bulanA =
                BULAN_INDEX[String(a.bulan ?? "").trim().toLowerCase()] || 0;
              const bulanB =
                BULAN_INDEX[String(b.bulan ?? "").trim().toLowerCase()] || 0;
              return bulanA - bulanB;
            });

          const latestClosed =
            closedItems.length > 0 ? closedItems[closedItems.length - 1] : null;

          const periodeLabel = latestClosed
            ? `${String(latestClosed.bulan ?? "").trim()} ${String(
                latestClosed.Tahun ?? latestClosed.tahun ?? ""
              ).trim()}`.trim()
            : "-";

          const result: KasData = {
            pemasukan: Number(latestClosed?.pemasukan ?? 0),
            pengeluaran: Number(latestClosed?.pengeluaran ?? 0),
            saldo: Number(latestClosed?.saldo ?? 0),
            periode: periodeLabel,
            lastupdatetime: json?.timestamp
              ? new Date(json.timestamp).toLocaleString("id-ID", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })
              : "-",
            totalWarga: Number(json?.totalWarga ?? 0),
            totalStatusHuni: Number(json?.totalStatusHuni ?? 0),
          };

          // =====================================================
          // 4. UPDATE STATE & SIMPAN LOCALSTORAGE
          // =====================================================
          setKas(result);
          saveClientCache(CACHE_KEY, result);
        } finally {
          clearTimeout(timeout);
        }
      } catch (error) {
        console.warn("⚠️ KasSummary: server gagal, menggunakan cache", error);
      } finally {
        setLoading(false);
      }
    };

    loadKas();
  }, []);

  return (
    <>
      {/* STATISTIK */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Jumlah Unit"
          value={kas.totalWarga > 0 ? String(kas.totalWarga) : "..."}
          color="bg-blue-50"
          emoji="🏠"
        />
        <StatCard
          title="Jumlah Status Huni"
          value={kas.totalStatusHuni > 0 ? String(kas.totalStatusHuni) : "..."}
          color="bg-green-50"
          emoji="👫"
        />
        <StatCard title="Kegiatan Bulan Ini" value="0" color="bg-yellow-50" emoji="📆" />
        <StatCard
          title="Pengumuman Aktif"
          value="1"
          color="bg-red-50"
          emoji="📢"
          onClick={onOpenNotulen}
          hint="Klik lihat notulen →"
        />
      </section>

      {/* RINGKASAN KAS RT */}
      <section>
        <div className="bg-background rounded-3xl shadow-sm border p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold">Ringkasan Kas RT</h2>
                {kas.periode && kas.periode !== "-" && (
                  <span className="rounded-full bg-emerald-100 text-emerald-700 px-3 py-0.5 text-xs font-semibold">
                    Periode {kas.periode}
                  </span>
                )}
              </div>

              <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
                Last Update : {kas.lastupdatetime}
              </p>
            </div>

            <a href="/transparansi" className="text-green-600 font-medium">
              Lihat Detail →
            </a>
          </div>

          {loading && (
            <div className="text-xs text-slate-400 mb-3">
              Memuat data kas...
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-3">
            <KasCard
              title={`Pemasukan (${kas.periode})`}
              value={kas.pemasukan}
              color="text-green-600"
            />

            <KasCard
              title={`Pengeluaran (${kas.periode})`}
              value={kas.pengeluaran}
              color="text-red-600"
            />

            <KasCard
              title={`Saldo Akhir (${kas.periode})`}
              value={kas.saldo}
              color="text-blue-600"
            />
          </div>
        </div>
      </section>
    </>
  );
}

function StatCard({
  title,
  value,
  color,
  emoji,
  onClick,
  hint,
}: {
  title: string;
  value: string;
  color: string;
  emoji: string;
  onClick?: () => void;
  hint?: string;
}) {
  return (
    <div
      onClick={onClick}
      className={`${color} rounded-xl p-4 shadow-sm ${
        onClick
          ? "cursor-pointer hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99] transition-all"
          : ""
      }`}
    >
      <p className="text-gray-600">{title}</p>
      <h3 className="text-2xl font-semibold text-gray-900 mt-1">{value}</h3>
      <div className="flex items-center justify-between mt-1">
        <span className="text-2xl">{emoji}</span>
        {hint && (
          <span className="text-[11px] font-semibold text-red-700 underline decoration-dotted underline-offset-2">
            {hint}
          </span>
        )}
      </div>
    </div>
  );
}

function KasCard({
  title,
  value,
  color,
}: {
  title: string;
  value: number;
  color: string;
}) {
  return (
    <div className="border rounded-xl p-4 shadow-sm">
      <p className="text-slate-500 dark:text-slate-400">{title}</p>

      <h3 className={`text-2xl font-bold mt-2 ${color}`}>
        Rp {Number(value).toLocaleString("id-ID")}
      </h3>
    </div>
  );
}