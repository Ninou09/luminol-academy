# Public website deployment

This application maps to the `luminol-academy-web` Vercel project.

Use `main` for production and `preview-*` for automatic previews. The [project configuration](vercel.json) checks whether `@luminol/web` is affected. Verify the deployment against the exact commit before sharing a preview.

The repository package manager and all deployment installs must remain pinned
to pnpm `10.34.5` or a later patched 10.x release allowed by the root engine
constraint. Vercel, CI and production workflows must use a frozen lockfile and
must not introduce checksum-repair retries.

Vercel's Hobby build-rate gate is evaluated before the ignored-build command.
When that team-level gate is active, even a project that would later be skipped
can receive a failed status without cloning the repository or executing the
classifier. Do not create empty commits to retry this condition. Record the
external blocker and wait for the allowance to reset, or use an independently
reviewed equivalent verification path that checks out the exact commit, runs a
frozen install, builds the production application and exercises it through a
public browser route.

See [deployment selection](../../docs/deployments.md) for the complete dependency matrix, ignored
build rules and rollback procedure.

## Refresh public content after a Sanity edit

Public programme, school and event reads share the `sanity-public-content` cache tag. Next.js also revalidates the programme cache after five minutes and the event cache after one minute when requested. Submissions that verify a programme use a fresh read.

Set `SANITY_WEBHOOK_SECRET` on the public web deployment. In the project's Sanity API webhook settings, add a POST webhook pointing to `https://luminol-academy-web.vercel.app/api/webhooks/sanity` with that same secret. Select create, update and delete and use this filter for public documents:

```groq
_type in ["programme", "academyEvent"] && !(_id in path("drafts.**"))
```

Use Sanity's signed delivery for the first test. A valid request returns 204 and expires the shared tag. An unsigned request returns 401 when the secret is configured. Until configuration, the route returns 503 and time-based revalidation still operates.
