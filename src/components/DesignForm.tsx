import { useState } from "react";
import { ImagePlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GarmentAssistant } from "@/components/GarmentAssistant";
import { Help } from "@/components/Help";
import { CURRENCIES } from "@/lib/format";
import { uploadImage } from "@/lib/data";

export const ALL_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "One size"];

export type DesignValues = { name: string; price: string; currency: string; sizes: string[]; image?: string; description: string };

export const emptyDesign: DesignValues = { name: "", price: "", currency: "NGN", sizes: ["S", "M", "L"], description: "" };

export function DesignForm({ value, onChange }: { value: DesignValues; onChange: (v: DesignValues) => void }) {
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const set = (p: Partial<DesignValues>) => onChange({ ...value, ...p });

  const pick = async (f?: File) => {
    if (!f) return;
    setFile(f);
    setUploading(true);
    try {
      set({ image: await uploadImage(f) });
    } catch (e) {
      toast.error((e as Error).message);
    }
    setUploading(false);
  };

  return (
    <div className="space-y-5">
      <label className="glass relative flex aspect-[4/3] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-3xl text-sm text-muted-foreground transition hover:bg-accent focus-within:ring-2 focus-within:ring-ring">
        {value.image ? (
          <img src={value.image} alt="Your design" className="absolute inset-0 h-full w-full object-cover" />
        ) : uploading ? (
          <><Loader2 className="mb-2 h-6 w-6 animate-spin" />Uploading…</>
        ) : (
          <><ImagePlus className="mb-2 h-7 w-7" />Tap to add a photo<span className="mt-1 text-xs">A photo on a hanger or laid flat works best</span></>
        )}
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
      </label>
      {value.image && <GarmentAssistant key={value.image} source={file ?? value.image} onApply={set} />}
      <div className="space-y-1.5">
        <Label htmlFor="dname">Design name</Label>
        <Input id="dname" className="h-11 rounded-xl" value={value.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Ọ̀ṣun Wrap Dress" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="price">Price</Label>
        <div className="flex gap-2">
          <select aria-label="Currency" value={value.currency} onChange={(e) => set({ currency: e.target.value })} className="h-11 rounded-xl border border-input bg-transparent px-3 text-sm">
            {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <Input id="price" inputMode="numeric" className="h-11 flex-1 rounded-xl" value={value.price} onChange={(e) => set({ price: e.target.value.replace(/[^0-9]/g, "") })} placeholder="45000" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="flex items-center gap-1"><Label>Sizes</Label><Help text="Tap the sizes you can make. Customers can only pick from these." /></div>
        <div className="flex flex-wrap gap-2">
          {ALL_SIZES.map((s) => {
            const on = value.sizes.includes(s);
            return (
              <button key={s} type="button" aria-pressed={on} onClick={() => set({ sizes: on ? value.sizes.filter((x) => x !== s) : [...value.sizes, s] })}
                className={`h-11 min-w-11 rounded-full border px-4 text-sm transition active:scale-95 ${on ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-accent"}`}>
                {s}
              </button>
            );
          })}
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="desc">Short description (optional)</Label>
        <textarea id="desc" rows={3} className="w-full rounded-xl border border-input bg-transparent p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" value={value.description} onChange={(e) => set({ description: e.target.value })} placeholder="Fabric, fit, how to care for it…" />
      </div>
    </div>
  );
}
