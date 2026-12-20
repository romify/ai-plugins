---
name: romify-dashboard-users
description: "Use for a Romify organization users dashboard, teammate roster, role or account status breakdown, average events per user, or leaderboard of top-performing teammates across events. Not for changing access, checking who is signed in, or one teammate's event history."
metadata:
  version: "0.1.24"
---

First call romify_get_principal to check identity, setup and permissions. If disconnected or under-scoped, reconnect with all four customer permissions. Read start from romify_get_system_instructions and use romify_tool_map.

- Understanding user roles and invitation status: read `users-and-invitations`.
- Reading event assignments: read `events`.
- Counting leads by teammate: read `captures-and-leads`.
- Paging through dashboard results: read `response-envelopes`.

Use this read-only dashboard for Romify organization users, not event attendees or individual lead records. Verify the signed-in organization and permissions, then use `romify_apiv2_list_users` with `query: {view: "summary", limit: 500}`. Use the structured reply and follow `body.page.nextCursor` with the same filters and page size until `hasMore` is false. Use smaller pages if the client cannot read the full reply, restarting if the page size changes. Count each returned user ID once. If the read is incomplete or unique rows do not reconcile with `body.page.totalCount`, label coverage and do not present partial counts as organization totals. For a count-only question that matches the tool's filters and needs no exclusions, use `limit: 1` and `body.page.totalCount`. Load event or lead metrics only for a full dashboard or when the request needs them.

Default to current customer teammates: exclude `DELETED` rows and the Romify support administrator marked by `isSupportUserAdmin: true`. State these exclusions and show either group separately when asked. Honor requested role or status filters. Do not infer access from event assignment: **Active** means activated, not recently active; **Invited** can include queued invitations and does not prove delivery or acceptance. Keep **Not invited**, **Invited**, **Active** and **Suspended** distinct. Show missing or unrecognized values as **Unknown**, not zero or inactive.

## Event participation and top performers

Use the same teammate selection for both metrics. Default to completed Romify events across all time; honor requested event dates or status and label the selection. Page through `romify_apiv2_list_events` with `view: "full"` for the event assignments. For an end-date range, filter venue-local end dates after reading the results because the tool's date bounds select overlapping events.

- **Average events per teammate:** Count each selected teammate once per event using `users[].id`, not the event-wide `userCount`. Divide the sum of those counts by all selected teammates, including those with no assignments. Check that the event roster is complete; if a roster is unavailable, use filtered event-list counts by `userId` for the same event selection or report incomplete coverage. Use the full roster as returned, not a list of capturers; assignments are not attendance. Show no average if no teammates match.
- **Top performers:** By default rank teammates by the number of event leads they captured at least once on the selected events. For each teammate, call `romify_apiv2_list_leads` with `capturedById` set to their user ID, `eventId` set to the selected event IDs (disjoint batches of up to 100), `view: "summary"` and `limit: 1`. Sum `body.page.totalCount` across batches and discard sample lead rows. Never omit the event filter if no events matched. Multiple captures of the same event lead by one teammate count once; teammates who both captured a lead can both get credit. Do not limit a teammate's lead count to their current assignments or use event-wide lead counts. If asked to rank by assignments instead, use the per-teammate assignment counts and label the metric. Show the top 10 by default, include ties at the cutoff, and omit zero-count rows. Label incomplete comparisons and do not award an overall rank when missing counts could change it.

Title the snapshot with the organization name and show the read time and filters used. Show total teammates, active administrators, average events per teammate, and labeled role and status breakdowns. Use a horizontal bar chart with teammate names and counts for the leaderboard where charts are available; provide the exact ranks and counts in a table otherwise. When asked for the roster, show name, role and status; include email only if requested. Show only the data needed for each metric; never include individual lead records. Skip empty charts, say when no users or performers match, and offer to refresh or filter. Do not send invitations or change access from this dashboard.
