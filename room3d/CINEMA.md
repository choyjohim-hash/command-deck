# Cinematic campus preview

Run `node room3d/build-cinema.mjs` from the portfolio root with the existing dist assets and room3d packages installed. Serve dist over HTTP. Open /cinema.html for the eight-zone walk or /deck-world/cinema.html for the separate operator suite. The original entry points remain available.

## Reflections

To refresh the eight room environments after layout changes, run `node room3d/bake-cinema.cjs` with Chrome and Playwright installed. Set PLAYWRIGHT_PATH to the Playwright module directory if it is outside the project. Requests are served from local dist files by Playwright. The script bundles room3d/probe-source.js and writes dist/materials/probes/*.webp. Each 1536 × 768 image covers the whole sphere. On glossy surfaces, parallax.js intersects the reflected sightline with the approximate room boundary and samples from the original capture position. Rough surfaces gradually revert to ordinary filtered environment lighting. These are fixed captures and cannot show every moving reflected object. The suite shares the deck environment. Some foliage and distant scenery are image layers.

## Generated material assets

Built-in image generation supplied the following texture sources. Keep the local WebP files with the campus assets.

### dist/materials/cinema-surface.webp

Create a precise square PBR architectural photo texture atlas, 2x2 contact sheet of four equally sized square photographs edge to edge absolutely NO gutters. Real high end architecture photography, daylight-balanced, photographed perpendicular to the surface, zero perspective, no horizons, furniture, text, floors or ceilings. Each quadrant fills its frame to the edges. TOP LEFT luxury warm ivory travertine panelled reception feature wall with delicate dramatic brown vein and natural pits, soft realistic pool of warm white light from hidden ceiling spot grazes down its centre with falloff. TOP RIGHT modern recording studio wall of midnight aubergine vertical ribbed soundproof velvet panels with gorgeous subdued rosy amber grazing light falling from above, rich shadows. BOTTOM LEFT industrial outdoor graphite standing seam facade with slim vertical joints, black titanium patina and gorgeous warm uplight hitting it at the bottom middle, charcoal and bronze. BOTTOM RIGHT clean modern ivory grey sterile scientific laboratory modular enamel panel wall, vertical stainless steel flush seam on either edge, thin horizontal joins and recessed fittings, cool daylight from above. Orthographic flat frontal photographic textures, no drawings. Ultra sharp.

### dist/materials/cinema-green.webp

Transparent background cut-out asset for a luxury architectural visualization. Isolated REAL photographic group of ornamental landscaping foliage, wide landscape format 3:2. A long dense lush mixed planting of handsome dark green leafy ferns, upright ornamental grasses, tiny lavender flower spikes, broad glossy leaves, arranged like a natural landscape architect's modern outdoor planter planting scheme. No planter visible, just plants, camera at plant height looking exactly horizontally at the side. Dense continuous horizontal base of leaves with all the stems meeting a straight ground line at bottom, entire collection fully within frame, visible individual leaves and realistic natural variation. Soft golden dusk rim lighting on one side and cool natural fill light. No soil, no shadows, no pots, no background. Maximum sharp photographic detail with delicate clean alpha.
