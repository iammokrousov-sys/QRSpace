import type { QrDesign } from "@/components/DesignControls";

// Размер превью в интерфейсе (px)
export const PREVIEW_SIZE = 280;
// Размер для скачивания PNG — печать требует разрешения побольше, чем превью
export const PNG_EXPORT_SIZE = 1000;

/**
 * Преобразует данные и настройки дизайна в опции для библиотеки qr-code-styling.
 * Используется и при первом рендере (constructor), и при обновлении (update).
 */
export function buildQrOptions(data: string, design: QrDesign, size: number = PREVIEW_SIZE) {
  return {
    width: size,
    height: size,
    type: "svg" as const,
    data: data.length > 0 ? data : " ",
    margin: 8,
    qrOptions: {
      errorCorrectionLevel: design.errorCorrection,
    },
    dotsOptions: {
      color: design.fgColor,
      type: design.dotsType,
    },
    cornersSquareOptions: {
      color: design.fgColor,
    },
    backgroundOptions: {
      color: design.bgColor,
    },
    image: design.logo,
    imageOptions: {
      crossOrigin: "anonymous" as const,
      margin: 4,
      imageSize: 0.4,
      // Очищаем точки под логотипом — иначе он смешивается с рисунком кода.
      // Баг с чёрным фоном при экспорте SVG чинится постобработкой
      // в QrPreview (см. sanitizeSvg), а не отключением этой опции.
      hideBackgroundDots: true,
    },
  };
}
