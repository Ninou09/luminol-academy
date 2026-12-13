# Cinematic public-site media

## Current media

The [homepage](../apps/web/app/page.tsx) opens on the seminar photograph from the [academy archive](../apps/web/lib/academy-archive.ts). The film appears later. Keep the hero usable before hydration. Preserve the still image for reduced motion and verify that the [golden tree](../apps/web/components/brain-visual.tsx) never shows two layers at once.

## Earlier stock film and licensing record

The following sources describe the earlier editorial film and its accompanying photographs. For current media classifications consult [data and media](public-web-data-and-media.md).

| Local asset                                         | Source                                                                                       | Creator / license                                | Crop                         |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------ | ---------------------------- |
| `editorial/academy-film.mp4`, `academy-poster.webp` | https://mixkit.co/free-stock-video/a-hand-runs-through-the-book-spines-in-the-library-50726/ | Mixkit Stock Video Free License                  | Centered 16:9                |
| Second shot in the film                             | https://mixkit.co/free-stock-video/reverse-tour-of-a-library-full-of-books-21595/            | Mixkit Stock Video Free License                  | Centered 16:9                |
| `editorial/conversation.jpg`                        | https://unsplash.com/photos/LQ1t-8Ms5PY                                                      | Christina @ wocintechchat.com / Unsplash License | Centered, keep both speakers |
| `editorial/students.jpg`                            | https://unsplash.com/photos/omeaHbEFlN4                                                      | Alexis Brown / Unsplash License                  | Centered, books and students |
| `editorial/team.jpg`                                | https://unsplash.com/photos/vdXMSiX-n6M                                                      | Mimi Thian / Unsplash License                    | Centered, preserve group     |

Both exact Mixkit asset pages state free commercial/personal use. The 16-second
film combines excerpts with a one-second dissolve, H.264 1280×720 at 24fps,
without audio, faststart enabled, approximately 1.7 MB. A local WebP poster is
served first. Reduced-motion or Save-Data visitors never load the film.
Playback pauses offscreen and resumes on return, while respecting manual pause.
The new photographs are locally hosted and optimized by Next Image.

MotionSites reference supplied by the user:
https://motionsites.ai/?prompt=future-machine . Use only publicly available/free
material; do not import paid assets or add an account requirement to Luminol.

## Verification and rollback

Keep regression coverage for video recovery, dynamic reduced motion, source
metadata, Arabic mobile/desktop navigation, and the sticky-header anchor offset.
Run lint, typecheck, unit tests, build and CI browser tests before merge. Visually
review the actual preview. Deploy with the existing GitHub/Vercel integration.
Rollback by reverting this scoped change; there are no data migrations.
