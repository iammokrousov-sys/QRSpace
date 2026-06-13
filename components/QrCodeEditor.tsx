"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import QrPreview from "@/components/QrPreview";
import type { QrDesign } from "@/components/DesignControls";

interface QrCodeData {
  id: string;
  label: string;
  slug: string;
  targetUrl: string;
  fgColor: string;
  bgColor: string;
  dotsType: string;
  errorCorrection: string;
  logo: string | null;
}

interface DayCount {
  date: string;
  count: number;
}

interface DeviceCount {
  device: string;
  count: number;
}

interface QrCodeEditorProps {
  qrCode: QrCodeData;
  redirectUrl: string;
  totalScans: number;
  scansByDay: DayCount[];
  scansByDevice: DeviceCount[];
}

export default function QrCodeEditor({
  qrCode,
  redirectUrl,
  totalScans,
  scansByDay,
  scansByDevice,
}: QrCodeEditorProps) {
  const router = useRouter();
  const [label, setLabel] = useState(qrCode.label);
  const [targetUrl, setTargetUrl] = useState(qrCode.targetUrl);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const design: QrDesign = {
    fgColor: qrCode.fgColor,
    bgColor: qrCode.bgColor,
    dotsType: qrCode.dotsType as QrDesign["dotsType"],
    errorCorrection: qrCode.errorCorrection as QrDesign["errorCorrection"],
    logo: qrCode.logo ?? undefined,
  };

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);

    const res = await fetch(`/api/qr/${qrCode.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label, targetUrl }),
    });
    const body = await res.json();

    setSaving(false);

    if (!res.ok) {
      setError(body.error ?? "Не удалось сохранить");
      return;
    }

    setMessage("Сохранено. Сам QR-код печатать заново не нужно — он ведёт на тот же адрес.");
    router.refresh();
  };

  const maxDay = Math.max(1, ...scansByDay.map((d) => d.count));

  return (
    <div className="grid md:grid-cols-2 gap-12 items-start">
      <div className="space-y-8">
        <form onSubmit={onSave} className="space-y-4">
          <div>
            <label className="label">Название</label>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="input"
            />
          </div>
          <div>
            <label className="label">Куда ведёт код</label>
            <input
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              className="input font-mono"
            />
            <p className="text-xs text-ink-soft mt-2">
              Можно менять в любой момент — напечатанный QR-код останется тем же,
              изменится только адрес, куда он ведёт.
            </p>
          </div>

          {error && <p className="text-sm text-accent">{error}</p>}
          {message && <p className="text-sm text-ink-soft">{message}</p>}

          <button type="submit" disabled={saving} className="btn">
            {saving ? "Сохраняем…" : "Сохранить"}
          </button>
        </form>

        <div className="border-t border-ink/10 pt-6">
          <h2 className="label">Аналитика</h2>
          <p className="font-mono text-3xl mb-4">{totalScans}</p>
          <p className="text-xs text-ink-soft mb-4">сканирований всего</p>

          {scansByDay.length > 0 && (
            <div className="flex items-end gap-1 h-24 mb-6">
              {scansByDay.map((d) => (
                <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
                  <div
                    className="w-full bg-accent-soft"
                    style={{ height: `${Math.max(4, (d.count / maxDay) * 80)}px` }}
                    title={`${d.date}: ${d.count}`}
                  />
                </div>
              ))}
            </div>
          )}

          {scansByDevice.length > 0 && (
            <div className="space-y-1">
              {scansByDevice.map((d) => (
                <div key={d.device} className="flex justify-between font-mono text-xs">
                  <span className="text-ink-soft">{d.device}</span>
                  <span>{d.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="md:sticky md:top-10">
        <QrPreview data={redirectUrl} design={design} />
        <p className="font-mono text-xs text-ink-soft text-center mt-4 break-all">
          {redirectUrl}
        </p>
      </div>
    </div>
  );
}
