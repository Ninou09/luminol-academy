# Compass pointer and visual feedback

The owner selected Compass (variant 02) after trying the private interactive cursor lab on 31 December 2026. The production cursor is the same original 32 × 32 vector from the lab, with hotspot at (2, 2). It uses the browser's real CSS cursor with a native fallback rather than hiding or reimplementing the pointer. The prior cyan ring and glow are removed.

A small warm-gold point fades after sufficiently spaced mouse movement, and a short four-point spark appears beside the pointer at click. Effects are decorative, pass pointer events through, are limited to eight at a time, and fully clean up without a persistent animation frame. Text and form input cursors remain native. Touch, Calm mode, reduced motion, data saving, hidden tab, lost focus and mouse leaving the window disable or clear the enhancement. No new dependency, external asset, tracking, or data storage is introduced.
