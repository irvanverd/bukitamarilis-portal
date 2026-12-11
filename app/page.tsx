"use client";

import { useState } from "react";
import Link from "next/link";
import { X, FileText, CheckCircle2, ExternalLink } from "lucide-react";
import KasSummary from "@/components/KasSummary";

export default function HomePage() {
  const [pdfNotulen, setPdfNotulen] = useState<{ title: string; url: string } | null>(null);

  // Gunakan path file di folder /public/... ATAU link Google Drive .../preview
  //const NOTULEN_URL = "/notulen/Notulensi-Rapat-Warga-29-Nov-2026.pdf";
  // Contoh jika dari Google Drive:
   const NOTULEN_URL = "https://drive.google.com/file/d/1USE9PhNGdRX-PbA7es57WcVYdjq_RWlb/preview";

  return (
    <div className="space-y-6">
      {/* HERO DENGAN BACKGROUND IMAGE */}
      <section
        className="relative rounded-2xl bg-cover bg-center p-5 md:p-6 text-white shadow-md overflow-hidden bg-[url('/Logo-Banner.png')]"
      >
        <div className="absolute inset-0 bg-black/40 z-0" />
        <div className="relative max-w-3xl z-10">
          <h1 className="text-xl md:text-3xl font-bold mb-2 tracking-tight">
            Portal Warga RT 07/XIV Bukit Amarilis
          </h1>
          <p className="text-xs text-slate-100">
            Transparansi, Informasi, dan Komunikasi Warga dalam satu portal.
          </p>
        </div>
      </section>

      {/* STATISTIK + KAS RT */}
      <KasSummary />

      {/* MENU CEPAT */}
      <section>
        <h2 className="text-2xl font-bold mb-3">Menu Utama</h2>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          <MenuCard
            title="Portal Warga"
            desc="Tagihan IPL, Info Unit dan Pelayanan Warga"
            href="/portal-warga"
            emoji="🏠"
          />
          <MenuCard title="Transparansi" desc="Laporan keuangan RT" href="/transparansi" emoji="📊" />
          <MenuCard title="Kegiatan" desc="Agenda dan dokumentasi" href="/kegiatan" emoji="🎉" />
          <MenuCard title="Pengurus" desc="Susunan pengurus RT" href="/pengurus" emoji="👨🏻‍🎓" />
          <MenuCard
            title="Nomor Telepon Penting"
            desc="Kontak darurat dan layanan penting"
            href="/nomor-telepon-penting"
            emoji="☎️"
          />
          <MenuCard
            title="CCTV Cluster 🚫"
            desc="CCTV area Cluster (belum tersedia)"
            href="/cctv"
            emoji="📹"
          />
        </div>
      </section>

      {/* BERITA & JADWAL */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="bg-background rounded-3xl border shadow-sm p-6">
          <h2 className="text-xl font-bold mb-4">Informasi Terbaru</h2>

          <div className="space-y-4">
            <NewsItem title="Kerja Bakti Menyambut HUT RI" date="27 Juni 2026" />
            <NewsItem title="Perbaikan dan Peremajaan Sarpras Lapangan Multifungsi" date="27 Juni 2026" />
          </div>
        </div>

        <div className="bg-background rounded-3xl border shadow-sm p-6">
          <h2 className="text-xl font-bold mb-4">Agenda Mendatang</h2>

          <div className="space-y-4">
            <AgendaItem
              date="29 Nov 2026"
              title="Rapat Warga"
              status="Selesai"
              onOpenNotulen={() =>
                setPdfNotulen({
                  title: "Notulensi Rapat Warga — 29 November 2026",
                  url: NOTULEN_URL,
                })
              }
            />
          </div>
        </div>
      </section>

      {/* POP-UP PDF VIEWER NOTULEN RAPAT */}
      {pdfNotulen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-5"
          onClick={() => setPdfNotulen(null)}
        >
          <div
            className="w-full max-w-4xl h-[85vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Modal */}
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText size={18} className="text-blue-600 shrink-0" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                  {pdfNotulen.title}
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={pdfNotulen.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  <ExternalLink size={13} />
                  <span className="hidden sm:inline">Buka Tab Baru</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPdfNotulen(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 transition"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Frame PDF */}
            <iframe
              src={pdfNotulen.url}
              title={pdfNotulen.title}
              className="w-full flex-1 border-0 bg-slate-100"
            />
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== SUB-COMPONENTS ====================

function MenuCard({ title, desc, href, emoji }: { title: string; desc: string; href: string; emoji: string }) {
  return (
    <Link href={href} className="bg-background border rounded-3xl p-6 hover:shadow-lg transition block">
      <div className="text-2xl mb-3">{emoji}</div>
      <h3 className="font-bold text-base font-semibold">{title}</h3>
      <p className="text-slate-500 dark:text-slate-400 mt-1">{desc}</p>
    </Link>
  );
}

function NewsItem({ title, date }: { title: string; date: string }) {
  return (
    <div className="border-b pb-3 last:border-0 last:pb-0">
      <h3 className="font-semibold">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400">{date}</p>
    </div>
  );
}

function AgendaItem({
  date,
  title,
  status,
  onOpenNotulen,
}: {
  date: string;
  title: string;
  status?: string;
  onOpenNotulen?: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3 last:border-0 last:pb-0">
      <div className="flex items-center gap-3.5">
        <div className="bg-green-100 text-green-700 rounded-xl px-3 py-2 font-semibold min-w-[75px] text-center text-xs sm:text-sm">
          {date}
        </div>
        <div className="flex items-center gap-2">
          <span className="font-semibold text-gray-800 dark:text-slate-100">{title}</span>
          {status && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-700 px-2.5 py-0.5 text-[11px] font-bold">
              <CheckCircle2 size={11} />
              {status}
            </span>
          )}
        </div>
      </div>

      {onOpenNotulen && (
        <button
          type="button"
          onClick={onOpenNotulen}
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 px-3 py-1.5 text-xs font-semibold transition cursor-pointer"
        >
          <FileText size={13} />
          Lihat Notulen Rapat
        </button>
        
      )}
    </div>
  );
}