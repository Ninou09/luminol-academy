# Product and engineering review · 13 December 2026

[Implementation and verification](JOURNEYS.md) · [Current photos](showcase/README.md)

[Current screens](showcase/README.md) · [Code map](CODE_MAP.md) · [Open work](https://github.com/Ninou09/luminol-academy/pulls)

## Two public repositories

The public [owner listing](https://github.com/Ninou09?tab=repositories) contained two repositories. This comparison uses source, manifests, documentation and open pull requests. It excludes private customer records and authenticated production testing.

| Decision       | [Academy at 40f0779](https://github.com/Ninou09/luminol-academy/tree/40f07796dda37fbf72353265d831327a5355bcb2) | [Standalone CRM at b681da3](https://github.com/Ninou09/luminol-academy-crm/tree/b681da30ca3c8875e35f8c654ec9fc94f1c19130) |
| -------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Audience       | Public visitors, learners, staff and editors                                                                   | Staff working with contacts, groups and payments                                                                          |
| Architecture   | Four applications, 16 packages, Next.js and Sanity                                                             | Vite interface and Node 24 API                                                                                            |
| Persistence    | PostgreSQL, Prisma and scoped application permissions                                                          | Local SQLite or hosted snapshots with conditional writes                                                                  |
| Interface      | Public Arabic, French and English journeys                                                                     | English and Arabic staff workspace with DZD defaults                                                                      |
| Useful pattern | Follow a programme from discovery to an enquiry                                                                | Open a record while retaining the current queue and filters                                                               |

**First decision for the academy:** name the system responsible for contacts, enrolments and payments. The two repositories implement overlapping workflows. There is no assumption of synchronization. Before transferring records, agree on identifiers, duplicate handling, consent and recovery. Try a fictional enquiry twice and verify a single owner and one follow-up task. The [standalone architecture](https://github.com/Ninou09/luminol-academy-crm/blob/b681da30ca3c8875e35f8c654ec9fc94f1c19130/ARCHITECTURE.md) is a useful reference for retaining staff context. Its README still describes the repository as private. Review public onboarding material and visibility with the owner.

**Owner decision (25 December 2026):** the standalone CRM is the authoritative staff system. The integrated admin intake is not a second operational CRM. See the [Russian cutover and account plan](standalone-crm-cutover.ru.md) for the safe one-way bridge and remaining prerequisites.

## Design priorities

| Priority and evidence                                                                                       | Proposed change                                                                                                                                                     | How to decide whether it works                                                                                                      |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 1 · [School directory](showcase/schools.jpg) — the desktop introduction occupies most of the first viewport | Shorten the gap below the heading and show each school name alongside its photograph earlier                                                                        | At 1366 × 768, all three choices are identifiable without scrolling. Keep the quiz and keyboard focus order.                        |
| 2 · [French catalogue](showcase/directory.jpg) — filters take precedence over the first result              | Keep search visible. Collapse secondary filters on narrow screens with a count of active filters. Place language, delivery mode and availability beside each title. | At 390 px, a learner can identify the first course and clear a filter. Back navigation preserves the results.                       |
| 3 · [Arabic consultation](showcase/consult.jpg) and [French contact](showcase/contact.jpg)                  | Explain the next step beside the primary action. Keep the assistant and WhatsApp clear of consent and submission controls.                                          | At 320 px and 200% zoom, submit a test request by keyboard and recover from a failed attempt without losing the chosen channel.     |
| 4 · [Founder profile](showcase/founder.jpg) — the portrait uses a distinct plum palette                     | Keep the portrait and its warm tones. Reuse the navy navigation and brass focus treatment from the rest of the site.                                                | Compare the transition from About to Founder in all languages and check text contrast on the lightest crop.                         |
| 5 · [Animated homepage](redesign/README.md)                                                                 | Preserve the continuous gold line. Pause decorative loops outside the viewport. Consider a single discreet pause action near long-running motion.                   | Compare a mid-range Android trace with motion enabled and disabled. Check for input delays and overlap when the tree first renders. |

These are proposed experiments. No conversion effect or measured performance improvement is claimed. Start with five moderated tasks across the three languages. Record task completion, wrong turns and time to the first relevant action without recording form contents.

## Engineering priorities

1. **Release evidence.** Link each release to the exact commit, CI job, affected deployment and tested journeys. Track authenticated evidence separately under [#40](https://github.com/Ninou09/luminol-academy/issues/40). Reconcile [#562](https://github.com/Ninou09/luminol-academy/issues/562), [#568](https://github.com/Ninou09/luminol-academy/issues/568) and [#572](https://github.com/Ninou09/luminol-academy/issues/572) with the admin routes before scheduling more CRM work.
2. **Prevent visual regressions.** Keep the existing geometry checks and add stable screenshot comparisons in CI for French compact desktop, Arabic mobile and the gallery with reduced motion. Use fixtures for changing CMS content.
3. **Catch documentation drift.** Check relative links, compare the route inventory with tracked files and flag changes to workspace scripts. Pair each visible release with one refreshed screenshot per changed journey.
4. **Clarify reuse.** Both repositories are publicly readable and neither declares an open-source licence on GitHub. Confirm reuse terms separately for code, academy photographs and third-party media.

## Open pull requests at review

All eleven open requests were in the academy monorepo. The standalone CRM had no open requests. The following are review recommendations. None of these branches is included in this documentation change.

| Work                                                                                                                                                                                     | Review decision                                                                                                                                                                 |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [#622](https://github.com/Ninou09/luminol-academy/pull/622) and [#552](https://github.com/Ninou09/luminol-academy/pull/552)                                                              | Compare remaining media and motion differences with #625 and #626. Keep only useful deltas with verified media rights.                                                          |
| [#549](https://github.com/Ninou09/luminol-academy/pull/549)                                                                                                                              | Reconcile proposed booking and policy content with the current legal routes and [#150](https://github.com/Ninou09/luminol-academy/issues/150). Require owner approval of terms. |
| [#571](https://github.com/Ninou09/luminol-academy/pull/571)                                                                                                                              | Compare the earlier CRM plan with delivered routes and the M23 operator guide. Preserve any missing acceptance criteria.                                                        |
| [#560](https://github.com/Ninou09/luminol-academy/pull/560) and [#556](https://github.com/Ninou09/luminol-academy/pull/556)                                                              | Evaluate Noor and Muse as separate products. Define owners, data boundaries, accessibility and support before integration.                                                      |
| [#612](https://github.com/Ninou09/luminol-academy/pull/612) and [#615](https://github.com/Ninou09/luminol-academy/pull/615)                                                              | Review Clerk and localization compatibility together. Verify sign-in, callback and role handling in a protected test environment.                                               |
| [#613](https://github.com/Ninou09/luminol-academy/pull/613), [#614](https://github.com/Ninou09/luminol-academy/pull/614) and [#621](https://github.com/Ninou09/luminol-academy/pull/621) | Separate runner changes, Node type upgrades and the grouped dependency update. Match types to supported runtimes and inspect the lockfile after rebasing.                       |

## Documentation benchmarks

[Moodle](https://github.com/moodle/moodle#documentation) separates learner and developer documentation. [Open edX](https://github.com/openedx/edx-platform) directs contributors to a dedicated platform reference. Here the [showcase](showcase/README.md) serves visitors, the [quick start](DEVELOPMENT.md) serves developers and the [operations guide](POST_LAUNCH_OPERATIONS.md) serves release owners.

## Follow-up against main at ac56815

GitHub reported conflicts for #622, #552, #549, #560 and #556. #621 was mergeable but blocked. The remaining five were mergeable at inspection. Mergeability alone does not establish compatibility.

- #622 changes five homepage, carousel and tree files. Preserve the single painted tree and full-width banner from #626. #552 includes alternate classroom and consultation media. Keep the current archive pending provenance review.
- #549 overlaps the legal document route and public legal copy. #150 remains open for reviewed notices. Keep booking terms and publication subject to approval.
- #571 overlaps delivered functionality. For #562 verify Today, consultations, payments and tasks with scoped staff. For #568 verify contact search, activity history, pipeline and dashboard. For #572 verify section offers, one open deal per contact and rapid capture. See the [admin inventory](CODE_MAP.md) and [operator guide](MILESTONE_23_OPERATIONS.md). All three issues were still open.
- Keep Noor (#560) isolated until a safeguarding owner can validate child and guardian flows. Muse (#556) needs an admin product owner, explicit data access boundaries, keyboard review and a support path.
- Review Clerk 7 and localization 4 (#612 and #615) together on a protected preview. #613 changes runner setup. #614 proposes Node 26 types while CI uses Node 22. Split #621 by runtime and check lockfile changes and the production audit independently. No dependency or runner upgrades are included in this release.
