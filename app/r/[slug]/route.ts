import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Грубое определение типа устройства по User-Agent — без сторонних зависимостей.
// Для точной аналитики на проде можно заменить на ua-parser-js.
function detectDevice(userAgent: string | null): string {
  if (!userAgent) return "unknown";
  const ua = userAgent.toLowerCase();
  if (ua.includes("ipad") || ua.includes("tablet")) return "tablet";
  if (ua.includes("mobile") || ua.includes("iphone") || ua.includes("android")) return "mobile";
  return "desktop";
}

export async function GET(req: NextRequest, { params }: { params: { slug: string } }) {
  const qrCode = await prisma.qrCode.findUnique({ where: { slug: params.slug } });

  if (!qrCode) {
    // Код не найден — отправляем на главную, можно заменить на отдельную 404-страницу
    return NextResponse.redirect(new URL("/", req.url));
  }

  const userAgent = req.headers.get("user-agent");
  // Vercel прокидывает геолокацию в заголовке x-vercel-ip-country
  const country = req.headers.get("x-vercel-ip-country");

  // Логируем сканирование, не блокируя редирект при ошибке записи
  prisma.scan
    .create({
      data: {
        qrCodeId: qrCode.id,
        userAgent: userAgent ?? undefined,
        device: detectDevice(userAgent),
        country: country ?? undefined,
      },
    })
    .catch((err) => console.error("Не удалось записать скан:", err));

  return NextResponse.redirect(qrCode.targetUrl, { status: 302 });
}
