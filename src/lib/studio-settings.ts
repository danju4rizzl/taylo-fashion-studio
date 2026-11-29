/** Always set: every photoshoot needs these. */
export const studioOptions = {
  model: ["Female", "Male"],
  age: ["18–25", "26–35", "36–50", "50+"],
  background: ["Studio", "City street", "Garden", "Beach", "Rooftop", "Runway"],
  pose: ["Standing", "Walking", "Seated", "Editorial"],
  framing: ["Full body", "Three-quarter", "Close-up"],
} as const;

/** Optional finishing touches; left out of the prompt unless the designer picks one. */
export const extraOptions = {
  lighting: ["Soft daylight", "Golden hour", "Studio flash", "Evening glow"],
  mood: ["Elegant", "Playful", "Bold", "Minimal"],
  hair: ["Natural", "Braids", "Headwrap", "Short crop"],
  footwear: ["Heels", "Sandals", "Sneakers", "Formal shoes"],
  accessory: ["Gold jewellery", "Beads", "Handbag", "Sunglasses"],
} as const;

export type RequiredKey = keyof typeof studioOptions;
export type ExtraKey = keyof typeof extraOptions;
export type SettingKey = RequiredKey | ExtraKey;
export type StudioSettings = Record<RequiredKey, string> & Partial<Record<ExtraKey, string>>;

export const allOptions: Record<SettingKey, readonly string[]> = { ...studioOptions, ...extraOptions };

export const settingLabels: Record<SettingKey, string> = {
  model: "Model",
  age: "Age",
  background: "Background",
  pose: "Pose / stance",
  framing: "Framing",
  lighting: "Lighting",
  mood: "Mood",
  hair: "Hair",
  footwear: "Footwear",
  accessory: "Accessory",
};

/** How the builder groups the choices, in the order a new designer would make them. */
export const studioCategories: { id: string; label: string; help: string; keys: SettingKey[] }[] = [
  { id: "model", label: "Model", help: "Who wears your design.", keys: ["model", "age", "hair"] },
  { id: "scene", label: "Scene", help: "Where the photo is taken and how it is lit.", keys: ["background", "lighting", "mood"] },
  { id: "shot", label: "Shot", help: "How the model stands and how close the camera is.", keys: ["pose", "framing"] },
  { id: "style", label: "Styling", help: "Optional extras. Your garment itself is never changed.", keys: ["footwear", "accessory"] },
];

export const defaultStudioSettings: StudioSettings = { model: "Female", age: "26–35", background: "Studio", pose: "Standing", framing: "Full body" };

/** The only choices in the Simple view; everything else keeps its default. */
export const simpleKeys: RequiredKey[] = ["model", "background", "framing"];

/** Drops Pro-only choices, so nothing the designer can't see reaches the prompt. */
export function simpleSettings(settings: StudioSettings): StudioSettings {
  const result = { ...defaultStudioSettings };
  for (const key of simpleKeys) result[key] = settings[key];
  return result;
}

const extraPrompt: Record<ExtraKey, (value: string) => string> = {
  lighting: (v) => `${v} lighting`,
  mood: (v) => `${v} mood`,
  hair: (v) => `${v} hairstyle`,
  footwear: (v) => `wearing ${v}`,
  accessory: (v) => `styled with ${v}`,
};

export function settingsPrompt(settings: StudioSettings, custom: string = "") {
  const invalid = () => new Error("Choose a valid photoshoot setting.");
  for (const key of Object.keys(studioOptions) as RequiredKey[]) {
    if (!(studioOptions[key] as readonly string[]).includes(settings[key])) throw invalid();
  }
  const extras = (Object.keys(extraOptions) as ExtraKey[]).flatMap((key) => {
    const value = settings[key];
    if (!value) return [];
    if (!(extraOptions[key] as readonly string[]).includes(value)) throw invalid();
    return [extraPrompt[key](value.toLowerCase())];
  });
  const base = `Adult ${settings.model.toLowerCase()} fashion model, age ${settings.age}; ${settings.background.toLowerCase()} background; ${settings.pose.toLowerCase()} pose; ${settings.framing.toLowerCase()} framing.`;
  return `${base}${extras.length ? ` ${extras.join("; ")}.` : ""}${custom.trim() ? ` Additional direction: ${custom.trim().slice(0, 1000)}` : ""}`;
}
export function canUsePrivatePhotos(plan: string | undefined | null) { return plan === "pro"; }
export function resolveVisibility(plan: string | undefined | null, requested: string) {
  if (requested !== "public" && requested !== "private") throw new Error("Choose public or private.");
  if (requested === "private" && !canUsePrivatePhotos(plan)) throw new Error("Private photos are available on Pro.");
  return requested;
}
