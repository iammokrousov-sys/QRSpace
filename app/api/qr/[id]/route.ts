import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function getOwnedQrCode(id: string, userId: string) {
  const qrCode = await prisma.qrCode.findUnique({ where: { id } });
  if (!qrCode || qrCode.userId !== userId) return null;
  return qrCode;
}

// GET /api/qr/[id] — данные кода + сканы для аналитики
export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  const qrCode = await getOwnedQrCode(params.id, session.user.id);
  if (!qrCode) {
    return NextResponse.json({ error: "Код не найден" }, { status: 404 });
  }

  const scans = await prisma.scan.findMany({
    where: { qrCodeId: qrCode.id },
    orderBy: { scannedAt: "desc" },
    take: 100,
  });

  return NextResponse.json({ qrCode, scans, totalScans: scans.length });
}

// PATCH /api/qr/[id] — изменить целевую ссылку или название
// (главная фишка динамических кодов — печатный QR остаётся прежним)
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  const qrCode = await getOwnedQrCode(params.id, session.user.id);
  if (!qrCode) {
    return NextResponse.json({ error: "Код не найден" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const data: { label?: string; targetUrl?: string } = {};

  if (typeof body?.label === "string" && body.label.trim()) {
    data.label = body.label.trim();
  }

  if (typeof body?.targetUrl === "string" && body.targetUrl.trim()) {
    const targetUrl = body.targetUrl.trim();
    if (!/^https?:\/\//i.test(targetUrl)) {
      return NextResponse.json(
        { error: "Ссылка должна начинаться с http:// или https://" },
        { status: 400 }
      );
    }
    data.targetUrl = targetUrl;
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Нет данных для обновления" }, { status: 400 });
  }

  const updated = await prisma.qrCode.update({
    where: { id: qrCode.id },
    data,
  });

  return NextResponse.json({ qrCode: updated });
}

// DELETE /api/qr/[id]
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  const qrCode = await getOwnedQrCode(params.id, session.user.id);
  if (!qrCode) {
    return NextResponse.json({ error: "Код не найден" }, { status: 404 });
  }

  await prisma.qrCode.delete({ where: { id: qrCode.id } });

  return NextResponse.json({ ok: true });
}
