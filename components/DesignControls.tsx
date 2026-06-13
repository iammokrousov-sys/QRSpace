"use client";

export type DotsType =
  | "square"
  | "dots"
  | "rounded"
  | "classy"
  | "extra-rounded";

export type ErrorCorrection = "L" | "M" | "Q" | "H";

export interface QrDesign {
  fgColor: string;
  bgColor: string;
  dotsType: DotsType;
  errorCorrection: ErrorCorrection;
  logo?: string;
}

interface DesignControlsProps {
  design: QrDesign;
  onChange: (design: QrDesign) => void;
}

const DOT_TYPES: { value: DotsType; label: string }[] = [
  { value: "square", label: "Квадраты" },
  { value: "dots", label: "Точки" },
  { value: "rounded", label: "Скругл." },
  { value: "classy", label: "Классик" },
  { value: "extra-rounded", label: "Капли" },
];

const ERROR_LEVELS: { value: ErrorCorrection; hint: string }[] = [
  { value: "L", hint: "~7%" },
  { value: "M", hint: "~15%" },
  { value: "Q", hint: "~25%" },
  { value: "H", hint: "~30%" },
];

export default function DesignControls({ design, onChange }: DesignControlsProps) {
  const set = (patch: Partial<QrDesign>) => onChange({ ...design, ...patch });

  const onLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => set({ logo: reader.result as string });
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Цвет модулей</label>
          <input
            type="color"
            value={design.fgColor}
            onChange={(e) => set({ fgColor: e.target.value })}
            className="swatch"
            aria-label="Цвет модулей QR-кода"
          />
        </div>
        <div>
          <label className="label">Цвет фона</label>
          <input
            type="color"
            value={design.bgColor}
            onChange={(e) => set({ bgColor: e.target.value })}
            className="swatch"
            aria-label="Цвет фона QR-кода"
          />
        </div>
      </div>

      <div>
        <label className="label">Форма модулей</label>
        <div className="flex flex-wrap gap-2">
          {DOT_TYPES.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => set({ dotsType: opt.value })}
              className={`chip ${design.dotsType === opt.value ? "chip-active" : ""}`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label">Уровень коррекции ошибок</label>
        <div className="flex gap-2">
          {ERROR_LEVELS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => set({ errorCorrection: opt.value })}
              className={`chip font-mono ${
                design.errorCorrection === opt.value ? "chip-active" : ""
              }`}
              title={`Допускает повреждение ${opt.hint} площади кода`}
            >
              {opt.value}
            </button>
          ))}
        </div>
        <p className="text-xs text-ink-soft mt-2">
          Чем выше коррекция — тем устойчивее код к загрязнению или логотипу
          в центре, но тем плотнее рисунок.
        </p>
      </div>

      <div>
        <label className="label">Логотип в центре</label>
        <input
          type="file"
          accept="image/*"
          onChange={onLogoUpload}
          className="block text-sm font-mono file:mr-3 file:px-3 file:py-1.5 file:border file:border-ink/15 file:bg-white file:text-ink file:cursor-pointer"
        />
        {design.logo && (
          <button
            type="button"
            onClick={() => set({ logo: undefined })}
            className="mt-2 text-xs text-accent underline underline-offset-2"
          >
            убрать логотип
          </button>
        )}
        {design.logo && design.errorCorrection !== "H" && design.errorCorrection !== "Q" && (
          <p className="text-xs text-accent mt-2">
            С логотипом рекомендуем уровень коррекции Q или H.
          </p>
        )}
      </div>
    </div>
  );
}
