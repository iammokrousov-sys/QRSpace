import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateSlug } from "@/lib/slug";

const ALLOWED_DOTS_TYPES = ["square", "dots", "rounded", "classy", "extra-rounded"];
const ALLOWED_EC_LEVELS = ["L", "M", "Q", "H"];

// GET /api/qr — список QR-кодов текущего пользователя (для дашборда)
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  const qrCodes = await prisma.qrCode.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { scans: true } } },
  });

  return NextResponse.json({ qrCodes });
}

// POST /api/qr — создать динамический QR-код
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const label = body?.label?.toString().trim();
  const targetUrl = body?.targetUrl?.toString().trim();
  const design = body?.design ?? {};

  if (!label || !targetUrl) {
    return NextResponse.json(
      { error: "Укажите название и целевую ссылку" },
      { status: 400 }
    );
  }

  if (!/^https?:\/\//i.test(targetUrl)) {
    return NextResponse.json(
      { error: "Ссылка должна начинаться с http:// или https://" },
      { status: 400 }
    );
  }

  const dotsType = ALLOWED_DOTS_TYPES.includes(design.dotsType) ? design.dotsType : "square";
  const errorCorrection = ALLOWED_EC_LEVELS.includes(design.errorCorrection)
    ? design.errorCorrection
    : "Q";

  // Генерируем slug и на случай редкой коллизии пробуем ещё раз
  let slug = generateSlug();
  for (let attempt = 0; attempt < 5; attempt++) {
    const existing = await prisma.qrCode.findUnique({ where: { slug } });
    if (!existing) break;
    slug = generateSlug();
  }

  const qrCode = await prisma.qrCode.create({
    data: {
      userId: session.user.id,
      label,
      targetUrl,
      slug,
      fgColor: typeof design.fgColor === "string" ? design.fgColor : "#1C1B19",
      bgColor: typeof design.bgColor === "string" ? design.bgColor : "#FFFFFF",
      dotsType,
      errorCorrection,
      logo: typeof design.logo === "string" ? design.logo : null,
    },
  });

  const redirectUrl = `${req.nextUrl.origin}/r/${qrCode.slug}`;

  return NextResponse.json({ qrCode, redirectUrl });
}
