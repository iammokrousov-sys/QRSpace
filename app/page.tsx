import QrBuilder from "@/components/QrBuilder";
import Nav from "@/components/Nav";

export default function Home() {
  return (
    <main className="min-h-screen">
      <div className="max-w-5xl mx-auto px-6 py-10">
        <header className="flex items-center justify-between mb-12 pb-6 border-b border-ink/10">
          <div className="flex items-center gap-2">
            <FinderMark />
            <span className="font-mono text-lg tracking-tight">modul</span>
          </div>
          <Nav />
        </header>

        <QrBuilder />

        <footer className="mt-20 pt-6 border-t border-ink/10 font-mono text-xs text-ink-soft">
          modul · конструктор статических и динамических QR-кодов
        </footer>
      </div>
    </main>
  );
}

function FinderMark() {
  // Имитация finder-паттерна QR-кода — служит логотипом
  return (
    <svg width="22" height="22" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="0.5" y="0.5" width="19" height="19" stroke="#1C1B19" />
      <rect x="5" y="5" width="10" height="10" fill="#1C1B19" />
    </svg>
  );
}
