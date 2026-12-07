"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Search,
  Eye,
  Edit2,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  ArrowDownLeft,
  XCircle,
  RefreshCw,
  X,
  Save,
  ChevronDown,
  ChevronRight,
  Layers,
} from "lucide-react";

export interface KeuanganItem {
  rowIndex: number;
  TransId?: string;
  Blok?: string;
  Nama?: string;
  Category?: string; // "IPL", "NON-IPL", "OUT"
  Account?: string;
  AccountName?: string;
  Tanggal?: string;
  CaraBayar?: string;
  Korwil?: string;
  Amount?: number;
  Status?: "C" | "O" | "R" | "X" | string;
  ReconcileDate?: string;
  Keterangan?: string;
  Lampiran?: string;
  InvoiceNo?: string;
  [key: string]: any;
}

interface GroupedKeuanganRow {
  groupKey: string;
  isGrouped: boolean;
  items: KeuanganItem[];
  Tanggal: string;
  Blok: string;
  Nama: string;
  Account: string;
  AccountName: string;
  Category: string;
  CaraBayar: string;
  Korwil: string;
  totalAmount: number;
  statuses: string[];
}

const NAMA_BULAN = [
  { value: "01", label: "Januari" },
  { value: "02", label: "Februari" },
  { value: "03", label: "Maret" },
  { value: "04", label: "April" },
  { value: "05", label: "Mei" },
  { value: "06", label: "Juni" },
  { value: "07", label: "Juli" },
  { value: "08", label: "Agustus" },
  { value: "09", label: "September" },
  { value: "10", label: "Oktober" },
  { value: "11", label: "November" },
  { value: "12", label: "Desember" },
];

const STATUS_CONFIG: Record<string, { label: string; badge: string; icon: any }> = {
  C: {
    label: "Reconcile",
    badge: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400",
    icon: CheckCircle2,
  },
  O: {
    label: "Open",
    badge: "bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400",
    icon: Clock,
  },
  R: {
    label: "Release",
    badge: "bg-sky-500/10 text-sky-600 border-sky-500/20 dark:text-sky-400",
    icon: RefreshCw,
  },
  X: {
    label: "Cancel",
    badge: "bg-rose-500/10 text-rose-600 border-rose-500/20 dark:text-rose-400",
    icon: XCircle,
  },
};

const formatRupiah = (val: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(val || 0);
};

const getDirectDriveImageUrl = (url?: string): string => {
  if (!url) return "";
  const cleanUrl = url.trim();
  if (!cleanUrl || cleanUrl === "-") return "";

  if (cleanUrl.startsWith("data:image")) return cleanUrl;

  const fileIdMatch =
    cleanUrl.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    cleanUrl.match(/[?&]id=([a-zA-Z0-9_-]+)/);

  if (fileIdMatch && fileIdMatch[1]) {
    return `https://drive.google.com/thumbnail?id=${fileIdMatch[1]}&sz=w1000`;
  }

  return cleanUrl;
};

const formatDateDisplay = (dateStr?: string) => {
  if (!dateStr) return "-";

  const parts = dateStr.split("T")[0].split("-");
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const dateObj = new Date(year, month, day);

    if (!isNaN(dateObj.getTime())) {
      return new Intl.DateTimeFormat("id-ID", {
        day: "2-digit",
        month: "short",
        year: "2-digit",
      }).format(dateObj);
    }
  }

  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
  }).format(d);
};

const toIsoDateInput = (dateStr?: string) => {
  if (!dateStr) return "";
  const clean = String(dateStr).split("T")[0].trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean;

  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

const getFirstDayOfMonthIsoString = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}-01`;
};

interface KeuanganBrowserProps {
  forcedKorwil?: string;
  allowedTabMode?: "ALL" | "IN_ONLY" | "OUT_ONLY";
  userRole?: string;
}

export default function KeuanganBrowser({
  forcedKorwil,
  allowedTabMode = "ALL",
  userRole,
}: KeuanganBrowserProps) {
  const [data, setData] = useState<KeuanganItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<"IN" | "OUT">(
    allowedTabMode === "OUT_ONLY" ? "OUT" : "IN"
  );

  const [sessionRole, setSessionRole] = useState<string>(userRole || "");

  useEffect(() => {
    if (userRole) {
      setSessionRole(userRole);
      return;
    }
    try {
      const raw = localStorage.getItem("admin_session");
      if (raw) {
        const parsed = JSON.parse(raw);
        setSessionRole(String(parsed?.role || ""));
      }
    } catch (e) {
      console.error("Gagal membaca role dari session:", e);
    }
  }, [userRole]);

  const canReconcile = useMemo(() => {
    const r = (sessionRole || "").trim().toUpperCase();
    return r === "ADMIN" || r === "BEND-IN";
  }, [sessionRole]);

  const now = new Date();
  const currentMonthStr = String(now.getMonth() + 1).padStart(2, "0");
  const currentYearStr = String(now.getFullYear());

  const [filterBulan, setFilterBulan] = useState<string>(currentMonthStr);
  const [filterTahun, setFilterTahun] = useState<string>(currentYearStr);

  // Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTanggal, setFilterTanggal] = useState<string>(getFirstDayOfMonthIsoString());
  const [filterKorwil, setFilterKorwil] = useState<string>(forcedKorwil || "");
  const [filterCaraBayar, setFilterCaraBayar] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterAccountName, setFilterAccountName] = useState("");

  // Checkbox Group by TanggalBayar & Blok Rumah + State Expandable Rows
  const [groupByTanggalBayar, setGroupByTanggalBayar] = useState<boolean>(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  const toggleExpandGroup = (groupKey: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [groupKey]: !prev[groupKey],
    }));
  };

  // Modal Detail & Editing States
  const [selectedItem, setSelectedItem] = useState<KeuanganItem | null>(null);
  const [updatingRow, setUpdatingRow] = useState<number | null>(null);
  const [cancelingRow, setCancelingRow] = useState<boolean>(false);

  // State khusus Form Edit (Tanggal Bayar, Lampiran Lookup File, Keterangan)
  const [isEditingModal, setIsEditingModal] = useState<boolean>(false);
  const [savingEdit, setSavingEdit] = useState<boolean>(false);
  const [editTanggal, setEditTanggal] = useState<string>("");
  const [editLampiran, setEditLampiran] = useState<string>("");
  const [editKeterangan, setEditKeterangan] = useState<string>("");
  const [editFile, setEditFile] = useState<File | null>(null);
  const [editFilePreview, setEditFilePreview] = useState<string>("");

  const openDetailModal = (item: KeuanganItem, startInEditMode = false) => {
    const st = (item.Status || "").trim().toUpperCase();
    const canEdit = st !== "C" && st !== "X";

    setSelectedItem(item);
    setEditTanggal(toIsoDateInput(item.Tanggal));
    setEditLampiran(item.Lampiran && item.Lampiran !== "-" ? String(item.Lampiran) : "");
    setEditKeterangan(item.Keterangan ? String(item.Keterangan) : "");
    setEditFile(null);
    setEditFilePreview("");
    setIsEditingModal(startInEditMode && canEdit);
  };

  const closeDetailModal = () => {
    if (savingEdit || cancelingRow) return;
    setSelectedItem(null);
    setIsEditingModal(false);
    setEditFile(null);
    setEditFilePreview("");
  };

  const handleLampiranFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("Ukuran file maksimal 5 MB.");
      e.target.value = "";
      return;
    }

    setEditFile(file);

    const reader = new FileReader();
    reader.onload = () => {
      setEditFilePreview(String(reader.result || ""));
    };
    reader.readAsDataURL(file);
  };

  // Fetch Data dari API Next.js / Apps Script
  const fetchData = async (bulanParam?: string, tahunParam?: string) => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        action: "getKeuanganList",
      });

      if (bulanParam) {
        params.set("bulan", String(parseInt(bulanParam, 10)));
      }
      if (tahunParam) {
        params.set("tahun", tahunParam);
      }

      const res = await fetch(`/api/finance?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setData(json.data);
      } else {
        setData([]);
      }
    } catch (err) {
      console.error("Gagal memuat list keuangan:", err);
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(filterBulan, filterTahun);
  }, [filterBulan, filterTahun]);

  useEffect(() => {
    if (forcedKorwil) {
      setFilterKorwil(forcedKorwil);
    }
  }, [forcedKorwil]);

  useEffect(() => {
    if (allowedTabMode === "IN_ONLY") {
      setActiveTab("IN");
    } else if (allowedTabMode === "OUT_ONLY") {
      setActiveTab("OUT");
    }
  }, [allowedTabMode]);

  const filteredData = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const effectiveTab =
      allowedTabMode === "IN_ONLY"
        ? "IN"
        : allowedTabMode === "OUT_ONLY"
        ? "OUT"
        : activeTab;

    const effectiveKorwil = (forcedKorwil || filterKorwil || "").trim().toLowerCase();

    return data
      .filter((item) => {
        if (q) {
          const searchableText = [
            item.Blok,
            item.BlokID,
            item.Nama,
            item.NamaWarga,
            item.Keterangan,
            item.TransId,
            item.InvoiceNo,
            item.AccountName,
            item.Korwil,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

          if (!searchableText.includes(q)) {
            return false;
          }
        }

        const cat = (item.Category || item.Kategori || "").trim().toUpperCase();
        const isOut = cat === "OUT" || cat === "PENGELUARAN" || cat === "KELUAR";

        if (effectiveTab === "IN" && isOut) return false;
        if (effectiveTab === "OUT" && !isOut) return false;

        if (effectiveKorwil) {
          const itemKorwil = (item.Korwil || "").trim().toLowerCase();
          if (!itemKorwil) return false;

          const isKorwilMatch =
            itemKorwil === effectiveKorwil ||
            itemKorwil.includes(effectiveKorwil) ||
            effectiveKorwil.includes(itemKorwil);

          if (!isKorwilMatch) return false;
        }

        if (filterBulan) {
          const itemBulan = item.Bulan
            ? String(parseInt(String(item.Bulan), 10))
            : item.Tanggal
            ? String(parseInt(String(item.Tanggal).split("-")[1] || "0", 10))
            : "";
          if (itemBulan && itemBulan !== String(parseInt(filterBulan, 10))) {
            return false;
          }
        }

        if (filterTahun) {
          const itemTahun = item.Tahun
            ? String(item.Tahun).trim()
            : item.Tanggal
            ? String(item.Tanggal).split("-")[0]
            : "";
          if (itemTahun && itemTahun !== String(filterTahun).trim()) {
            return false;
          }
        }

        if (filterCaraBayar) {
          const metode = (item.CaraBayar || item.Metode || "").trim().toLowerCase();
          if (metode !== filterCaraBayar.trim().toLowerCase()) return false;
        }

        if (filterAccountName) {
          const itemAccName = String(item.AccountName || item.Account || "").trim().toLowerCase();
          if (itemAccName !== filterAccountName.trim().toLowerCase()) {
            return false;
          }
        }

        if (filterStatus) {
          const st = (item.Status || "").trim().toLowerCase();
          if (st !== filterStatus.trim().toLowerCase()) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const dateA = new Date(a.Tanggal || 0).getTime();
        const dateB = new Date(b.Tanggal || 0).getTime();
        return dateB - dateA;
      });
  }, [
    data,
    activeTab,
    allowedTabMode,
    forcedKorwil,
    filterKorwil,
    filterBulan,
    filterTahun,
    filterCaraBayar,
    filterStatus,
    filterAccountName,
    searchQuery,
  ]);

  // Grouping berdasarkan Blok Rumah dan Tanggal Bayar saat checkbox aktif
  const groupedDisplayData = useMemo<GroupedKeuanganRow[]>(() => {
    if (!groupByTanggalBayar) return [];

    const map = new Map<string, GroupedKeuanganRow>();

    filteredData.forEach((item, idx) => {
      const normTanggal = toIsoDateInput(item.Tanggal) || String(item.Tanggal || "").trim();
      const normBlok = String(item.Blok || item.BlokID || "UMUM").trim().toUpperCase();

      const hasValidKey = Boolean(normTanggal) || (normBlok && normBlok !== "UMUM");
      const groupKey = hasValidKey
        ? `${normTanggal || "-"}__${normBlok}`
        : `SINGLE-${item.rowIndex || idx}`;

      const statusUpper = String(item.Status || "").trim().toUpperCase();
      const nominal = statusUpper === "X" ? 0 : Number(item.Amount ?? item.Nominal ?? 0) || 0;

      if (!map.has(groupKey)) {
        map.set(groupKey, {
          groupKey,
          isGrouped: false,
          items: [item],
          Tanggal: item.Tanggal || "-",
          Blok: String(item.Blok || item.BlokID || "UMUM"),
          Nama: String(item.Nama || item.NamaWarga || "-"),
          Account: String(item.Account || item.account || "-"),
          AccountName: String(item.AccountName || item.accname || "-"),
          Category: String(item.Category || item.Kategori || "-"),
          CaraBayar: String(item.CaraBayar || item.Metode || "-"),
          Korwil: String(item.Korwil || ""),
          totalAmount: nominal,
          statuses: statusUpper ? [statusUpper] : [],
        });
      } else {
        const existing = map.get(groupKey)!;
        existing.items.push(item);
        existing.isGrouped = existing.items.length > 1;
        existing.totalAmount += nominal;

        if (
          (existing.Nama === "-" || !existing.Nama) &&
          (item.Nama || item.NamaWarga)
        ) {
          existing.Nama = String(item.Nama || item.NamaWarga);
        }

        if (statusUpper && !existing.statuses.includes(statusUpper)) {
          existing.statuses.push(statusUpper);
        }
      }
    });

    return Array.from(map.values());
  }, [filteredData, groupByTanggalBayar]);

  const totalFilteredAmount = useMemo(() => {
    return filteredData.reduce((acc, item) => {
      const status = String(item.Status || "").trim().toUpperCase();
      if (status === "X") return acc;
      const nominal = Number(item.Amount ?? item.Nominal ?? 0) || 0;
      return acc + nominal;
    }, 0);
  }, [filteredData]);

  const options = useMemo(() => {
    const korwilSet = new Set<string>();
    const caraBayarSet = new Set<string>();
    const accountNameSet = new Set<string>();

    data.forEach((d) => {
      if (d.Korwil) korwilSet.add(d.Korwil);
      if (d.CaraBayar) caraBayarSet.add(d.CaraBayar);
      if (d.AccountName) accountNameSet.add(d.AccountName);
    });

    return {
      korwils: Array.from(korwilSet),
      caraBayars: Array.from(caraBayarSet),
      accountNames: Array.from(accountNameSet),
    };
  }, [data]);

  const availableYears = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const yearSet = new Set<string>([
      String(currentYear),
      String(currentYear - 1),
      "2025",
      "2026",
      "2027",
      "2028",
    ]);

    data.forEach((d) => {
      if (d.Tanggal) {
        const y = d.Tanggal.split("T")[0].split("-")[0];
        if (y && y.length === 4) yearSet.add(y);
      }
    });

    return Array.from(yearSet).sort((a, b) => Number(b) - Number(a));
  }, [data]);

  // Update Reconcile Date
  const handleUpdateReconcileDate = async (rowIndex: number, newDate: string) => {
    if (!canReconcile) {
      alert("Akses ditolak: Hanya ADMIN atau BEND-IN yang dapat mengubah Reconcile Date.");
      return;
    }

    try {
      setUpdatingRow(rowIndex);
      const newStatus = newDate ? "C" : "R";

      const res = await fetch("/api/ipl", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "updateReconcileDate",
          rowIndex,
          reconcileDate: newDate,
          status: newStatus,
        }),
      });

      const resJson = await res.json();
      if (resJson.success) {
        setData((prev) =>
          prev.map((row) =>
            row.rowIndex === rowIndex
              ? { ...row, ReconcileDate: newDate, Status: newStatus }
              : row
          )
        );

        setSelectedItem((prev) =>
          prev && prev.rowIndex === rowIndex
            ? { ...prev, ReconcileDate: newDate, Status: newStatus }
            : prev
        );
        if (newStatus === "C") {
          setIsEditingModal(false);
        }
      } else {
        alert("Gagal update rekonsiliasi: " + resJson.message);
      }
    } catch (err: any) {
      alert("Error update reconcile: " + err.message);
    } finally {
      setUpdatingRow(null);
    }
  };

  // Simpan Perubahan Edit (Tanggal Bayar, Lampiran File, Keterangan)
  const handleSaveEditTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;

    const currentStatus = (selectedItem.Status || "").trim().toUpperCase();
    if (currentStatus === "C" || currentStatus === "X") {
      alert("Transaksi berstatus Reconcile (C) atau Cancel (X) tidak dapat diubah.");
      return;
    }

    try {
      setSavingEdit(true);
      const res = await fetch("/api/ipl", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "updateKeuanganItem",
          rowIndex: selectedItem.rowIndex,
          tanggal: editTanggal,
          lampiran: editLampiran.trim(),
          lampiranBase64: editFile ? editFilePreview : undefined,
          lampiranFileName: editFile
            ? `${selectedItem.Blok || "TX"}_${editTanggal}_${editFile.name}`
            : undefined,
          lampiranMimeType: editFile ? editFile.type : undefined,
          keterangan: editKeterangan.trim(),
        }),
      });

      const resJson = await res.json();
      if (resJson.success) {
        const updatedLampiran = resJson.lampiranUrl || editLampiran.trim();
        const updatedFields = {
          Tanggal: editTanggal || selectedItem.Tanggal,
          Lampiran: updatedLampiran,
          Keterangan: editKeterangan.trim(),
        };

        setData((prev) =>
          prev.map((row) =>
            row.rowIndex === selectedItem.rowIndex ? { ...row, ...updatedFields } : row
          )
        );

        setSelectedItem((prev) => (prev ? { ...prev, ...updatedFields } : null));
        setEditFile(null);
        setEditFilePreview("");
        setIsEditingModal(false);
      } else {
        alert("Gagal menyimpan perubahan: " + (resJson.message || "Unknown error"));
      }
    } catch (err: any) {
      alert("Error saat menyimpan perubahan: " + err.message);
    } finally {
      setSavingEdit(false);
    }
  };

  // Cancel Transaksi -> Ubah Status menjadi "X"
  const handleCancelTransaction = async (item: KeuanganItem) => {
    const currentStatus = (item.Status || "").trim().toUpperCase();
    if (currentStatus === "C") {
      alert("Transaksi berstatus Reconcile (C) tidak dapat dibatalkan.");
      return;
    }

    const confirmed = window.confirm(
      `Apakah Anda yakin ingin membatalkan transaksi ini?`
    );
    if (!confirmed) return;

    try {
      setCancelingRow(true);
      const res = await fetch("/api/ipl", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "cancelKeuanganItem",
          rowIndex: item.rowIndex,
        }),
      });

      const resJson = await res.json();
      if (resJson.success) {
        setData((prev) =>
          prev.map((row) =>
            row.rowIndex === item.rowIndex ? { ...row, Status: "X" } : row
          )
        );
        setSelectedItem(null);
        setIsEditingModal(false);
      } else {
        alert("Gagal membatalkan transaksi: " + (resJson.message || "Unknown error"));
      }
    } catch (err: any) {
      alert("Error saat membatalkan transaksi: " + err.message);
    } finally {
      setCancelingRow(false);
    }
  };

  const renderStatusBadge = (statusCode?: string) => {
    const config = STATUS_CONFIG[statusCode || ""] || {
      label: statusCode || "Unknown",
      badge: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400",
      icon: Clock,
    };
    const IconComp = config.icon;

    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${config.badge}`}
      >
        <IconComp size={12} />
        {config.label}
      </span>
    );
  };

  const selectedStatusUpper = (selectedItem?.Status || "").trim().toUpperCase();
  const canEditSelected = selectedStatusUpper !== "C" && selectedStatusUpper !== "X";

  return (
    <div className="space-y-4">
      {/* HEADER & TAB SWITCHER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
            Rekap Transaksi
          </h2>
          <p className="text-xs text-slate-500">
            Kelola dan pantau seluruh mutasi kas, rekonsiliasi bank, dan status pembayaran.
          </p>
        </div>

        {/* TAB BUTTONS DI STICKY HEADER */}
        <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          {allowedTabMode !== "OUT_ONLY" && (
            <button
              onClick={() => setActiveTab("IN")}
              className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-lg text-xs font-bold transition ${
                activeTab === "IN"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <ArrowDownLeft size={15} />
              <span>Pemasukan</span>
            </button>
          )}

          {allowedTabMode !== "IN_ONLY" && (
            <button
              onClick={() => setActiveTab("OUT")}
              className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-lg text-xs font-bold transition ${
                activeTab === "OUT"
                  ? "bg-rose-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <ArrowUpRight size={15} />
              <span>Pengeluaran</span>
            </button>
          )}
        </div>
      </div>

      {/* FILTER CONTROLS */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        {/* Row 1: Search text + Checkbox Group by TanggalBayar */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="Cari Blok, Nama Warga, atau Keterangan transaksi..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-emerald-500 text-slate-800 dark:text-slate-100"
            />
          </div>

          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-emerald-50/60 dark:hover:bg-slate-800/80 cursor-pointer select-none transition shrink-0">
            <input
              type="checkbox"
              checked={groupByTanggalBayar}
              onChange={(e) => {
                setGroupByTanggalBayar(e.target.checked);
                setExpandedGroups({});
              }}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 accent-emerald-600 cursor-pointer"
            />
            <Layers size={14} className="text-emerald-600 dark:text-emerald-400" />
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
              Group By Blok & Tanggal
            </span>
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
          {/* Filter Bulan */}
          <div>
            <label className="text-[10px] text-slate-400 font-bold block mb-1">
              Periode Bulan
            </label>
            <select
              value={filterBulan}
              onChange={(e) => setFilterBulan(e.target.value)}
              className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 outline-none focus:border-emerald-500 font-semibold"
            >
              <option value="">Semua Bulan</option>
              {NAMA_BULAN.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Tahun */}
          <div>
            <label className="text-[10px] text-slate-400 font-bold block mb-1">
              Periode Tahun
            </label>
            <select
              value={filterTahun}
              onChange={(e) => setFilterTahun(e.target.value)}
              className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 outline-none focus:border-emerald-500 font-semibold font-mono"
            >
              <option value="">Semua Tahun</option>
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Korwil */}
          <div>
            <label className="text-[10px] text-slate-400 font-bold block mb-1">Korwil</label>
            {forcedKorwil ? (
              <div className="w-full p-2 bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 rounded-xl text-sky-700 dark:text-sky-300 font-bold truncate">
                {forcedKorwil} (Terkunci)
              </div>
            ) : (
              <select
                value={filterKorwil}
                onChange={(e) => setFilterKorwil(e.target.value)}
                className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 outline-none"
              >
                <option value="">Semua Korwil</option>
                {options.korwils.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Filter Cara Bayar */}
          <div>
            <label className="text-[10px] text-slate-400 font-bold block mb-1">Cara Bayar</label>
            <select
              value={filterCaraBayar}
              onChange={(e) => setFilterCaraBayar(e.target.value)}
              className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 outline-none"
            >
              <option value="">Semua Cara Bayar</option>
              {options.caraBayars.map((cb) => (
                <option key={cb} value={cb}>
                  {cb}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Akun COA */}
          <div>
            <label className="text-[10px] text-slate-400 font-bold block mb-1">Akun / COA</label>
            <select
              value={filterAccountName}
              onChange={(e) => setFilterAccountName(e.target.value)}
              className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 outline-none"
            >
              <option value="">Semua Akun</option>
              {options.accountNames.map((an) => (
                <option key={an} value={an}>
                  {an}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Status */}
          <div>
            <label className="text-[10px] text-slate-400 font-bold block mb-1">Status</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 outline-none"
            >
              <option value="">Semua Status</option>
              <option value="C">Reconcile</option>
              <option value="O">Open</option>
              <option value="R">Release</option>
              <option value="X">Cancel</option>
            </select>
          </div>
        </div>

        {/* Reset Semua Filter */}
        {(filterTanggal || filterKorwil || filterCaraBayar || filterStatus || filterAccountName || searchQuery) && (
          <div className="flex justify-end pt-1">
            <button
              onClick={() => {
                setFilterTanggal(getFirstDayOfMonthIsoString());
                setFilterKorwil(forcedKorwil || "");
                setFilterCaraBayar("");
                setFilterStatus("");
                setFilterAccountName("");
                setSearchQuery("");
              }}
              className="text-[11px] font-bold text-rose-500 hover:underline"
            >
              Reset Semua Filter (Tampilkan Semua Transaksi)
            </button>
          </div>
        )}
      </div>

      {/* HASIL DATA (LOADING / EMPTY) */}
      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400">
          <RefreshCw className="animate-spin mx-auto mb-2 text-emerald-500" size={24} />
          Memuat data transaksi dari Servers...
        </div>
      ) : filteredData.length === 0 ? (
        <div className="p-8 text-center text-xs text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          Tidak ada data transaksi yang sesuai filter.
        </div>
      ) : (
        <>
          {/* ========================================================= */}
          {/* 1. TAMPILAN DESKTOP (TABLE DENGAN FREEZE HEADER & KOLOM)  */}
          {/* ========================================================= */}
          <div className="hidden md:block bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto max-h-[65vh] overflow-y-auto relative scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700">
              <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300 border-separate border-spacing-0">
                <thead className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="sticky top-0 left-0 z-20 py-3.5 px-4 bg-slate-100 dark:bg-slate-800 border-b border-r border-slate-200 dark:border-slate-700 w-32 whitespace-nowrap shadow-[1px_0_0_0_rgba(0,0,0,0.05)]">
                      Tgl Transaksi
                    </th>
                    <th className="sticky top-0 left-32 z-20 py-3.5 px-4 bg-slate-100 dark:bg-slate-800 border-b border-r border-slate-200 dark:border-slate-700 min-w-[170px] whitespace-nowrap shadow-[2px_0_4px_rgba(0,0,0,0.04)]">
                      Unit / Nama
                    </th>
                    <th className="sticky top-0 z-10 py-3.5 px-4 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 whitespace-nowrap">
                      Akun & Keterangan
                    </th>
                    <th className="sticky top-0 z-10 py-3.5 px-4 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 whitespace-nowrap">
                      Cara Bayar
                    </th>
                    <th className="sticky top-0 z-10 py-3.5 px-4 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-right whitespace-nowrap">
                      Nominal
                    </th>
                    <th className="sticky top-0 z-10 py-3.5 px-4 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-center whitespace-nowrap">
                      Status
                    </th>
                    <th className="sticky top-0 z-10 py-3.5 px-4 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 whitespace-nowrap min-w-[140px]">
                      Reconcile Date
                    </th>
                    <th className="sticky top-0 right-0 z-20 py-3.5 px-4 bg-slate-100 dark:bg-slate-800 border-b border-l border-slate-200 dark:border-slate-700 text-center whitespace-nowrap shadow-[-2px_0_4px_rgba(0,0,0,0.04)]">
                      Aksi
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                  {groupByTanggalBayar
                    ? groupedDisplayData.map((grp) => {
                        // Jika hanya 1 transaksi pada Tanggal + Blok ini, render baris normal
                        if (!grp.isGrouped) {
                          const row = grp.items[0];
                          const rowStatus = (row.Status || "").trim().toUpperCase();
                          const rowCanEdit = rowStatus !== "C" && rowStatus !== "X";

                          return (
                            <tr
                              key={grp.groupKey}
                              className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition group"
                            >
                              <td className="sticky left-0 z-10 py-3 px-4 font-mono font-medium bg-white group-hover:bg-slate-50 dark:bg-slate-900 dark:group-hover:bg-slate-800/60 border-r border-slate-100 dark:border-slate-800 shadow-[1px_0_0_0_rgba(0,0,0,0.05)] whitespace-nowrap">
                                {formatDateDisplay(row.Tanggal)}
                              </td>

                              <td className="sticky left-32 z-10 py-3 px-4 bg-white group-hover:bg-slate-50 dark:bg-slate-900 dark:group-hover:bg-slate-800/60 border-r border-slate-100 dark:border-slate-800 shadow-[2px_0_4px_rgba(0,0,0,0.04)] whitespace-nowrap">
                                <div className="font-bold text-slate-900 dark:text-white">
                                  {row.Blok || "UMUM"}
                                </div>
                                <div className="text-[11px] text-slate-400 truncate max-w-[150px]">
                                  {row.Nama || row.Keterangan}
                                </div>
                              </td>

                              <td className="py-3 px-4 border-b border-slate-100 dark:border-slate-800">
                                <div className="font-semibold text-slate-800 dark:text-slate-200">
                                  {row?.Account || row?.account} - {row?.AccountName || row?.accname}
                                </div>
                                <span className="text-[10px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-slate-500 font-mono">
                                  {row.Keterangan}
                                </span>
                              </td>

                              <td className="py-3 px-4 border-b border-slate-100 dark:border-slate-800 whitespace-nowrap">
                                <span>{row.CaraBayar || "-"}</span>
                                {row.Korwil && (
                                  <span className="block text-[10px] text-slate-400">
                                    Korwil: {row.Korwil}
                                  </span>
                                )}
                              </td>

                              <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 whitespace-nowrap">
                                {formatRupiah(row.Amount || 0)}
                              </td>

                              <td className="py-3 px-4 text-center border-b border-slate-100 dark:border-slate-800 whitespace-nowrap">
                                {renderStatusBadge(row.Status)}
                              </td>

                              <td className="py-3 px-4 border-b border-slate-100 dark:border-slate-800 whitespace-nowrap">
                                <input
                                  type="date"
                                  value={row.ReconcileDate || ""}
                                  disabled={updatingRow === row.rowIndex}
                                  onChange={(e) =>
                                    handleUpdateReconcileDate(row.rowIndex, e.target.value)
                                  }
                                  className="p-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none focus:border-emerald-500 disabled:opacity-50"
                                />
                              </td>

                              <td className="sticky right-0 z-10 py-3 px-4 text-center bg-white group-hover:bg-slate-50 dark:bg-slate-900 dark:group-hover:bg-slate-800/60 border-l border-slate-100 dark:border-slate-800 shadow-[-2px_0_4px_rgba(0,0,0,0.04)] whitespace-nowrap">
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    onClick={() => openDetailModal(row, false)}
                                    title="Lihat Detail"
                                    className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-800 transition"
                                  >
                                    <Eye size={15} />
                                  </button>
                                  {rowCanEdit && (
                                    <button
                                      onClick={() => openDetailModal(row, true)}
                                      title="Edit Transaksi"
                                      className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-slate-800 transition"
                                    >
                                      <Edit2 size={15} />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        }

                        // Jika > 1 transaksi pada Tanggal Bayar & Blok yang sama -> Parent Row + Expandable Child Rows
                        const isExpanded = Boolean(expandedGroups[grp.groupKey]);
                        const uniqueAccounts = Array.from(
                          new Set(
                            grp.items
                              .map((it) => `${it.Account || ""} - ${it.AccountName || ""}`.trim())
                              .filter((s) => s !== "-")
                          )
                        );

                        return (
                          <React.Fragment key={grp.groupKey}>
                            {/* BARIS HEADER GROUP (KLIK UNTUK EXPAND) */}
                            <tr
                              onClick={() => toggleExpandGroup(grp.groupKey)}
                              className="bg-emerald-50/40 hover:bg-emerald-50/80 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/35 cursor-pointer transition group"
                            >
                              <td className="sticky left-0 z-10 py-3 px-4 font-mono font-bold bg-emerald-50/90 group-hover:bg-emerald-100/80 dark:bg-slate-900 dark:group-hover:bg-slate-800 border-r border-slate-100 dark:border-slate-800 shadow-[1px_0_0_0_rgba(0,0,0,0.05)] whitespace-nowrap">
                                <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                                  {isExpanded ? (
                                    <ChevronDown size={15} className="shrink-0" />
                                  ) : (
                                    <ChevronRight size={15} className="shrink-0" />
                                  )}
                                  <span>{formatDateDisplay(grp.Tanggal)}</span>
                                </div>
                              </td>

                              <td className="sticky left-32 z-10 py-3 px-4 bg-emerald-50/90 group-hover:bg-emerald-100/80 dark:bg-slate-900 dark:group-hover:bg-slate-800 border-r border-slate-100 dark:border-slate-800 shadow-[2px_0_4px_rgba(0,0,0,0.04)] whitespace-nowrap">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-bold text-slate-900 dark:text-white">
                                    {grp.Blok}
                                  </span>
                                  <span className="inline-flex items-center rounded-full bg-blue-600 text-white px-2 py-0.5 text-[10px] font-bold">
                                    {grp.items.length} item transaksi
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-500 truncate max-w-[160px]">
                                  {grp.Nama}
                                </div>
                              </td>

                              <td className="py-3 px-4 border-b border-slate-100 dark:border-slate-800">
                                <div className="font-semibold text-slate-800 dark:text-slate-200">
                                  {uniqueAccounts.join(", ")}
                                </div>
                                <span className="text-[10px] text-blue-600 dark:text-blue-400 font-semibold">
                                  Klik baris untuk {isExpanded ? "menutup" : "melihat"} rincian {grp.items.length} transaksi
                                </span>
                              </td>

                              <td className="py-3 px-4 border-b border-slate-100 dark:border-slate-800 whitespace-nowrap">
                                <span>{grp.CaraBayar}</span>
                                {grp.Korwil && (
                                  <span className="block text-[10px] text-slate-400">
                                    Korwil: {grp.Korwil}
                                  </span>
                                )}
                              </td>

                              <td className="py-3 px-4 text-right font-mono font-black text-emerald-700 dark:text-emerald-400 border-b border-slate-100 dark:border-slate-800 whitespace-nowrap">
                                {formatRupiah(grp.totalAmount)}
                              </td>

                              <td className="py-3 px-4 text-center border-b border-slate-100 dark:border-slate-800 whitespace-nowrap">
                                <div className="flex flex-wrap items-center justify-center gap-1">
                                  {grp.statuses.map((st) => (
                                    <React.Fragment key={st}>{renderStatusBadge(st)}</React.Fragment>
                                  ))}
                                </div>
                              </td>

                              <td className="py-3 px-4 border-b border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 italic whitespace-nowrap">
                                Expand untuk edit reconcile
                              </td>

                              <td className="sticky right-0 z-10 py-3 px-4 text-center bg-emerald-50/90 group-hover:bg-emerald-100/80 dark:bg-slate-900 dark:group-hover:bg-slate-800 border-l border-slate-100 dark:border-slate-800 shadow-[-2px_0_4px_rgba(0,0,0,0.04)] whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleExpandGroup(grp.groupKey);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 px-2.5 py-1 text-[11px] font-bold transition"
                                >
                                  {isExpanded ? "Tutup" : `Expand (${grp.items.length})`}
                                </button>
                              </td>
                            </tr>

                            {/* BARIS RINCIAN ANAK SAAT TER-EXPAND */}
                            {isExpanded &&
                              grp.items.map((child, cIdx) => {
                                const childStatus = (child.Status || "").trim().toUpperCase();
                                const childCanEdit = childStatus !== "C" && childStatus !== "X";

                                return (
                                  <tr
                                    key={`${grp.groupKey}-child-${child.rowIndex || cIdx}`}
                                    className="bg-slate-50/90 hover:bg-slate-100/80 dark:bg-slate-800/40 dark:hover:bg-slate-800/70 transition"
                                  >
                                    <td className="sticky left-0 z-10 py-2.5 pl-8 pr-4 font-mono text-[11px] text-slate-400 bg-slate-50 dark:bg-slate-900 border-r border-slate-100 dark:border-slate-800 whitespace-nowrap">
                                      ↳ #{cIdx + 1}
                                    </td>

                                    <td className="sticky left-32 z-10 py-2.5 px-4 bg-slate-50 dark:bg-slate-900 border-r border-slate-100 dark:border-slate-800 whitespace-nowrap">
                                      <span className="text-[11px] font-mono text-slate-500">
                                        {child.InvoiceNo || child.TransId || `Row #${child.rowIndex}`}
                                      </span>
                                    </td>

                                    <td className="py-2.5 px-4 border-b border-slate-100 dark:border-slate-800">
                                      <div className="font-semibold text-slate-700 dark:text-slate-200">
                                        {child?.Account || child?.account} -{" "}
                                        {child?.AccountName || child?.accname}
                                      </div>
                                      <span className="text-[10px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-300 font-mono">
                                        {child.Keterangan || "-"}
                                      </span>
                                    </td>

                                    <td className="py-2.5 px-4 border-b border-slate-100 dark:border-slate-800 whitespace-nowrap text-slate-500">
                                      {child.CaraBayar || "-"}
                                    </td>

                                    <td className="py-2.5 px-4 text-right font-mono font-semibold text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800 whitespace-nowrap">
                                      {formatRupiah(child.Amount || 0)}
                                    </td>

                                    <td className="py-2.5 px-4 text-center border-b border-slate-100 dark:border-slate-800 whitespace-nowrap">
                                      {renderStatusBadge(child.Status)}
                                    </td>

                                    <td className="py-2.5 px-4 border-b border-slate-100 dark:border-slate-800 whitespace-nowrap">
                                      <input
                                        type="date"
                                        value={child.ReconcileDate || ""}
                                        disabled={updatingRow === child.rowIndex}
                                        onChange={(e) =>
                                          handleUpdateReconcileDate(child.rowIndex, e.target.value)
                                        }
                                        className="p-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 outline-none focus:border-emerald-500 disabled:opacity-50"
                                      />
                                    </td>

                                    <td className="sticky right-0 z-10 py-2.5 px-4 text-center bg-slate-50 dark:bg-slate-900 border-l border-slate-100 dark:border-slate-800 whitespace-nowrap">
                                      <div className="flex items-center justify-center gap-1.5">
                                        <button
                                          onClick={() => openDetailModal(child, false)}
                                          title="Lihat Detail"
                                          className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-800 transition"
                                        >
                                          <Eye size={14} />
                                        </button>
                                        {childCanEdit && (
                                          <button
                                            onClick={() => openDetailModal(child, true)}
                                            title="Edit Transaksi"
                                            className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-slate-800 transition"
                                          >
                                            <Edit2 size={14} />
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                          </React.Fragment>
                        );
                      })
                    : filteredData.map((row) => {
                        const rowStatus = (row.Status || "").trim().toUpperCase();
                        const rowCanEdit = rowStatus !== "C" && rowStatus !== "X";

                        return (
                          <tr
                            key={row.rowIndex}
                            className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition group"
                          >
                            <td className="sticky left-0 z-10 py-3 px-4 font-mono font-medium bg-white group-hover:bg-slate-50 dark:bg-slate-900 dark:group-hover:bg-slate-800/60 border-r border-slate-100 dark:border-slate-800 shadow-[1px_0_0_0_rgba(0,0,0,0.05)] whitespace-nowrap">
                              {formatDateDisplay(row.Tanggal)}
                            </td>

                            <td className="sticky left-32 z-10 py-3 px-4 bg-white group-hover:bg-slate-50 dark:bg-slate-900 dark:group-hover:bg-slate-800/60 border-r border-slate-100 dark:border-slate-800 shadow-[2px_0_4px_rgba(0,0,0,0.04)] whitespace-nowrap">
                              <div className="font-bold text-slate-900 dark:text-white">
                                {row.Blok || "UMUM"}
                              </div>
                              <div className="text-[11px] text-slate-400 truncate max-w-[150px]">
                                {row.Nama || row.Keterangan}
                              </div>
                            </td>

                            <td className="py-3 px-4 border-b border-slate-100 dark:border-slate-800">
                              <div className="font-semibold text-slate-800 dark:text-slate-200">
                                {row?.Account || row?.account} - {row?.AccountName || row?.accname}
                              </div>
                              <span className="text-[10px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-slate-500 font-mono">
                                {row.Keterangan}
                              </span>
                            </td>

                            <td className="py-3 px-4 border-b border-slate-100 dark:border-slate-800 whitespace-nowrap">
                              <span>{row.CaraBayar || "-"}</span>
                              {row.Korwil && (
                                <span className="block text-[10px] text-slate-400">
                                  Korwil: {row.Korwil}
                                </span>
                              )}
                            </td>

                            <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 whitespace-nowrap">
                              {formatRupiah(row.Amount || 0)}
                            </td>

                            <td className="py-3 px-4 text-center border-b border-slate-100 dark:border-slate-800 whitespace-nowrap">
                              {renderStatusBadge(row.Status)}
                            </td>

                            <td className="py-3 px-4 border-b border-slate-100 dark:border-slate-800 whitespace-nowrap">
                              <input
                                type="date"
                                value={row.ReconcileDate || ""}
                                disabled={updatingRow === row.rowIndex}
                                onChange={(e) =>
                                  handleUpdateReconcileDate(row.rowIndex, e.target.value)
                                }
                                className="p-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none focus:border-emerald-500 disabled:opacity-50"
                              />
                            </td>

                            <td className="sticky right-0 z-10 py-3 px-4 text-center bg-white group-hover:bg-slate-50 dark:bg-slate-900 dark:group-hover:bg-slate-800/60 border-l border-slate-100 dark:border-slate-800 shadow-[-2px_0_4px_rgba(0,0,0,0.04)] whitespace-nowrap">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={() => openDetailModal(row, false)}
                                  title="Lihat Detail"
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-800 transition"
                                >
                                  <Eye size={15} />
                                </button>
                                {rowCanEdit && (
                                  <button
                                    onClick={() => openDetailModal(row, true)}
                                    title="Edit Transaksi"
                                    className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-slate-800 transition"
                                  >
                                    <Edit2 size={15} />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                </tbody>

                {!loading && filteredData.length > 0 && (
                  <tfoot className="sticky bottom-0 z-10 border-t-2 border-slate-200 bg-slate-50/95 text-xs font-black backdrop-blur-sm dark:border-slate-700 dark:bg-slate-800/95">
                    <tr>
                      <td colSpan={4} className="px-4 py-3.5 text-slate-700 dark:text-slate-200">
                        Total ({filteredData.length} transaksi
                        {groupByTanggalBayar ? ` • ${groupedDisplayData.length} grup` : ""})
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-sm font-black text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                        {formatRupiah(totalFilteredAmount)}
                      </td>
                      <td colSpan={3} className="px-4 py-3.5" />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>

          {/* ========================================================= */}
          {/* 2. TAMPILAN MOBILE                                        */}
          {/* ========================================================= */}
          <div className="block md:hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800">
                  <tr>
                    <th className="px-2.5 py-2.5 font-bold">Tanggal</th>
                    <th className="px-2 py-2.5 font-bold">Unit / Nama</th>
                    <th className="px-2 py-2.5 font-bold">Category / Status</th>
                    <th className="px-2 py-2.5 font-bold">Account</th>
                    <th className="px-2 py-2.5 font-bold text-right">Cara Bayar / Nominal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {groupByTanggalBayar
                    ? groupedDisplayData.map((grp) => {
                        const isExpanded = Boolean(expandedGroups[grp.groupKey]);

                        if (!grp.isGrouped) {
                          const item = grp.items[0];
                          const catUpper = (item.Category || item.Kategori || "").trim().toUpperCase();
                          const isOut =
                            catUpper === "OUT" ||
                            catUpper === "PENGELUARAN" ||
                            catUpper === "KELUAR";

                          return (
                            <tr
                              key={grp.groupKey}
                              onClick={() => openDetailModal(item, false)}
                              className="active:bg-slate-50 dark:active:bg-slate-800/60"
                            >
                              <td className="px-2.5 py-3 align-top whitespace-nowrap text-slate-600 dark:text-slate-300 font-medium">
                                {formatDateDisplay(item.Tanggal)}
                              </td>
                              <td className="px-2.5 py-3 align-top">
                                {item.Blok || item.BlokID ? (
                                  <span className="inline-block rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                    {item.Blok || item.BlokID}
                                  </span>
                                ) : null}
                                <p className="mt-0.5 font-semibold text-slate-800 dark:text-slate-100 line-clamp-2 leading-tight">
                                  {item.Nama || item.NamaWarga || item.Keterangan || "-"}
                                </p>
                              </td>
                              <td className="px-2.5 py-3 align-top">
                                <p className="font-bold text-slate-700 dark:text-slate-200 leading-tight">
                                  {item.Category || item.Kategori || (isOut ? "Pengeluaran" : "IPL")}
                                </p>
                                <div className="mt-1">{renderStatusBadge(item.Status)}</div>
                              </td>
                              <td className="px-2.5 py-3 align-top">
                                <p className="font-bold text-slate-700 dark:text-slate-200 leading-tight">
                                  {item?.Account || item?.account} - {item?.AccountName || item?.accname}
                                </p>
                              </td>
                              <td className="px-2.5 py-3 align-top text-right whitespace-nowrap">
                                <p className="text-[10px] text-slate-400">
                                  {item.CaraBayar || item.Metode || "-"}
                                </p>
                                <p
                                  className={`mt-0.5 font-extrabold ${
                                    isOut
                                      ? "text-rose-600 dark:text-rose-400"
                                      : "text-emerald-600 dark:text-emerald-400"
                                  }`}
                                >
                                  {formatRupiah(Number(item.Nominal || item.Amount || 0))}
                                </p>
                              </td>
                            </tr>
                          );
                        }

                        return (
                          <React.Fragment key={grp.groupKey}>
                            {/* Parent Row Mobile (Klik untuk Expand) */}
                            <tr
                              onClick={() => toggleExpandGroup(grp.groupKey)}
                              className="bg-emerald-50/50 dark:bg-emerald-950/25 cursor-pointer"
                            >
                              <td className="px-2.5 py-3 align-top whitespace-nowrap text-emerald-700 dark:text-emerald-300 font-bold">
                                <div className="flex items-center gap-1">
                                  {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                                  <span>{formatDateDisplay(grp.Tanggal)}</span>
                                </div>
                              </td>
                              <td className="px-2.5 py-3 align-top">
                                <div className="flex flex-wrap items-center gap-1">
                                  <span className="inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                    {grp.Blok}
                                  </span>
                                  <span className="inline-block rounded-full bg-blue-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
                                    {grp.items.length} item
                                  </span>
                                </div>
                                <p className="mt-0.5 font-semibold text-slate-800 dark:text-slate-100 line-clamp-1">
                                  {grp.Nama}
                                </p>
                              </td>
                              <td className="px-2.5 py-3 align-top">
                                <p className="font-bold text-slate-700 dark:text-slate-200">
                                  {grp.Category}
                                </p>
                                <span className="text-[10px] text-blue-600 font-semibold">
                                  {isExpanded ? "Tutup rincian" : "Ketuk expand"}
                                </span>
                              </td>
                              <td className="px-2.5 py-3 align-top">
                                <p className="font-semibold text-slate-700 dark:text-slate-200">
                                  {grp.Account} - {grp.AccountName}
                                </p>
                              </td>
                              <td className="px-2.5 py-3 align-top text-right whitespace-nowrap">
                                <p className="text-[10px] text-slate-400">{grp.CaraBayar}</p>
                                <p className="mt-0.5 font-black text-emerald-700 dark:text-emerald-400">
                                  {formatRupiah(grp.totalAmount)}
                                </p>
                              </td>
                            </tr>

                            {/* Child Rows Mobile saat Ter-expand */}
                            {isExpanded &&
                              grp.items.map((child, cIdx) => (
                                <tr
                                  key={`${grp.groupKey}-mchild-${child.rowIndex || cIdx}`}
                                  onClick={() => openDetailModal(child, false)}
                                  className="bg-slate-50/90 dark:bg-slate-800/50 active:bg-slate-100"
                                >
                                  <td className="pl-5 pr-2 py-2.5 align-top whitespace-nowrap text-slate-400 font-mono">
                                    ↳ #{cIdx + 1}
                                  </td>
                                  <td className="px-2 py-2.5 align-top" colSpan={2}>
                                    <p className="font-semibold text-slate-700 dark:text-slate-200">
                                      {child.Keterangan || child.Nama || "-"}
                                    </p>
                                    <div className="mt-0.5">{renderStatusBadge(child.Status)}</div>
                                  </td>
                                  <td className="px-2 py-2.5 align-top text-slate-600 dark:text-slate-300">
                                    {child?.Account || child?.account} - {child?.AccountName || child?.accname}
                                  </td>
                                  <td className="px-2.5 py-2.5 align-top text-right whitespace-nowrap font-bold text-slate-800 dark:text-slate-100">
                                    {formatRupiah(Number(child.Nominal || child.Amount || 0))}
                                  </td>
                                </tr>
                              ))}
                          </React.Fragment>
                        );
                      })
                    : filteredData.map((item, idx) => {
                        const catUpper = (item.Category || item.Kategori || "").trim().toUpperCase();
                        const isOut =
                          catUpper === "OUT" ||
                          catUpper === "PENGELUARAN" ||
                          catUpper === "KELUAR";

                        return (
                          <tr
                            key={item.ID || item.id || idx}
                            onClick={() => openDetailModal(item, false)}
                            className="active:bg-slate-50 dark:active:bg-slate-800/60"
                          >
                            <td className="px-2.5 py-3 align-top whitespace-nowrap text-slate-600 dark:text-slate-300 font-medium">
                              {formatDateDisplay(item.Tanggal)}
                            </td>

                            <td className="px-2.5 py-3 align-top">
                              {item.Blok || item.BlokID ? (
                                <span className="inline-block rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                  {item.Blok || item.BlokID}
                                </span>
                              ) : null}
                              <p className="mt-0.5 font-semibold text-slate-800 dark:text-slate-100 line-clamp-2 leading-tight">
                                {item.Nama || item.NamaWarga || item.Keterangan || "-"}
                              </p>
                            </td>

                            <td className="px-2.5 py-3 align-top">
                              <p className="font-bold text-slate-700 dark:text-slate-200 leading-tight">
                                {item.Category || item.Kategori || (isOut ? "Pengeluaran" : "IPL")}
                              </p>
                              <div className="mt-1">{renderStatusBadge(item.Status)}</div>
                            </td>

                            <td className="px-2.5 py-3 align-top">
                              <p className="font-bold text-slate-700 dark:text-slate-200 leading-tight">
                                {item?.Account || item?.account} - {item?.AccountName || item?.accname}
                              </p>
                            </td>

                            <td className="px-2.5 py-3 align-top text-right whitespace-nowrap">
                              <p className="text-[10px] text-slate-400">
                                {item.CaraBayar || item.Metode || "-"}
                              </p>
                              <p
                                className={`mt-0.5 font-extrabold ${
                                  isOut
                                    ? "text-rose-600 dark:text-rose-400"
                                    : "text-emerald-600 dark:text-emerald-400"
                                }`}
                              >
                                {formatRupiah(Number(item.Nominal || item.Amount || 0))}
                              </p>
                            </td>
                          </tr>
                        );
                      })}
                </tbody>
                {!loading && filteredData.length > 0 && (
                  <tfoot className="border-t-2 border-slate-200 bg-emerald-50/90 text-[11px] font-black dark:border-slate-700 dark:bg-slate-800/95">
                    <tr>
                      <td colSpan={3} className="px-2.5 py-3 text-slate-700 dark:text-slate-200">
                        Total ({filteredData.length} transaksi)
                      </td>
                      <td
                        colSpan={2}
                        className="px-2.5 py-3 text-right font-mono text-xs font-black text-emerald-700 dark:text-emerald-300 whitespace-nowrap"
                      >
                        {formatRupiah(totalFilteredAmount)}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </>
      )}

      {/* ========================================================= */}
      {/* 3. MODAL DETAIL & EDIT TRANSAKSI                          */}
      {/* ========================================================= */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-6 py-4">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  {isEditingModal ? "Edit Data Transaksi" : "Detail Transaksi"}
                </h3>
                <p className="text-[11px] font-mono text-slate-400">
                  {selectedItem.InvoiceNo || selectedItem.TransId || `Row #${selectedItem.rowIndex}`}
                </p>
              </div>
              <button
                onClick={closeDetailModal}
                disabled={savingEdit || cancelingRow}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-white transition disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body (Scrollable) */}
            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              {/* Info Grid */}
              <div className="grid grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">Unit / Blok</span>
                  <span className="font-bold text-slate-800 dark:text-slate-100 text-sm">
                    {selectedItem.Blok || "UMUM"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">Nama Warga</span>
                  <span className="font-bold text-slate-800 dark:text-slate-100 text-sm">
                    {selectedItem.Nama || "-"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">Tgl Transaksi</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300 font-mono">
                    {selectedItem.Tanggal || "-"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">Status</span>
                  <div className="mt-0.5">{renderStatusBadge(selectedItem.Status)}</div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">Akun / Kategori</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {selectedItem.AccountName || selectedItem.Account || "-"}
                  </span>
                  <span className="block text-[10px] font-mono text-slate-400">
                    Kategori: {selectedItem.Category}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">Cara Bayar / Korwil</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {selectedItem.CaraBayar || "-"}
                  </span>

                  {selectedItem.Korwil && (
                    <span className="block text-[10px] text-slate-400">
                      Korwil: {selectedItem.Korwil}
                    </span>
                  )}

                  {/* Reconcile Date */}
                  {canReconcile ? (
                    <div className="col-span-2 pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] text-slate-400 block font-bold tracking-wider">
                          Tanggal rek.koran
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {selectedItem.ReconcileDate && (
                          <button
                            type="button"
                            disabled={updatingRow === selectedItem.rowIndex}
                            onClick={() => handleUpdateReconcileDate(selectedItem.rowIndex, "")}
                            title="Kosongkan Reconcile Date"
                            className="px-2 py-1.5 rounded-xl bg-slate-200 hover:bg-rose-100 hover:text-rose-600 dark:bg-slate-700 dark:text-slate-300 text-[11px] font-bold transition disabled:opacity-50"
                          >
                            Reset
                          </button>
                        )}
                        <input
                          type="date"
                          value={
                            selectedItem.ReconcileDate
                              ? String(selectedItem.ReconcileDate).split("T")[0]
                              : ""
                          }
                          disabled={updatingRow === selectedItem.rowIndex}
                          onChange={(e) =>
                            handleUpdateReconcileDate(selectedItem.rowIndex, e.target.value)
                          }
                          className="px-2.5 py-1.5 text-xs font-mono font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none focus:border-emerald-500 disabled:opacity-50"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="col-span-2 pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between">
                      <span className="text-[10px] text-slate-400 font-semibold">Reconcile Date</span>
                      <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                        {selectedItem.ReconcileDate || "-"}
                      </span>
                    </div>
                  )}
                </div>
                <div className="col-span-2 pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">Total Nominal:</span>
                  <span className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-base">
                    {formatRupiah(selectedItem.Amount || 0)}
                  </span>
                </div>
              </div>

              {/* FORM EDIT (JIKA MODE EDIT AKTIF & STATUS BUKAN C/X) */}
              {isEditingModal && canEditSelected ? (
                <form
                  id="form-edit-transaksi"
                  onSubmit={handleSaveEditTransaction}
                  className="space-y-3 rounded-2xl border border-sky-200 dark:border-sky-800/70 bg-sky-50/40 dark:bg-sky-950/20 p-4"
                >
                  <div className="text-[11px] font-bold text-sky-700 dark:text-sky-300 uppercase tracking-wider">
                    Form Perubahan Data Transaksi
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      Tanggal Bayar
                    </label>
                    <input
                      type="date"
                      required
                      value={editTanggal}
                      onChange={(e) => setEditTanggal(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none focus:border-sky-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      Lampiran / Bukti Bayar (Gambar atau PDF, Maks. 5MB)
                    </label>

                    <label className="flex flex-col items-center justify-center gap-1.5 w-full rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-3 text-center cursor-pointer hover:border-sky-500 hover:bg-sky-50/40 dark:hover:bg-slate-800/60 transition">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 dark:text-sky-400">
                        📎 {editFile ? "Ganti File Lampiran" : "Pilih File dari Perangkat"}
                      </span>
                      <span className="text-[11px] text-slate-500 truncate max-w-full">
                        {editFile
                          ? `${editFile.name} (${(editFile.size / 1024).toFixed(0)} KB)`
                          : editLampiran
                          ? "File lampiran lama sudah tersimpan (klik untuk mengganti)"
                          : "Format: JPG, PNG, WEBP, atau PDF"}
                      </span>
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        onChange={handleLampiranFileChange}
                        className="hidden"
                      />
                    </label>

                    {editFile && editFilePreview && (
                      <div className="mt-2 relative rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[10px] font-bold text-emerald-600">
                            Preview File Baru:
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditFile(null);
                              setEditFilePreview("");
                            }}
                            className="text-[10px] font-bold text-rose-500 hover:underline"
                          >
                            Batalkan File Baru
                          </button>
                        </div>

                        {editFile.type.startsWith("image/") ? (
                          <img
                            src={editFilePreview}
                            alt="Preview Lampiran Baru"
                            className="max-h-40 w-auto mx-auto rounded-lg object-contain"
                          />
                        ) : (
                          <div className="text-[11px] text-slate-600 dark:text-slate-300 font-mono py-2 text-center">
                            📄 {editFile.name}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      Keterangan
                    </label>
                    <textarea
                      rows={3}
                      value={editKeterangan}
                      onChange={(e) => setEditKeterangan(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none focus:border-sky-500"
                    />
                  </div>
                </form>
              ) : (
                <>
                  {/* Keterangan & Payment Info */}
                  {(selectedItem.Keterangan || selectedItem.PaymentInfo) && (
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">
                        Keterangan & Info
                      </span>
                      <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1 text-slate-700 dark:text-slate-300">
                        {selectedItem.Keterangan && <p>{selectedItem.Keterangan}</p>}
                        {selectedItem.PaymentInfo && (
                          <p className="text-[11px] text-slate-400 font-mono">
                            Info: {selectedItem.PaymentInfo}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* PREVIEW LAMPIRAN / BUKTI PEMBAYARAN */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">
                        Bukti Transfer / Lampiran
                      </span>
                      {selectedItem.Lampiran &&
                        selectedItem.Lampiran !== "-" &&
                        selectedItem.Lampiran.trim() !== "" && (
                          <a
                            href={selectedItem.Lampiran}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 hover:text-emerald-700 hover:underline"
                          >
                            Buka Gambar Penuh ↗
                          </a>
                        )}
                    </div>

                    {selectedItem.Lampiran &&
                    selectedItem.Lampiran !== "-" &&
                    selectedItem.Lampiran.trim() !== "" ? (
                      <div className="relative rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-950/5 dark:bg-black/20 p-2 flex items-center justify-center overflow-hidden group">
                        <img
                          src={getDirectDriveImageUrl(selectedItem.Lampiran)}
                          alt="Bukti Transfer"
                          referrerPolicy="no-referrer"
                          className="max-h-72 w-auto object-contain rounded-xl shadow-sm transition group-hover:scale-[1.02]"
                          onError={(e) => {
                            const target = e.currentTarget;
                            target.style.display = "none";
                            const parent = target.parentElement;
                            const fileIdMatch =
                              selectedItem.Lampiran?.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
                              selectedItem.Lampiran?.match(/[?&]id=([a-zA-Z0-9_-]+)/);

                            if (parent && fileIdMatch?.[1] && !parent.querySelector(".drive-iframe")) {
                              const iframe = document.createElement("iframe");
                              iframe.className = "drive-iframe w-full h-72 rounded-xl border-0";
                              iframe.src = `https://drive.google.com/file/d/${fileIdMatch[1]}/preview`;
                              parent.appendChild(iframe);
                            } else if (parent && !parent.querySelector(".fallback-link")) {
                              const link = document.createElement("a");
                              link.className =
                                "fallback-link text-xs text-emerald-600 font-bold underline p-4 block text-center";
                              link.href = selectedItem.Lampiran || "#";
                              link.target = "_blank";
                              link.innerText = "Tautan dokumen tersedia: Klik untuk membuka lampiran";
                              parent.appendChild(link);
                            }
                          }}
                        />
                      </div>
                    ) : (
                      <div className="p-4 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-slate-400 text-xs bg-slate-50/50 dark:bg-slate-800/30">
                        Tidak ada bukti transfer / lampiran yang dilampirkan.
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="border-t border-slate-100 dark:border-slate-800 px-6 py-3 bg-slate-50 dark:bg-slate-900/80 flex items-center justify-between gap-2">
              {isEditingModal && canEditSelected ? (
                <>
                  <button
                    type="button"
                    disabled={savingEdit}
                    onClick={() => {
                      setIsEditingModal(false);
                      setEditFile(null);
                      setEditFilePreview("");
                    }}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 disabled:opacity-50 transition"
                  >
                    Batal Edit
                  </button>

                  <button
                    type="submit"
                    form="form-edit-transaksi"
                    disabled={savingEdit}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-xs disabled:opacity-50 transition ml-auto"
                  >
                    <Save size={14} />
                    {savingEdit ? "Menyimpan..." : "Simpan Perubahan"}
                  </button>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    {canEditSelected && (
                      <button
                        type="button"
                        onClick={() => openDetailModal(selectedItem, true)}
                        disabled={cancelingRow}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300 text-xs font-bold disabled:opacity-50 transition"
                      >
                        <Edit2 size={13} />
                        Edit
                      </button>
                    )}

                    {selectedStatusUpper !== "C" && (
                      <button
                        type="button"
                        onClick={() => handleCancelTransaction(selectedItem)}
                        disabled={cancelingRow || selectedStatusUpper === "X"}
                        className="px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 text-xs font-bold disabled:opacity-50 transition"
                      >
                        {cancelingRow
                          ? "Membatalkan..."
                          : selectedStatusUpper === "X"
                          ? "Sudah Cancel (X)"
                          : "Cancel"}
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={closeDetailModal}
                    className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition ml-auto"
                  >
                    Tutup
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}