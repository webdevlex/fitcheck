# fitcheck

Try on outfits from your real wardrobe without the pile of clothes on the floor.

Each item is a flat lay photo. You adjust its proportions with knobs and checkboxes (width, length,
sleeves, cuffed, tucked, open/closed) until it matches the real thing, and save each setting as a
**variation**. Outfits are built by layering those variations on a photo of you.

## Run it

```sh
npm install
npm run dev
```

Open http://localhost:5173. `npm run dev` starts two things: the web app (Vite, port 5173) and a small
local server (port 5174) that saves everything to `data/` in this folder.

```
data/
  me.jpg, me.json                 your photo + the body points clothes snap to
  outfits.json                    saved outfits (one can be the default)
  items/<id>/item.json            name, category, colors, era, brand, material, tags, variations
  items/<id>/flatlay.png          background-removed flat lay
  items/<id>/variants/<vid>.png   the image used on the figure
```

`data/` is not committed to git. Back it up if you care about it.

## Adding an item

1. **Photo**: a flat lay shot from straight above. The background is removed in your browser
   (the cutout model downloads once, ~40 MB). Photos that are already transparent are used as is.
2. **Details**: name, colors, era, brand, material, tags (all searchable and filterable).
3. **Fit points**: tap two spots, such as the shoulder seams or waistband corners. They snap onto the
   matching points on your body, which sets the item's size and position.
4. **Variations**: move the knobs, compare the flat preview and the on-you preview, then save. Use
   "+ New variation" to copy the current settings, change one thing (cuffed, tucked, open), and save again.

## Layering

Bottom to top: socks, shoes, tucked shirt, pants, belt, untucked shirt, jacket, scarf, accessories, hat.
A closed jacket covers the shirt; an open one has a see-through front, so the shirt shows. See
`src/render/layers.ts`.

## Code map

- `src/categories.ts`: categories, their knobs, and which body points they snap to
- `src/render/warp.ts`: the 2D knob preview (width ramps, length, sleeves, cuff, tuck, open front)
- `src/render/place.ts`: snapping an item's two points onto your body points
- `src/render/layers.ts`: stacking order
- `src/generate.ts`: **AI generation stub**. For now it returns the 2D preview. This is where an image
  model goes (phase 3); the server will hold the API key.
- `server/index.ts`: JSON + image storage API

## Tests

```sh
npm test        # layering, search/filter, warp + placement math
npm run build   # type-check + production build
```

## Notes

Background removal uses `@imgly/background-removal`, which is AGPL-licensed. That's fine for
personal use; revisit it before distributing the app.
