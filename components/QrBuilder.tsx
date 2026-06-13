"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import DesignControls, { QrDesign } from "./DesignControls";
import QrPreview from "./QrPreview";

type ContentType = "url" | "text";
type QrType = "static" | "dynamic";

const DEFAULT_DESIGN: QrDesign = {
  fgColor: "#1C1B19",
  bgColor: "#FFFFFF",
  dotsType: "square",
  errorCorrection: "Q",
};

interface SavedDynamicCode {
  id: string;
  redirectUrl: string;
}

export default function QrBuilder() {
  const { status } = useSession();
  const [qrType, setQrType] = useState<QrType>("static");
  const [contentType, setContentType] = useState<ContentType>("url");
  const [value, setValue] = useState("example.com");
  const [design, setDesign] = useState<QrDesign>(DEFAULT_DESIGN);

  // Поля для динамического кода
  const [label, setLabel] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedDynamicCode | null>(null);

  // Для статических ссылок добавляем протокол, если пользователь его не указал
  const staticData = useMemo(() => {
    if (contentType === "url") {
      const trimmed = value.trim();
      if (trimmed.length === 0) return "";
      if (!/^https?:\/\//i.test(trimmed)) {
        return `https://${trimmed}`;
      }
      return trimmed;
    }
    return value;
  }, [contentType, value]);

  // Превью для динамического кода до сохранения показывает целевой адрес —
  // это лишь предпросмотр внешнего вида, а не итоговые данные кода
  const dynamicPreviewData = useMemo(() => {
    const trimmed = targetUrl.trim();
    if (trimmed.length === 0) return "";
    if (!/^https?:\/\//i.test(trimmed)) return `https://${trimmed}`;
    return trimmed;
  }, [targetUrl]);

  const previewData = qrType === "static" ? staticData : saved?.redirectUrl ?? dynamicPreviewData;

  const switchType = (type: QrType) => {
    setQrType(type);
    setSaved(null);
    setSaveError(null);
  };

  const onCreateDynamic = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);

    let target = targetUrl.trim();
    if (target && !/^https?:\/\//i.test(target)) {
      target = `https://${target}`;
    }

    const res = await fetch("/api/qr", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label, targetUrl: target, design }),
    });
    const body = await res.json();
    setSaving(false);

    if (!res.ok) {
      setSaveError(body.error ?? "Не удалось создать код");
      return;
    }

    setSaved({ id: body.qrCode.id, redirectUrl: body.redirectUrl });
  };

  return (
    <div className="grid md:grid-cols-2 gap-12 items-start">
      <div className="space-y-8">
        {/* Переключатель типа QR-кода */}
        <div className="flex gap-2 -mt-2">
          <button
            type="button"
            onClick={() => switchType("static")}
            className={`tab ${qrType === "static" ? "tab-active" : ""}`}
          >
            Статический
          </button>
          <button
            type="button"
            onClick={() => switchType("dynamic")}
            className={`tab ${qrType === "dynamic" ? "tab-active" : ""}`}
          >
            Динамический
          </button>
        </div>

        {qrType === "static" ? (
          <div>
            <label className="label">Содержимое</label>
            <div className="flex gap-2 mb-3">
              <button
                type="button"
                onClick={() => setContentType("url")}
                className={`chip ${contentType === "url" ? "chip-active" : ""}`}
              >
                Ссылка
              </button>
              <button
                type="button"
                onClick={() => setContentType("text")}
                className={`chip ${contentType === "text" ? "chip-active" : ""}`}
              >
                Текст
              </button>
            </div>

            {contentType === "text" ? (
              <textarea
                value={value}
                onChange={(e) => setValue(e.target.value)}
                rows={4}
                className="input"
                placeholder="Введите текст для кодирования"
              />
            ) : (
              <input
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="input font-mono"
                placeholder="example.com"
              />
            )}

            {contentType === "url" && staticData && (
              <p className="text-xs text-ink-soft mt-2 font-mono break-all">→ {staticData}</p>
            )}

            <p className="text-xs text-ink-soft mt-4">
              Данные навсегда зашиты в код. Подходит, если адрес точно не
              будет меняться.
            </p>
          </div>
        ) : (
          <DynamicForm
            status={status}
            label={label}
            targetUrl={targetUrl}
            saving={saving}
            saveError={saveError}
            saved={saved}
            onLabelChange={setLabel}
            onTargetChange={(v) => {
              setTargetUrl(v);
              setSaved(null);
            }}
            onSubmit={onCreateDynamic}
          />
        )}

        {/* Настройки дизайна */}
        <DesignControls design={design} onChange={setDesign} />
      </div>

      {/* Превью */}
      <div className="md:sticky md:top-10">
        <QrPreview data={previewData} design={design} />
        {qrType === "dynamic" && (
          <p className="font-mono text-xs text-ink-soft text-center mt-4">
            {saved
              ? "Это итоговый код — печатайте именно его"
              : "Предпросмотр внешнего вида. Реальная ссылка появится после сохранения"}
          </p>
        )}
      </div>
    </div>
  );
}

interface DynamicFormProps {
  status: "authenticated" | "loading" | "unauthenticated";
  label: string;
  targetUrl: string;
  saving: boolean;
  saveError: string | null;
  saved: SavedDynamicCode | null;
  onLabelChange: (v: string) => void;
  onTargetChange: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

function DynamicForm({
  status,
  label,
  targetUrl,
  saving,
  saveError,
  saved,
  onLabelChange,
  onTargetChange,
  onSubmit,
}: DynamicFormProps) {
  if (status === "loading") {
    return <p className="text-sm text-ink-soft">Проверяем вход…</p>;
  }

  if (status === "unauthenticated") {
    return (
      <div className="border border-dashed border-ink/20 px-6 py-8 text-center">
        <p className="text-ink-soft mb-4">
          Динамические коды можно менять после печати — для этого нужен
          аккаунт.
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/login" className="btn">
            Войти
          </Link>
          <Link href="/register" className="btn">
            Зарегистрироваться
          </Link>
        </div>
      </div>
    );
  }

  if (saved) {
    return (
      <div className="border border-dashed border-ink/20 px-6 py-8 text-center">
        <p className="mb-4">Код создан и сохранён в личном кабинете.</p>
        <p className="font-mono text-xs text-ink-soft break-all mb-4">
          {saved.redirectUrl}
        </p>
        <Link href={`/dashboard/${saved.id}`} className="btn">
          Открыть в личном кабинете
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className="label">Название (для себя)</label>
        <input
          value={label}
          onChange={(e) => onLabelChange(e.target.value)}
          className="input"
          placeholder="Например: Меню кафе"
          required
        />
      </div>
      <div>
        <label className="label">Куда ведёт код</label>
        <input
          value={targetUrl}
          onChange={(e) => onTargetChange(e.target.value)}
          className="input font-mono"
          placeholder="example.com/menu"
          required
        />
        <p className="text-xs text-ink-soft mt-2">
          Этот адрес можно будет менять в любой момент без перепечатки
          кода — он ведёт через короткую ссылку вида{" "}
          <span className="font-mono">/r/abc1234</span>.
        </p>
      </div>

      {saveError && <p className="text-sm text-accent">{saveError}</p>}

      <button type="submit" disabled={saving} className="btn">
        {saving ? "Создаём…" : "Создать код"}
      </button>
    </form>
  );
}
