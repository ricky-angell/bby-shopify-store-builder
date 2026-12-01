# BBY Shopify Store Builder

A free tool from **Built By You Academy**. Students answer a few guided questions (store name, audience, products, collections, brand colors, homepage sections) and get a **storefront blueprint**:

- Main menu and footer menu, with the Shopify link for each item
- Homepage section order, named like Shopify's free Dawn theme (Image banner, Featured collection, Multicolumn and so on), with ready-to-paste text for each
- Collection descriptions with SEO title and description and character counts
- Product description drafts that use only the facts the student typed, with [brackets] for supplier details
- About, Contact and FAQ page text, plus shipping and refund policy drafts (clearly labeled as not legal advice)
- Theme color settings, with a WCAG readability check
- A step-by-step "do it in this order" checklist for the Shopify admin

Every block has a **Copy** button. Students can download a **project file** (`.bbystore.json`, which they can reopen later), the blueprint as **Markdown text**, or a **printable HTML** blueprint.

**Optional AI helper:** the tool writes a prompt with the student's answers for their own ChatGPT or Claude chat. The student pastes the AI's JSON answer back in, and the tool fills it into the blueprint, marked "AI draft. Check it." The tool itself never calls an AI service and needs no API keys or account.

## What it does NOT do
- No Shopify connection, sync or login
- No automatic installation of products, pages, menus or sections
- No theme file or theme ZIP

Students copy each piece into Shopify themselves. The blueprint tells them where each piece goes.

## Privacy
Everything runs in the browser. Projects save in the student's browser (localStorage). Nothing is uploaded, and the page makes no outside network requests.

## Files
- `index.html`: the page and styles (BBY navy and gold, matching the E-Book Builder)
- `app.js`: questions, blueprint writer, readability check, downloads, AI prompt and paste-back parser
- `.nojekyll`: tells GitHub Pages to serve the files as they are

## Hosting (GitHub Pages, free, no build step)
1. On GitHub, create a new **public** repository named `bby-shopify-store-builder` under `ricky-angell`. Leave "Add a README" unchecked.
2. Upload `index.html`, `app.js`, `README.md` and `.nojekyll` (Add file → Upload files), then commit to `main`.
3. Go to Settings → Pages → Build and deployment. Source: **Deploy from a branch**. Branch: **main**, folder **/ (root)**. Save.
4. After a minute or two, the tool is live at https://ricky-angell.github.io/bby-shopify-store-builder/

To update it, edit the files and commit to `main`. Pages republishes on its own.
