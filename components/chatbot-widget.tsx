"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import styles from "./chatbot-widget.module.css";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const QUICK_QUESTIONS = [
  "Siapa pengurus RT saat ini?",
  "Apa kegiatan warga Bukit Amarilis?",
  "Bagaimana cara melihat tagihan IPL?",
];

export default function ChatbotWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Halo! Selamat datang di MyAmarilis 👋\nSaya Asisten Virtual Bukit Amarilis. Silakan tanyakan informasi seputar portal dan kegiatan warga.",
    },
  ]);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

   // Sembunyikan chatbot dari halaman utama dan seluruh area admin.
   if (
    pathname === "/portal-admin" ||
    pathname.startsWith("/portal-admin/")
  ) {
    return null;
  }

  const sessionIdRef = useRef<string | null>(null);



  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  async function sendMessage(raw: string) {
    const message = raw.trim();
    if (!message || loading) return;

    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: message }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      // Satu session ID dipakai selama tab browser ini aktif.
      if (!sessionIdRef.current) {
        const storageKey = "myamarilis_chat_session_id";
        let savedSessionId = sessionStorage.getItem(storageKey);

        if (!savedSessionId) {
          savedSessionId = crypto.randomUUID();
          sessionStorage.setItem(storageKey, savedSessionId);
        }

        sessionIdRef.current = savedSessionId;
      }

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Cookie login warga akan ikut dikirim otomatis untuk same-origin request.
        credentials: "same-origin",
        body: JSON.stringify({
          message,
          history: messages.slice(-8),
          sessionId: sessionIdRef.current,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Maaf, chatbot sedang tidak dapat menjawab.");
      }

      if (typeof data.sessionId === "string" && data.sessionId) {
        sessionIdRef.current = data.sessionId;
        sessionStorage.setItem("myamarilis_chat_session_id", data.sessionId);
      }

      setMessages((current) => [
        ...current,
        { role: "assistant", content: String(data.answer || "Maaf, saya belum memiliki jawaban untuk pertanyaan tersebut.") },
      ]);
    } catch (error) {
      const text =
        error instanceof Error
          ? error.message
          : "Terjadi gangguan. Silakan coba kembali beberapa saat lagi.";
      setMessages((current) => [...current, { role: "assistant", content: text }]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") setOpen(false);
  }

  return (
    <div className={styles.root}>
      {open && (
        <section className={styles.panel} aria-label="Asisten Virtual MyAmarilis">
          <header className={styles.header}>
            <div className={styles.brandIcon} aria-hidden="true">M</div>
            <div className={styles.headerText}>
              <strong>Asisten MyAmarilis</strong>
              <span><i /> Siap membantu warga</span>
            </div>
            <button className={styles.closeButton} onClick={() => setOpen(false)} aria-label="Tutup chatbot">
              ×
            </button>
          </header>

          <div className={styles.messages} ref={listRef} aria-live="polite">
            {messages.map((item, index) => (
              <div
                className={`${styles.messageRow} ${item.role === "user" ? styles.userRow : ""}`}
                key={`${index}-${item.role}`}
              >
                <div className={`${styles.bubble} ${item.role === "user" ? styles.userBubble : styles.botBubble}`}>
                  {item.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className={styles.messageRow}>
                <div className={`${styles.bubble} ${styles.botBubble} ${styles.typing}`}>Sedang mengetik…</div>
              </div>
            )}
            {messages.length === 1 && (
              <div className={styles.quickQuestions}>
                <span>Pertanyaan yang sering diajukan</span>
                {QUICK_QUESTIONS.map((question) => (
                  <button key={question} onClick={() => void sendMessage(question)} disabled={loading}>
                    {question}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form className={styles.composer} onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Tulis pertanyaan Anda…"
              aria-label="Tulis pertanyaan"
              maxLength={1500}
              disabled={loading}
            />
            <button type="submit" disabled={!input.trim() || loading} aria-label="Kirim pesan">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z" /></svg>
            </button>
          </form>
          <footer className={styles.footer}>Asisten Virtual Portal Warga Bukit Amarilis</footer>
        </section>
      )}

      <button
        className={`${styles.launcher} ${open ? styles.launcherOpen : ""}`}
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Tutup Asisten MyAmarilis" : "Buka Asisten MyAmarilis"}
        aria-expanded={open}
      >
        {open ? (
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
        ) : (
          <>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a9 9 0 0 1-.9-4A8.5 8.5 0 0 1 12.5 3H13a8.5 8.5 0 0 1 8 8v.5Z" /></svg>
            <span>Tanya Kami</span>
          </>
        )}
      </button>
    </div>
  );
}
