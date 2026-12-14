# The Blida album

[Фотостиль и промпты для сайта](PHOTO_DIRECTION.md)

[Showcase](showcase/README.md) · [Owner brief in Russian](OWNER_BRIEF.md) · [Release guide](JOURNEYS.md)

## Visit

On the [homepage](https://luminol-academy-web.vercel.app/en), use 01–03 to change photographs. The banner advances after 9.5 seconds while visible with motion enabled. Keyboard focus on the controls suspends rotation. The pause button and the device motion preference keep the manual controls available.

Open an album photo, then use the arrows or keyboard. Arrow direction follows the reading direction. Escape returns to the originating button. In the knowledge tree choose thoughts, feelings or actions to reveal a reading suggestion. The same choices work when WebGL is unavailable.

[School finder](https://luminol-academy-web.vercel.app/en/schools#school-quiz) answers stay in memory. A result can include up to two catalogue suggestions. A language enquiry preselects the school and leaves the choice editable. It does not reserve a place.

[Reading paths](https://luminol-academy-web.vercel.app/en/psy-library/visual-resources?resource=m02&trail=m02) group maps and worksheets. The counter shows progress in the chosen sequence. Escape closes the reader. A resource opened from the ordinary grid follows its filters. These educational materials do not replace individual care.

## Media sources

The first and third banner frames come from the academy archive. The second frame, conversation class and office workshop are AI illustrations. The owner confirmed the founder photographs. The About gallery uses twelve archive items including artwork and course materials. The timeline illustrates academy life without dating those photographs.

The [psychology school](https://luminol-academy-web.vercel.app/en/schools/psychology#lesson-title) links directly to the posts on Facebook and Instagram. Facebook blocks embedding this clip. Keep the local cover and direct links unless a replacement has been tested on the live site. The course description identifies the subject. It does not identify the speaker or establish that a course is currently open.

## Edit

- Preserve [AcademyLogo](../apps/web/components/academy-logo.tsx) and its original crop. The rotating SVG in [BlidaSlides](../apps/web/components/blida-slides.tsx) is decorative.
- Supply approved WebP files with true dimensions, three alternative texts and a crop. Register academy sources in [academy-archive.ts](../apps/web/lib/academy-archive.ts) and illustrative work in [people-photos.ts](../apps/web/lib/people-photos.ts). Update the scenes array or gallery props, keeping captions in the same order. Review both thumbnails and the full image for personal data. Do not silently relabel an illustration as a documentary photograph.
- [AcademyStory](../apps/web/components/academy-story.tsx) uses the founding year and event data. The timeline photos illustrate life at the academy and do not claim to document specific dates.
- For an approved recording, place the MP3 under apps/web/public/media/founder and replace null in [founder-greeting.json](../apps/web/lib/founder-greeting.json) with an object containing file (for example /media/founder/welcome.mp3) and transcripts with nonempty ar, fr and en strings. Rebuild and verify playback in all three languages. Until then the biography has an optional device reader, clearly labelled.
- In Studio open Programme → Before enrolment. Supply instructor, entry requirements and a sample activity in each language. Unconfirmed details may stay blank. Use the existing audience and outcomes fields alongside them. Publish the Studio schema before entering content.
- Run `pnpm test:e2e blida journey-visual home-motion` against a local build. Compare phone, RTL and desktop screenshots before accepting snapshot changes. Check one pass with motion enabled and one with it paused.

## Rehearse a reviewed contact batch

Follow the [read-only reconciliation procedure](JOURNEYS.md) first. Use Node 24, an offline SQLite snapshot with no pending journal, and a private staging PostgreSQL clone. Restrict access to both and use a database account with the minimum permissions required. Keep every input outside the checkout. The staging script is a separate manual command and never runs during deployment.

Prepare a private JSON manifest with sha256 (the full lowercase snapshot hash), owner (the destination staff user ID), and ids (one to 5,000 distinct reviewed positive SQLite contact IDs). Review each identity and its legal basis with the data owner. Provide CRM_STAGE_DATABASE_URL through a secret manager. Freeze contact writes during the run.

```sh
node packages/database/scripts/stage-contacts.mjs /private/snapshot.db /private/review.json --rehearse
```

The rehearsal executes the insertions and rolls back. Check the aggregate totals. Only after approval, repeat with --apply on the intended clone and rerun the rehearsal. Expect zero new entries for unchanged contacts. A brief exclusive writer lock protects against races. A mismatch or uncertain commit requires reconciliation before retrying. Restore the verified snapshot to reverse a committed batch before reopening writes.

Only name, validated contact channels, supported language and review owner are written. Existing and archived contacts, shared identifiers, guardian entries, invalid channels and records lacking the source consent flag are skipped. The target starts without contact permission. A guardian field alone cannot establish age. The reviewer must exclude children. Notes, documents, financial history, opportunities, passwords and marketing permissions stay outside the batch. No automatic migration or traffic switch is configured.
