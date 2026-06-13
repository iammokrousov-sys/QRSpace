import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Nav from "@/components/Nav";
import QrCodeEditor from "@/components/QrCodeEditor";

const DAYS_TO_SHOW = 14;

export default async function QrDetailPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return null;

  const qrCode = await prisma.qrCode.findUnique({ where: { id: params.id } });
  if (!qrCode || qrCode.userId !== session.user.id) {
    notFound();
  }

  const scans = await prisma.scan.findMany({
    where: { qrCodeId: qrCode.id },
    select: { scannedAt: true, device: true },
  });

  // Группируем сканы по дням за последние DAYS_TO_SHOW дней
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dayBuckets = new Map<string, number>();
  for (let i = DAYS_TO_SHOW - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    dayBuckets.set(d.toISOString().slice(0, 10), 0);
  }
  for (const scan of scans) {
    const key = scan.scannedAt.toISOString().slice(0, 10);
    if (dayBuckets.has(key)) {
      dayBuckets.set(key, (dayBuckets.get(key) ?? 0) + 1);
    }
  }
  const scansByDay = Array.from(dayBuckets.entries()).map(([date, count]) => ({
    date,
    count,
  }));

  // Группируем по устройствам
  const deviceMap = new Map<string, number>();
  for (const scan of scans) {
    const key = scan.device ?? "unknown";
    deviceMap.set(key, (deviceMap.get(key) ?? 0) + 1);
  }
  const scansByDevice = Array.from(deviceMap.entries()).map(([device, count]) => ({
    device,
    count,
  }));

  const host = headers().get("host");
  const protocol = process.env.NODE_ENV === "production" ? "https" : "http";
  const redirectUrl = `${protocol}://${host}/r/${qrCode.slug}`;

  return (
    <main className="min-h-screen">
      <div className="max-w-5xl mx-auto px-6 py-10">
        <header className="flex items-center justify-between mb-12 pb-6 border-b border-ink/10">
          <Link href="/" className="font-mono text-lg tracking-tight">
            modul
          </Link>
          <Nav />
        </header>

        <Link href="/dashboard" className="font-mono text-xs text-ink-soft uppercase tracking-widest">
          ← мои коды
        </Link>

        <h1 className="text-2xl font-medium mt-2 mb-8">{qrCode.label}</h1>

        <QrCodeEditor
          qrCode={{
            id: qrCode.id,
            label: qrCode.label,
            slug: qrCode.slug,
            targetUrl: qrCode.targetUrl,
            fgColor: qrCode.fgColor,
            bgColor: qrCode.bgColor,
            dotsType: qrCode.dotsType,
            errorCorrection: qrCode.errorCorrection,
            logo: qrCode.logo,
          }}
          redirectUrl={redirectUrl}
          totalScans={scans.length}
          scansByDay={scansByDay}
          scansByDevice={scansByDevice}
        />
      </div>
    </main>
  );
}
