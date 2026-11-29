import { useState } from "react";
import { ArrowRight, Check, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  allOptions,
  extraOptions,
  settingLabels,
  studioCategories,
  type SettingKey,
  type StudioSettings,
} from "@/lib/studio-settings";
import { OptionArt } from "./art";

type Props = {
  settings: StudioSettings;
  onChange: (settings: StudioSettings) => void;
  note: string;
  onNote: (note: string) => void;
  disabled: boolean;
};

const isOptional = (key: SettingKey) => key in extraOptions;

/** The scene builder: one category at a time, every choice shown as a picture. */
export function OptionBuilder({ settings, onChange, note, onNote, disabled }: Props) {
  const [step, setStep] = useState(0);
  const category = studioCategories[step]!;
  const next = studioCategories[step + 1];

  const choose = (key: SettingKey, value: string) => {
    const updated = { ...settings, [key]: value };
    // Tapping a chosen optional extra again removes it.
    if (isOptional(key) && settings[key] === value) delete updated[key];
    onChange(updated);
  };

  return (
    <fieldset disabled={disabled} className="min-w-0">
      <div
        className="grid grid-cols-2 gap-2 sm:grid-cols-4"
        role="tablist"
        aria-label="Scene settings"
      >
        {studioCategories.map((item, i) => (
          <Button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={i === step}
            variant={i === step ? "default" : "outline"}
            className="h-auto min-w-0 flex-col items-start gap-0.5 rounded-2xl px-3 py-2 text-left"
            onClick={() => setStep(i)}
          >
            <span className="text-sm">
              {i + 1}. {item.label}
            </span>
            <span className="w-full truncate text-xs font-normal opacity-70">
              {item.keys
                .map((key) => settings[key])
                .filter(Boolean)
                .join(", ") || "Optional"}
            </span>
          </Button>
        ))}
      </div>

      <div role="tabpanel" className="glass mt-4 space-y-5 rounded-3xl p-4">
        <p className="text-sm text-muted-foreground">{category.help}</p>
        {category.keys.map((key) => (
          <div key={key}>
            <p className="mb-2 flex items-center gap-2 text-sm font-medium">
              {settingLabels[key]}
              {isOptional(key) && (
                <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-normal text-muted-foreground">
                  Optional
                </span>
              )}
            </p>
            <div
              className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6"
              role="group"
              aria-label={settingLabels[key]}
            >
              {allOptions[key].map((value) => {
                const chosen = settings[key] === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={chosen}
                    onClick={() => choose(key, value)}
                    className={`lift group cursor-pointer overflow-hidden rounded-2xl border-2 bg-card text-left focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60 ${chosen ? "border-foreground" : "border-transparent"}`}
                  >
                    <span className="relative block aspect-[4/5] overflow-hidden">
                      <OptionArt setting={key} value={value} />
                      {chosen && (
                        <span className="absolute right-1.5 top-1.5 rounded-full bg-primary p-1 text-primary-foreground">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </span>
                    <span className="block px-1.5 py-1.5 text-center text-xs leading-tight">
                      {value}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {category.id === "style" && (
          <label className="block">
            <span className="mb-2 flex items-center gap-2 text-sm font-medium">
              <Wand2 className="h-4 w-4" />
              Your own direction
              <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-normal text-muted-foreground">
                Optional
              </span>
            </span>
            <Textarea
              aria-label="Custom prompt"
              value={note}
              onChange={(e) => onNote(e.target.value)}
              maxLength={1000}
              placeholder="For example: holding a woven fan, looking over the shoulder"
              className="min-h-24 rounded-2xl"
            />
          </label>
        )}

        {next && (
          <Button
            type="button"
            variant="outline"
            className="h-11"
            onClick={() => setStep(step + 1)}
          >
            Next: {next.label}
            <ArrowRight />
          </Button>
        )}
      </div>
    </fieldset>
  );
}
