"use client";

import { useEffect, useRef } from "react";
import type { QrDesign } from "./DesignControls";
import { buildQrOptions, PNG_EXPORT_SIZE } from "@/lib/qrGenerator";

interface QrPreviewProps {
  data: string;
  design: QrDesign;
}

// Минимальный тип того, что нам нужно от QRCodeStyling — полноценные типы
// идут вместе с пакетом, но описываем явно используемые методы.
interface QrInstance {
  append: (container: HTMLElement) => void;
  update: (options: ReturnType<typeof buildQrOptions>) => void;
  download: (options: { extension: "png" | "svg"; name?: string }) => void;
  getRawData: (extension: "png" | "svg") => Promise<Blob | null>;
}

export default function QrPreview({ data, design }: QrPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const qrRef = useRef<QrInstance | null>(null);

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      const { default: QRCodeStyling } = await import("qr-code-styling");
      if (!mounted || !containerRef.current) return;

      if (!qrRef.current) {
        qrRef.current = new QRCodeStyling(
          buildQrOptions(data, design)
        ) as unknown as QrInstance;
        containerRef.current.innerHTML = "";
        qrRef.current.append(containerRef.current);
      } else {
        qrRef.current.update(buildQrOptions(data, design));
      }
    };

    init();

    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, design]);

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const downloadSvg = async () => {
    const blob = await qrRef.current?.getRawData("svg");
    if (!blob) return;
    const text = await blob.text();
    const fixed = sanitizeSvg(text, design);
    downloadBlob(new Blob([fixed], { type: "image/svg+xml" }), "qr-code.svg");
  };

  const downloadPng = async () => {
    // Рендерим отдельный экземпляр в высоком разрешении — превью на экране
    // остаётся компактным, а файл для печати получается чётким
    const { default: QRCodeStyling } = await import("qr-code-styling");
    const hiRes = new QRCodeStyling(
      buildQrOptions(data, design, PNG_EXPORT_SIZE)
    ) as unknown as QrInstance;
    const blob = await hiRes.getRawData("png");
    if (!blob) return;
    downloadBlob(blob, "qr-code.png");
  };

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="crop-frame bg-white">
        <span className="corner tl" aria-hidden="true" />
        <span className="corner tr" aria-hidden="true" />
        <span className="corner bl" aria-hidden="true" />
        <span className="corner br" aria-hidden="true" />
        <div ref={containerRef} />
      </div>

      <div className="font-mono text-xs text-ink-soft text-center">
        EC {design.errorCorrection} · {design.dotsType} · {data.length} симв.
      </div>

      <div className="flex gap-3">
        <button type="button" onClick={downloadPng} className="btn">
          Скачать PNG
        </button>
        <button type="button" onClick={downloadSvg} className="btn">
          Скачать SVG
        </button>
      </div>

      {design.logo && (
        <p className="text-xs text-ink-soft text-center max-w-xs">
          С логотипом для печати надёжнее PNG — это растровая копия того,
          что вы видите выше. SVG останется редактируемым вектором, но
          встроенный логотип в нём — растровая картинка и в разных
          редакторах может отображаться чуть по-разному.
        </p>
      )}
    </div>
  );
}

/**
 * Постобработка SVG, экспортированного qr-code-styling — исправляет два бага:
 *
 * 1. Прямоугольник фона иногда теряет атрибут fill при сериализации —
 *    в браузере он наследует белый фон контейнера, а при открытии файла
 *    отдельно (Finder, Illustrator) заливается чёрным по умолчанию.
 *    Это и даёт сплошной чёрный фон под логотипом на превью файла.
 *
 * 2. Модули типа "square" получают координаты с дробным округлением,
 *    из-за чего соседние квадраты не стыкуются впритык — в векторных
 *    редакторах это видно как тонкие белые линии-зазоры. Чуть увеличиваем
 *    каждый модуль (на 0.5 ед.), чтобы соседние перекрывались.
 */
function sanitizeSvg(svgText: string, design: QrDesign): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgText, "image/svg+xml");
  const svg = doc.documentElement;

  let maxDim = 0;
  const viewBox = svg.getAttribute("viewBox");
  if (viewBox) {
    const parts = viewBox.trim().split(/\s+/).map(Number);
    maxDim = Math.max(parts[2] || 0, parts[3] || 0);
  }

  const rects = Array.from(doc.querySelectorAll("rect"));
  rects.forEach((rect) => {
    const w = parseFloat(rect.getAttribute("width") || "0");
    const h = parseFloat(rect.getAttribute("height") || "0");
    const isBackground = maxDim > 0 && w >= maxDim * 0.9 && h >= maxDim * 0.9;

    if (!rect.getAttribute("fill")) {
      rect.setAttribute("fill", isBackground ? design.bgColor : design.fgColor);
    }

    if (!isBackground && w > 0 && h > 0) {
      const x = parseFloat(rect.getAttribute("x") || "0");
      const y = parseFloat(rect.getAttribute("y") || "0");
      rect.setAttribute("x", String(x - 0.25));
      rect.setAttribute("y", String(y - 0.25));
      rect.setAttribute("width", String(w + 0.5));
      rect.setAttribute("height", String(h + 0.5));
    }
  });

  return new XMLSerializer().serializeToString(doc);
}
