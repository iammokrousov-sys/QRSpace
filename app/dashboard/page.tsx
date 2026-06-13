import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Nav from "@/components/Nav";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  // middleware уже защищает этот путь, но проверяем на случай прямого вызова
  if (!session?.user) return null;

  const qrCodes = await prisma.qrCode.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { scans: true } } },
  });

  return (
    <main className="min-h-screen">
      <div className="max-w-5xl mx-auto px-6 py-10">
        <header className="flex items-center justify-between mb-12 pb-6 border-b border-ink/10">
          <Link href="/" className="font-mono text-lg tracking-tight">
            modul
          </Link>
          <Nav />
        </header>

        <div className="flex items-center justify-between mb-8">
          <h1 className="font-mono text-xs uppercase tracking-widest text-ink-soft">
            Мои динамические коды
          </h1>
          <Link href="/" className="btn">
            + Новый код
          </Link>
        </div>

        {qrCodes.length === 0 ? (
          <div className="border border-dashed border-ink/20 px-6 py-16 text-center">
            <p className="text-ink-soft mb-4">
              Пока нет ни одного динамического QR-кода.
            </p>
            <Link href="/" className="btn">
              Создать первый код
            </Link>
          </div>
        ) : (
          <div className="border-t border-ink/10">
            {qrCodes.map((qr) => (
              <Link
                key={qr.id}
                href={`/dashboard/${qr.id}`}
                className="flex items-center justify-between gap-4 py-4 border-b border-ink/10 hover:bg-surface/50 transition-colors px-2 -mx-2"
              >
                <div>
                  <p className="font-medium">{qr.label}</p>
                  <p className="font-mono text-xs text-ink-soft break-all">
                    /r/{qr.slug} → {qr.targetUrl}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono text-lg">{qr._count.scans}</p>
                  <p className="font-mono text-xs text-ink-soft uppercase tracking-widest">
                    сканов
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
