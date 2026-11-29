// Small drawn examples for the studio choices. Plain SVG: no image downloads, no AI cost.
import type { ReactNode } from "react";
import type { SettingKey } from "@/lib/studio-settings";

const SKIN = "#8a5a3c";
const CLOTH = "#2f3a55";

function Frame({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <svg
      viewBox="0 0 80 100"
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full"
      aria-hidden={label ? undefined : true}
      aria-label={label}
    >
      {children}
    </svg>
  );
}

/** Backdrop drawings, also used full size behind the live preview. */
export function SceneArt({ scene }: { scene: string }) {
  switch (scene) {
    case "City street":
      return (
        <Frame>
          <rect width="80" height="100" fill="#c9d3dd" />
          <path d="M0 30h18v48H0zM20 16h20v62H20zM44 38h14v40H44zM60 24h20v54H60z" fill="#7d8794" />
          <path
            d="M24 22h4v5h-4zM32 22h4v5h-4zM24 34h4v5h-4zM32 34h4v5h-4zM64 30h4v5h-4zM72 30h4v5h-4z"
            fill="#f4e6b0"
          />
          <rect y="76" width="80" height="24" fill="#4b5058" />
          <path d="M8 90h14M34 90h14M60 90h14" stroke="#fff" strokeWidth="2" />
        </Frame>
      );
    case "Garden":
      return (
        <Frame>
          <rect width="80" height="100" fill="#dcebd2" />
          <circle cx="12" cy="52" r="22" fill="#7ea36b" />
          <circle cx="68" cy="48" r="24" fill="#6b925a" />
          <circle cx="40" cy="62" r="18" fill="#93b57c" />
          <rect y="70" width="80" height="30" fill="#5f8249" />
          <g fill="#f2b8c6">
            <circle cx="10" cy="80" r="3" />
            <circle cx="64" cy="86" r="3" />
            <circle cx="30" cy="92" r="2.5" />
          </g>
        </Frame>
      );
    case "Beach":
      return (
        <Frame>
          <rect width="80" height="100" fill="#bfe3f5" />
          <circle cx="62" cy="20" r="9" fill="#ffd66b" />
          <rect y="48" width="80" height="22" fill="#4fa6c9" />
          <path d="M0 66q10-5 20 0t20 0t20 0t20 0v34H0z" fill="#e9d3a4" />
        </Frame>
      );
    case "Rooftop":
      return (
        <Frame>
          <rect width="80" height="100" fill="#f3c9a0" />
          <path d="M0 54h12v-8h10v14h14V44h10v18h12V50h10v12h12v16H0z" fill="#a8726a" />
          <rect y="72" width="80" height="28" fill="#6d5a57" />
          <path
            d="M0 72h80M8 72V60M24 72V60M40 72V60M56 72V60M72 72V60M0 60h80"
            stroke="#2e2624"
            strokeWidth="1.5"
          />
        </Frame>
      );
    case "Runway":
      return (
        <Frame>
          <rect width="80" height="100" fill="#17171c" />
          <path d="M30 40h20l20 60H10z" fill="#e8e5df" />
          <g fill="#fff4c2">
            <circle cx="10" cy="16" r="3" />
            <circle cx="40" cy="10" r="3" />
            <circle cx="70" cy="16" r="3" />
          </g>
          <path d="M10 16l16 40H0zM70 16l10 40H54z" fill="#fff4c2" opacity="0.16" />
        </Frame>
      );
    default:
      return (
        <Frame>
          <rect width="80" height="100" fill="#efece7" />
          <rect y="74" width="80" height="26" fill="#d6d1ca" />
          <ellipse cx="40" cy="34" rx="30" ry="34" fill="#fff" opacity="0.6" />
        </Frame>
      );
  }
}

/** A simple model figure showing the stance. */
export function PoseFigure({ pose }: { pose: string }) {
  const limbs =
    pose === "Walking"
      ? { legs: "M37 62L28 90M43 62l12 27", arms: "M33 34l-9 20M47 34l10 18" }
      : pose === "Seated"
        ? { legs: "M37 62h18v24M43 66h16v20", arms: "M33 34l2 24M47 34l10 20" }
        : pose === "Editorial"
          ? { legs: "M37 62l-8 28M43 62l5 28", arms: "M33 34L20 48l13 10M47 34l14-6-6-14" }
          : { legs: "M37 62v28M43 62v28", arms: "M33 34l-4 26M47 34l4 26" };
  return (
    <g strokeLinecap="round" fill="none">
      {pose === "Seated" && (
        <path d="M26 68h22M28 68v24M46 68v24" stroke="#9a948b" strokeWidth="3" />
      )}
      <path d={limbs.legs} stroke={SKIN} strokeWidth="5" />
      <path d={limbs.arms} stroke={SKIN} strokeWidth="4" />
      <path d="M33 30h14l5 36H28z" fill={CLOTH} />
      <circle cx="40" cy="20" r="8" fill={SKIN} />
    </g>
  );
}

const LIGHT: Record<string, [string, string]> = {
  "Soft daylight": ["#ffffff", "#cfd8e3"],
  "Golden hour": ["#ffe3a3", "#d2792f"],
  "Studio flash": ["#ffffff", "#5d636d"],
  "Evening glow": ["#b9a2e0", "#2b2350"],
};
const MOOD: Record<string, string[]> = {
  Elegant: ["#1f1d2b", "#c9b27c", "#efe8d8"],
  Playful: ["#ff6f91", "#ffc75f", "#4dd4c6"],
  Bold: ["#d7263d", "#111111", "#f46036"],
  Minimal: ["#f2f0ec", "#cfcbc4", "#8f8a82"],
};
const HAIR: Record<string, ReactNode> = {
  Natural: <circle cx="40" cy="38" r="24" fill="#1d1512" />,
  Braids: (
    <path
      d="M22 40q0-24 18-24t18 24M24 40v34M31 42v36M49 42v36M56 40v34"
      stroke="#1d1512"
      strokeWidth="6"
      strokeDasharray="5 2"
      fill="#1d1512"
    />
  ),
  Headwrap: (
    <path d="M20 42q-4-30 20-32t20 32q-20-10-40 0zM34 12q6-12 18-4-8 2-8 8z" fill="#c2552d" />
  ),
  "Short crop": <path d="M26 42q0-20 14-20t14 20q-14-9-28 0z" fill="#1d1512" />,
};

const GOLD = "#d4a02c";
const INK = "#2b2522";

/** Footwear and accessories, drawn large enough to tell apart. */
const ITEMS: Record<string, ReactNode> = {
  Heels: (
    <path d="M12 52q20 2 34 16l22 6v6H46q-8-12-20-10l-4 22h-4l-2-22q-6-6-4-18z" fill="#b3243b" />
  ),
  Sandals: (
    <g>
      <path d="M10 70q30-8 60 2v8H10z" fill="#9a6a3f" />
      <path d="M20 68q10-24 22 0M44 68q8-18 18 3" stroke={INK} strokeWidth="5" fill="none" />
    </g>
  ),
  Sneakers: (
    <g>
      <path d="M10 48h20l14 14q22 2 26 14H10z" fill="#e9e9ee" stroke={INK} strokeWidth="2" />
      <path d="M10 76h60v7H10z" fill={INK} />
      <path d="M30 54l-6 7M37 59l-6 7" stroke="#d7263d" strokeWidth="2.5" />
    </g>
  ),
  "Formal shoes": (
    <g>
      <path d="M10 52h22q8 14 24 15q14 2 14 12H10z" fill={INK} />
      <path d="M10 79h60v4H10zM10 83h14v5H10z" fill="#5b4636" />
    </g>
  ),
  "Gold jewellery": (
    <g fill="none" stroke={GOLD} strokeWidth="4">
      <path d="M16 28q24 44 48 0" />
      <circle cx="40" cy="58" r="7" fill={GOLD} />
      <circle cx="22" cy="78" r="8" />
      <circle cx="58" cy="78" r="8" />
    </g>
  ),
  Beads: (
    <g>
      {Array.from({ length: 14 }, (_, i) => {
        const angle = (i / 14) * Math.PI * 2;
        return (
          <circle
            key={i}
            cx={40 + 24 * Math.cos(angle)}
            cy={52 + 28 * Math.sin(angle)}
            r="6"
            fill={["#d7263d", "#1d6f8a", GOLD][i % 3]}
          />
        );
      })}
    </g>
  ),
  Handbag: (
    <g>
      <path d="M26 46q0-24 14-24t14 24" fill="none" stroke={INK} strokeWidth="4" />
      <path d="M16 44h48l5 40H11z" fill="#8c4a2f" />
      <rect x="34" y="52" width="12" height="7" rx="2" fill={GOLD} />
    </g>
  ),
  Sunglasses: (
    <g fill={INK} stroke={INK} strokeWidth="4">
      <circle cx="24" cy="52" r="13" />
      <circle cx="56" cy="52" r="13" />
      <path d="M36 48q4-5 8 0M11 49L4 42M69 49l7-7" fill="none" />
    </g>
  ),
};

/** The picture shown on each choice. */
export function OptionArt({ setting, value }: { setting: SettingKey; value: string }) {
  if (setting === "background") return <SceneArt scene={value} />;
  if (setting === "pose")
    return (
      <Frame>
        <rect width="80" height="100" fill="#efece7" />
        <PoseFigure pose={value} />
      </Frame>
    );
  if (setting === "framing") {
    const box =
      value === "Full body"
        ? [14, 6, 52, 90]
        : value === "Three-quarter"
          ? [16, 8, 48, 66]
          : [22, 8, 36, 36];
    return (
      <Frame>
        <rect width="80" height="100" fill="#efece7" />
        <PoseFigure pose="Standing" />
        <rect
          x={box[0]}
          y={box[1]}
          width={box[2]}
          height={box[3]}
          fill="none"
          stroke="#111"
          strokeWidth="2.5"
          strokeDasharray="6 3"
          rx="3"
        />
      </Frame>
    );
  }
  if (setting === "model" || setting === "age") {
    const male = value === "Male";
    return (
      <Frame>
        <rect width="80" height="100" fill="#efece7" />
        {setting === "model" ? (
          <>
            {!male && <circle cx="40" cy="30" r="17" fill="#1d1512" />}
            <circle cx="40" cy="34" r="13" fill={SKIN} />
            {male && <path d="M27 32q1-15 13-15t13 15q-13-7-26 0z" fill="#1d1512" />}
            <path
              d={male ? "M16 100q2-46 24-46t24 46z" : "M22 100q2-44 18-44t18 44z"}
              fill={CLOTH}
            />
          </>
        ) : (
          <text x="40" y="58" textAnchor="middle" fontSize="22" fontWeight="700" fill={CLOTH}>
            {value}
          </text>
        )}
      </Frame>
    );
  }
  if (setting === "lighting") {
    const [inner, outer] = LIGHT[value] ?? LIGHT["Soft daylight"]!;
    const id = `light-${value.replace(/\W/g, "")}`;
    return (
      <Frame>
        <radialGradient id={id} cx="35%" cy="28%" r="80%">
          <stop offset="0" stopColor={inner} />
          <stop offset="1" stopColor={outer} />
        </radialGradient>
        <rect width="80" height="100" fill={`url(#${id})`} />
      </Frame>
    );
  }
  if (setting === "mood")
    return (
      <Frame>
        {(MOOD[value] ?? MOOD["Minimal"]!).map((colour, i) => (
          <rect key={colour} x={i * 26.7} width="27" height="100" fill={colour} />
        ))}
      </Frame>
    );
  if (setting === "hair")
    return (
      <Frame>
        <rect width="80" height="100" fill="#efece7" />
        {value === "Natural" && HAIR["Natural"]}
        <circle cx="40" cy="48" r="17" fill={SKIN} />
        {value !== "Natural" && HAIR[value]}
        <path d="M20 100q4-30 20-30t20 30z" fill={CLOTH} />
      </Frame>
    );
  return (
    <Frame>
      <rect width="80" height="100" fill="#efece7" />
      {ITEMS[value]}
    </Frame>
  );
}
