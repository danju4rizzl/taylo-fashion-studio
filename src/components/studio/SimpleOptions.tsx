import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { allOptions, settingLabels, simpleKeys, type StudioSettings } from "@/lib/studio-settings";

type Props = {
  settings: StudioSettings;
  onChange: (settings: StudioSettings) => void;
  disabled: boolean;
};

/** The quick view: a few plain rows of buttons, one tap each. */
export function SimpleOptions({ settings, onChange, disabled }: Props) {
  return (
    <div className="space-y-5">
      {simpleKeys.map((key) => (
        <fieldset key={key} disabled={disabled}>
          <legend className="mb-2 text-sm font-medium">{settingLabels[key]}</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {allOptions[key].map((value) => (
              <Button
                key={value}
                type="button"
                variant="outline"
                aria-pressed={settings[key] === value}
                onClick={() => onChange({ ...settings, [key]: value })}
                className={`h-12 min-w-0 whitespace-normal rounded-2xl px-2 text-sm ${settings[key] === value ? "border-foreground bg-secondary ring-1 ring-ring" : "glass"}`}
              >
                {value}
                {settings[key] === value && <Check className="shrink-0" />}
              </Button>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
