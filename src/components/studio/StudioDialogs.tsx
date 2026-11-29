import { useEffect, useState } from "react";
import { Globe, HelpCircle, Lock, Shirt, SlidersHorizontal, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const GUIDE_KEY = "taylo.studio.guide-seen";

const STEPS = [
  {
    icon: Shirt,
    title: "Pick your design",
    text: "Choose one of your garment photos. A clear, well lit photo gives the best result.",
  },
  {
    icon: SlidersHorizontal,
    title: "Build the scene",
    text: "Use Simple for three quick choices, or Pro for model, scene, shot and styling. The live preview changes as you go, and costs nothing.",
  },
  {
    icon: Sparkles,
    title: "Generate",
    text: "One AI photo uses one credit. It is saved to My photos, where you can download it or add it to your design.",
  },
];

/** Opens by itself on a first visit, and again from the "How it works" button. */
export function StudioGuide() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      if (!localStorage.getItem(GUIDE_KEY)) setOpen(true);
    } catch {
      // storage blocked: the button still opens it
    }
  }, []);
  const change = (next: boolean) => {
    setOpen(next);
    if (next) return;
    try {
      localStorage.setItem(GUIDE_KEY, "1");
    } catch {
      // shown again next visit
    }
  };
  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        <HelpCircle />
        How it works
      </Button>
      <Dialog open={open} onOpenChange={change}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl">
          <DialogHeader>
            <DialogTitle>Your photoshoot in 3 steps</DialogTitle>
            <DialogDescription>Turn a garment photo into a fashion photo.</DialogDescription>
          </DialogHeader>
          <ol className="space-y-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex gap-3 rounded-2xl bg-secondary p-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                  <step.icon className="h-5 w-5" />
                </span>
                <span>
                  <span className="block text-sm font-medium">
                    {i + 1}. {step.title}
                  </span>
                  <span className="block text-sm text-muted-foreground">{step.text}</span>
                </span>
              </li>
            ))}
          </ol>
          <DialogFooter>
            <Button type="button" className="h-11" onClick={() => change(false)}>
              Start creating
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

type ConfirmProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  image?: string | undefined;
  name?: string | undefined;
  summary: string[];
  credits: number;
  isPrivate: boolean;
};

/** Last look before a credit is spent, and a clear warning when the photo will be public. */
export function ConfirmShoot({
  open,
  onOpenChange,
  onConfirm,
  image,
  name,
  summary,
  credits,
  isPrivate,
}: ConfirmProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle>Ready to create your photo?</DialogTitle>
          <DialogDescription>
            This uses 1 of your {credits} AI photos. If it fails, the credit is returned.
          </DialogDescription>
        </DialogHeader>
        <div className="flex gap-3">
          {image && (
            <img
              src={image}
              alt={name ?? "Your design"}
              className="h-28 w-20 shrink-0 rounded-xl object-cover"
            />
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{name}</p>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {summary.map((item) => (
                <li key={item} className="rounded-full bg-secondary px-3 py-1 text-xs">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="flex gap-2 rounded-2xl bg-secondary p-3 text-sm">
          {isPrivate ? (
            <Lock className="h-4 w-4 shrink-0" />
          ) : (
            <Globe className="h-4 w-4 shrink-0" />
          )}
          {isPrivate
            ? "Only you will see this photo."
            : "This photo will appear in the public gallery. Make sure anyone shown in your design photo agrees."}
        </p>
        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-11"
            onClick={() => onOpenChange(false)}
          >
            Keep editing
          </Button>
          <Button type="button" className="h-11" onClick={onConfirm}>
            <Sparkles />
            Create photo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
