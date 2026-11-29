import { Link } from "@tanstack/react-router";
import { Check, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const PERKS = ["Boutique, Lookbook and Magazine store layouts", "200 AI photos every month", "Lower fee: 2% per sale instead of 5%", "Private designs and photos"];

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  text: string;
  /** Optional: let the user keep trying the feature in a preview. */
  onPreview?: () => void;
};

export function UpgradeDialog({ open, onOpenChange, title, text, onPreview }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-strong rounded-3xl sm:max-w-md">
        <DialogHeader>
          <span className="mb-1 grid h-11 w-11 place-items-center rounded-full bg-primary text-primary-foreground"><Sparkles className="h-5 w-5" /></span>
          <DialogTitle className="text-2xl">{title}</DialogTitle>
          <DialogDescription>{text}</DialogDescription>
        </DialogHeader>
        <ul className="space-y-2 text-sm">
          {PERKS.map((p) => <li key={p} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0" />{p}</li>)}
        </ul>
        <DialogFooter className="gap-2 sm:flex-col sm:space-x-0">
          <Button asChild size="lg" className="w-full"><Link to="/" hash="pricing">Upgrade to Pro</Link></Button>
          {onPreview && <Button variant="outline" size="lg" className="w-full" onClick={() => { onPreview(); onOpenChange(false); }}>Try it in the preview first</Button>}
          <Button variant="ghost" className="w-full" onClick={() => onOpenChange(false)}>Not now</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
