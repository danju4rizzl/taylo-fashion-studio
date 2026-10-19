<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Dashboard data is read/written from the browser client under RLS (owner via `owns_store`); public storefront reads go through `getStorefront` server fn with a publishable client so SSR works.
- Uploads go to the private `designs` bucket under `<uid>/` and are stored as long-lived signed URLs (workspace blocks public buckets).
- Glass/blob/page-enter styles live as `@utility` in src/styles.css; components use those instead of ad hoc colors.
