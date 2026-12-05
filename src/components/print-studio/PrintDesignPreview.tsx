import { cn } from "@/lib/utils";

interface Props {
  name: string;
  previewBg?: string;
  previewAccent?: string;
  previewText?: string | null;
  artworkUrl?: string | null;
  personalisation?: Record<string, string>;
  colour?: string;
  printArea?: string;
  artworkScale?: number;
  artworkOffsetX?: number;
  artworkOffsetY?: number;
  artworkRotation?: number;
  textColor?: string;
  textScale?: number;
  fontFamily?: "display" | "serif" | "mono";
  className?: string;
}

const COLOUR_MAP: Record<string, string> = {
  Black: "#141414",
  White: "#F3F2EE",
  Navy: "#102C54",
  Sand: "#D8C7A0",
};

const AREA_BOX: Record<string, string> = {
  front: "inset-x-[24%] top-[27%] bottom-[32%]",
  back: "inset-x-[24%] top-[27%] bottom-[32%]",
  "left-chest": "left-[52%] right-[24%] top-[28%] h-[14%]",
  sleeve: "left-[16%] right-[66%] top-[31%] h-[11%]",
};

const splitPreviewText = (value: string) => {
  const words = value.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 2) return [value.trim()];
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(" "), words.slice(mid).join(" ")];
};

export const PrintDesignPreview = ({
  name,
  previewBg = "#102C54",
  previewAccent = "#FFFFFF",
  previewText,
  artworkUrl,
  personalisation = {},
  colour = "Black",
  printArea = "front",
  artworkScale = 1,
  artworkOffsetX = 0,
  artworkOffsetY = 0,
  artworkRotation = 0,
  textColor,
  textScale = 1,
  fontFamily = "display",
  className,
}: Props) => {
  const shirt = COLOUR_MAP[colour] || COLOUR_MAP.Black;
  const isLightShirt = colour === "White" || colour === "Sand";
  const accent = isLightShirt ? previewBg : previewAccent;
  const ink = textColor || (isLightShirt ? "#141414" : "#F6F4EF");
  const muted = isLightShirt ? "rgba(20,20,20,0.58)" : "rgba(246,244,239,0.68)";
  const rule = isLightShirt ? "rgba(20,20,20,0.18)" : "rgba(246,244,239,0.22)";
  const lines = Object.values(personalisation)
    .filter((v) => String(v || "").trim())
    .slice(0, 2)
    .map((v) => String(v).trim());
  const display = (previewText || name).trim();
  const textLines = splitPreviewText(display);
  const isGeneratedDesignArt = typeof artworkUrl === "string" && artworkUrl.includes("/sb/print-uploads/design-art/");
  const fontClass = fontFamily === "serif" ? "font-serif" : fontFamily === "mono" ? "font-mono tracking-[0.02em]" : "font-display";

  return (
    <div
      className={cn("relative overflow-hidden bg-[#eceae5]", className)}
      aria-label={`Preview of ${name}`}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.7),transparent_55%),linear-gradient(180deg,#f3f1ec_0%,#e7e4dc_100%)]" />
      <div className="relative aspect-[4/5] w-full p-5 sm:p-7 flex items-center justify-center">
        <div className="relative w-full max-w-[320px] aspect-[4/5]">
          <svg viewBox="0 0 320 400" className="absolute inset-0 h-full w-full drop-shadow-[0_24px_30px_rgba(0,0,0,0.16)]" aria-hidden="true">
            <defs>
              <linearGradient id={`shirt-${colour}`} x1="0" y1="0" x2="0.35" y2="1">
                <stop offset="0%" stopColor={isLightShirt ? "#fbfaf7" : shirt} stopOpacity={isLightShirt ? "1" : "0.96"} />
                <stop offset="100%" stopColor={shirt} />
              </linearGradient>
            </defs>
            <path
              d="M95 30 L125 18 C138 40 182 40 195 18 L225 30 L300 78 L275 118 L245 100 L245 360 C245 372 236 382 224 382 L96 382 C84 382 75 372 75 360 L75 100 L45 118 L20 78 Z"
              fill={`url(#shirt-${colour})`}
              stroke={isLightShirt ? "rgba(20,20,20,0.12)" : "rgba(255,255,255,0.08)"}
              strokeWidth="1.5"
            />
            <path d="M125 18 C138 40 182 40 195 18 L185 42 C170 54 150 54 135 42 Z" fill={isLightShirt ? "rgba(20,20,20,0.04)" : "rgba(255,255,255,0.05)"} />
            <path d="M78 108 C120 94 200 94 242 108" fill="none" stroke={isLightShirt ? "rgba(20,20,20,0.04)" : "rgba(255,255,255,0.04)"} strokeWidth="14" />
          </svg>

          <div className={cn("absolute flex flex-col items-center justify-center text-center", AREA_BOX[printArea] || AREA_BOX.front)}>
            {artworkUrl ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-1 overflow-hidden">
                <div className="flex h-full w-full items-center justify-center overflow-hidden">
                  <img
                    src={artworkUrl}
                    alt={`${name} artwork`}
                    className="max-h-full w-full object-contain transition-transform duration-200"
                    style={{
                      mixBlendMode: isLightShirt && !isGeneratedDesignArt ? "multiply" : "normal",
                      filter: isLightShirt && isGeneratedDesignArt ? "invert(1) contrast(1.02)" : "contrast(1.04)",
                      transform: `translate(${artworkOffsetX}%, ${artworkOffsetY}%) rotate(${artworkRotation}deg) scale(${artworkScale})`,
                      transformOrigin: "center",
                    }}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                {lines.length > 0 && (
                  <p className="text-[9px] font-semibold uppercase tracking-[0.2em]" style={{ color: muted }}>
                    {lines.join(" · ")}
                  </p>
                )}
              </div>
            ) : (
              <div className="w-full px-2">
                <div className="mx-auto mb-4 h-px w-10" style={{ backgroundColor: accent, opacity: 0.85 }} aria-hidden="true" />
                <div className="space-y-1">
                  {textLines.map((line, i) => (
                    <p
                      key={i}
                      className={cn(fontClass, "font-extrabold uppercase tracking-[0.06em] leading-[0.92] text-balance")}
                      style={{
                        color: ink,
                        fontSize: `calc(${display.length > 20 ? "clamp(0.9rem,2.2vw,1.35rem)" : "clamp(1rem,2.6vw,1.7rem)"} * ${textScale})`,
                      }}
                    >
                      {line}
                    </p>
                  ))}
                </div>
                {lines.length > 0 ? (
                  <div className="mt-4 space-y-1.5">
                    {lines.map((line, i) => (
                      <p key={i} className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.2em]" style={{ color: muted }}>
                        {line}
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="mt-4 text-[9px] font-semibold uppercase tracking-[0.28em]" style={{ color: muted }}>
                    SB Print Studio
                  </p>
                )}
                <div className="mx-auto mt-4 flex items-center justify-center gap-3" aria-hidden="true">
                  <span className="h-px w-7" style={{ backgroundColor: rule }} />
                  <span className="h-1 w-1 rounded-full" style={{ backgroundColor: accent }} />
                  <span className="h-px w-7" style={{ backgroundColor: rule }} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
