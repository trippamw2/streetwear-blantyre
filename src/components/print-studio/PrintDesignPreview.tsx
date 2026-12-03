import { cn } from "@/lib/utils";

interface Props {
  name: string;
  previewBg?: string;
  previewAccent?: string;
  previewText?: string | null;
  personalisation?: Record<string, string>;
  colour?: string;
  className?: string;
}

const COLOUR_MAP: Record<string, string> = {
  Black: "#111111",
  White: "#F5F5F5",
  Navy: "#102C54",
  Sand: "#D8C7A0",
};

export const PrintDesignPreview = ({
  name,
  previewBg = "#102C54",
  previewAccent = "#FFFFFF",
  previewText,
  personalisation = {},
  colour = "Black",
  className,
}: Props) => {
  const shirt = COLOUR_MAP[colour] || COLOUR_MAP.Black;
  const isLightShirt = colour === "White" || colour === "Sand";
  const ink = isLightShirt ? "#111111" : previewAccent;
  const sub = isLightShirt ? "rgba(17,17,17,0.7)" : "rgba(255,255,255,0.75)";
  const lines = Object.values(personalisation).filter((v) => String(v || "").trim()).slice(0, 3);

  return (
    <div
      className={cn("relative overflow-hidden rounded-2xl border border-black/10 bg-[#f6f6f4]", className)}
      aria-label={`Preview of ${name}`}
    >
      <div className="aspect-[4/5] w-full p-6 sm:p-8 flex items-center justify-center">
        {/* T-shirt silhouette */}
        <div className="relative w-full max-w-[320px] aspect-[4/5]">
          <svg viewBox="0 0 320 400" className="absolute inset-0 h-full w-full drop-shadow-xl" aria-hidden="true">
            <path
              d="M95 30 L125 18 C138 40 182 40 195 18 L225 30 L300 78 L275 118 L245 100 L245 360 C245 372 236 382 224 382 L96 382 C84 382 75 372 75 360 L75 100 L45 118 L20 78 Z"
              fill={shirt}
              stroke={isLightShirt ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.08)"}
              strokeWidth="2"
            />
            <path d="M125 18 C138 40 182 40 195 18 L185 42 C170 54 150 54 135 42 Z" fill={isLightShirt ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.06)"} />
          </svg>
          {/* Print area */}
          <div className="absolute inset-x-[22%] top-[24%] bottom-[28%] flex flex-col items-center justify-center text-center px-2">
            <div
              className="w-full rounded-lg px-3 py-4 sm:px-4 sm:py-6"
              style={{ backgroundColor: isLightShirt ? previewBg : "transparent" }}
            >
              <p
                className="font-display font-extrabold uppercase tracking-[0.08em] leading-[0.95] text-balance"
                style={{ color: isLightShirt ? previewAccent : ink, fontSize: "clamp(1rem, 2.8vw, 1.7rem)" }}
              >
                {previewText || name}
              </p>
              {lines.length > 0 && (
                <div className="mt-3 space-y-1">
                  {lines.map((line, i) => (
                    <p key={i} className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: isLightShirt ? "rgba(255,255,255,0.82)" : sub }}>
                      {line}
                    </p>
                  ))}
                </div>
              )}
              <div className="mt-4 flex items-center justify-center gap-2" aria-hidden="true">
                <span className="h-px w-8" style={{ backgroundColor: isLightShirt ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.2)" }} />
                <span className="text-[9px] font-bold tracking-[0.28em] uppercase" style={{ color: isLightShirt ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.45)" }}>SB</span>
                <span className="h-px w-8" style={{ backgroundColor: isLightShirt ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.2)" }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
