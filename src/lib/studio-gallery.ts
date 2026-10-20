import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { uid } from "@/lib/data";
import { getPublicPhotos } from "@/lib/studio-gallery.functions";
export const publicPhotosQuery = queryOptions({ queryKey: ["public-photos"], queryFn: () => getPublicPhotos() });
export const myPhotosQuery = queryOptions({ queryKey: ["studio-history"], queryFn: async () => {
  const id = await uid();
  if (!id) return [];
  const { data, error } = await supabase.from("ai_generations").select("*").eq("designer_id", id).eq("status", "done").order("created_at", { ascending: false });
  if (error) throw error;
  return Promise.all((data ?? []).map(async photo => {
    let url = photo.storage_path ? `/api/public/studio/image/${photo.id}` : photo.result_url;
    if (photo.visibility === "private" && photo.storage_path) {
      const { data: blob } = await supabase.storage.from("designs").download(photo.storage_path);
      url = blob ? URL.createObjectURL(blob) : null;
    }
    return { ...photo, url };
  }));
} });