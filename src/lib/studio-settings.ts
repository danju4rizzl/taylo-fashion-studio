export const studioOptions = {
  model: ["Female", "Male"],
  age: ["18–25", "26–35", "36–50", "50+"],
  background: ["Studio", "City street", "Garden", "Beach"],
  pose: ["Standing", "Walking", "Seated", "Editorial"],
  framing: ["Full body", "Three-quarter", "Close-up"],
} as const;
export type StudioSettings = { [K in keyof typeof studioOptions]: string };
export const defaultStudioSettings: StudioSettings = { model: "Female", age: "26–35", background: "Studio", pose: "Standing", framing: "Full body" };
export function settingsPrompt(settings: StudioSettings, custom: string = "") {
  for (const key of Object.keys(studioOptions) as (keyof StudioSettings)[]) {
    if (!(studioOptions[key] as readonly string[]).includes(settings[key])) throw new Error("Choose a valid photoshoot setting.");
  }
  return `Adult ${settings.model.toLowerCase()} fashion model, age ${settings.age}; ${settings.background.toLowerCase()} background; ${settings.pose.toLowerCase()} pose; ${settings.framing.toLowerCase()} framing.${custom.trim() ? ` Additional direction: ${custom.trim().slice(0, 1000)}` : ""}`;
}
export function canUsePrivatePhotos(plan: string | undefined | null) { return plan === "pro"; }
export function resolveVisibility(plan: string | undefined | null, requested: string) {
  if (requested !== "public" && requested !== "private") throw new Error("Choose public or private.");
  if (requested === "private" && !canUsePrivatePhotos(plan)) throw new Error("Private photos are available on Pro.");
  return requested;
}