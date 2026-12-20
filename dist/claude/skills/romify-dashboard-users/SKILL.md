---
name: romify-dashboard-users
description: "Use for a Romify organization users dashboard, a teammate roster, or a breakdown of users by role, account status or invitation status. Not for inviting teammates, changing access, checking who is signed in, or ranking staff by event leads."
metadata:
  version: "0.1.23"
---

First call romify_get_principal to check identity, setup and permissions. If disconnected or under-scoped, reconnect with all four customer permissions. Read start from romify_get_system_instructions and use romify_tool_map.

- Understanding user roles and invitation status: read `users-and-invitations`.
- Paging through organization users: read `response-envelopes`.

Use this read-only dashboard for Romify organization users, not event attendees or leads. Verify the signed-in organization and permissions, then use `romify_apiv2_list_users` with `query: {view: "summary", limit: 500}`. Do not fetch each user, event or lead separately. Use the structured reply and follow `body.page.nextCursor` with the same filters and page size until `hasMore` is false. Use smaller pages if the client cannot read the full reply, restarting if the page size changes. Count each returned user ID once. If the read is incomplete or unique rows do not reconcile with `body.page.totalCount`, label coverage and do not present partial counts as organization totals. For a count-only question that matches the tool's filters and needs no exclusions, use `limit: 1` and `body.page.totalCount`.

Default to current customer teammates: exclude `DELETED` rows and the Romify support administrator marked by `isSupportUserAdmin: true`. State these exclusions and show either group separately when asked. Honor requested role or status filters. Do not infer access from event assignment: **Active** means activated, not recently active; **Invited** can include queued invitations and does not prove delivery or acceptance. Keep **Not invited**, **Invited**, **Active** and **Suspended** distinct. Show missing or unrecognized values as **Unknown**, not zero or inactive.

Title the snapshot with the organization name and show the read time and filters used. Show total teammates and breakdowns by status and role, including how many administrators are active. Use labeled counts and a simple chart when available, with a table as fallback. When asked for the roster, show name, role and status in a table; include email only when requested. Use aggregate data only in charts or standalone dashboards. Say when no users match instead of drawing an empty chart. Offer to refresh or filter; do not send invitations or change access from this dashboard.
