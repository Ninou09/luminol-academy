# Public website data and media

For a publication review, compare the [archive metadata](../apps/web/lib/academy-archive.ts), [illustration records](../apps/web/lib/academy-media.ts) and [showcase](showcase/README.md). Preserve source, localized alternative text and crop intent. Never substitute client records for sample content.

| Integration                       | Purpose and data                                                                                                                                             |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Vercel Web Analytics              | Optional public-site measurement. It loads after consent. The client strips URL query strings and fragments and declines network events after withdrawal.    |
| Clerk                             | Login and identity in the portal and administration. Review sign-up requirements and account deletion with the academy before opening accounts for children. |
| Cloudflare Turnstile              | Anti-abuse checks on configured forms. The server verifies the token.                                                                                        |
| Resend                            | Transactional enquiry and newsletter confirmations when configured. Send future newsletters only to active subscriptions and include a withdrawal link.      |
| Telegram                          | Optional staff notifications contain the reference, topic, programme and language. The protected enquiry desk holds contact information and message text.    |
| Sanity                            | Public editorial content and approved CDN imagery.                                                                                                           |
| OpenStreetMap, Photon and FOSSGIS | Map tiles, lookup of user-entered starting points and requested routes. Browser location requires a separate permission.                                     |
| Tally and WhatsApp                | External services reached through the visitor’s action. Maintain and review their fields and provider terms separately.                                      |
| Anthropic                         | Optional automated assistant. Keep the public notice about sensitive information visible before use.                                                         |
| ThreeUI                           | Local rendering library. The breathing effect runs in the browser after the visitor starts it.                                                               |

The public footer provides a channel for access, correction and deletion requests. Staff should verify the requester and record the disposition before changing account, CRM or financial records. Existing subscribers without a signed link can request removal by email. For signed unsubscribe links use a stable `NEWSLETTER_UNSUBSCRIBE_SECRET` in production, separate from the transactional provider key. The key fallback supports deployments that already use Resend.

The public terms describe written booking confirmation, price disclosure and how to ask for a refund. Keep the registered legal name and registration number, any approved refund schedules, retention periods, and rules for accounts for minors in the academy’s approved legal records before stating them publicly. The public enquiry form directs adults to use their own contacts when asking on behalf of a child.

Use the provenance metadata on archive, Sanity and stock media. Keep the original URL and licence for stock photos or footage in acquisition records. Confirm permission for identifiable people and original review captures. Keep draft claims, articles and unreviewed psychology sheets out of promotional links. The repository is public. Determine a code licence separately from the rights to the academy’s photographs, reviews and identity.

## Algerian official references

- [Law No. 18-05 on electronic commerce, Journal officiel no. 28](https://www.joradp.dz/FTP/jo-francais/2018/F2018028.pdf). Articles 10–13 cover commercial offers, prices including tax, supplier identifiers and contract confirmation. Articles 22–23 give specific remedies for returned goods. The goods deadlines do not establish a general cancellation period for academy services.
- [Law No. 18-07 on personal data, Journal officiel no. 34](https://www.joradp.dz/FTP/jo-francais/2018/F2018034.pdf). Articles 7–9 cover consent, a child's legal representative, minimisation and storage limitation.
- [Amending Law No. 25-11, Journal officiel no. 48](https://www.joradp.dz/FTP/jo-francais/2025/F2025048.pdf). Verify the amended data protection duties, provider locations, transfer authorisations and the academy's filings with the responsible person.

Before enabling a public electronic checkout, confirm the official identity, NIF and registration with the academy's own records and publish the offer and service-specific conditions. Maintain records of paid bookings separately from public enquiries and newsletter subscriptions.

## Founder biography audio

The owner reviewed and approved the three synthetic TTSMaker narrations on 26 December 2026. They are pre-rendered MP3 and Ogg/Opus files in the website's public media directory. The browser selects a supported source; the alternative is encoded from the identical approved audio. No API key, account, third-party player or external speech request is needed when a visitor plays them. The voice is narration, not a recording or impersonation of the founder.

- English: Alayna V2, voice 1480 (31 seconds).
- French: Dore, voice 256 (29 seconds).
- Arabic: Zainab, Algeria voice 700501 (39 seconds), reading formal Arabic with local terminology; this is not a verified Darija performance.

The recordings use the existing published biography; the Arabic transcript preserves the spoken regional wording. [TTSMaker commercial-use terms](https://ttsmaker.com/copyright_and_commercial_license_terms/en) permit lawful commercial use of generated audio. Preserve the accessible transcript and the synthetic narration label. If the biography changes, update and review its recording and transcript together.
