---
name: luminol-website-design
description: Design, implement, and review public Luminol Academy pages, including responsive typography, photography, navigation, scroll choreography, and lightweight interactions in English, French, and Arabic.
---

# Luminol Academy website design

1. Read the current page and its neighboring routes. Identify what the visitor is trying to do and keep that action prominent. Use the existing display, body, and Arabic fonts, navy surfaces, warm paper, and muted brass tokens. Choose one visual moment that expresses the page's subject.
2. Build the layout from the existing content and Academy photography. Preserve copy, links, media provenance, and focus order. Check Arabic reading direction and long French labels before styling decorative details.
3. Reuse shared components and existing CSS transitions for feedback. For motion tied to scrolling, use the existing GSAP context and revert it on route exit. Keep motion short and leave the layout and navigation usable with OS reduced motion, Calm Mode, touch, and keyboard input. Keep Three.js scenes local to pages that benefit from them. Use a static illustration if WebGL or motion is unavailable.
4. Review the rendered result on a phone and desktop. Inspect text wrapping, focus, contrast, crops, the main action, and transitions in both directions. Use browser tests for changed interactions and capture screenshots of the rendered design.

## Five-tool quality workflow

Consult [pinned source references](references.md) and [the improvement brief](../../../docs/UI_QUALITY_BRIEF_RU.md) before substantial UI work.

- Impeccable and Taste: audit the existing composition and accessibility; preserve the academy’s identity and user-approved visuals.
- Playwright: use the already installed project-local runner; verify EN/FR/AR, keyboard, mobile, 320–1920 px, reduced motion and screenshots. Never replace real verification with a visual guess.
- img2threejs: only for an explicitly justified asset, with authorized input. Prefer a local procedural model with a static fallback; no paid or external image transfers without approval.
- Remotion: only for a separately scoped video deliverable after a license check. Keep its rendering out of the web runtime.

These are project instructions, not executable installation commands. Never activate upstream hooks, install global packages, or run unreviewed scripts. Use the existing Next.js/React stack and lockfile. Do not copy upstream instructions into the project where their license or dependencies are unclear.
