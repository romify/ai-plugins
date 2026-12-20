---
name: romify-dashboard-user-history
description: "Use for one Romify user's event history: shows a named teammate or the signed-in user was assigned to, or their capture activity across shows. Not for organization-wide results, an event's whole team, or changing assignments."
metadata:
  version: "0.1.24"
---

First call romify_get_principal to check identity, setup and permissions. If disconnected or under-scoped, reconnect with all four customer permissions. Read start from romify_get_system_instructions and use romify_tool_map.

- Finding the teammate: read `users-and-invitations`.
- Reading event assignments and dates: read `events`.
- Checking pagination and coverage: read `response-envelopes`.

Build a read-only event history for one Romify teammate. For “me” or “my event history,” use the signed-in user's ID from `romify_get_principal`. Otherwise search `romify_apiv2_list_users` in summary view with the supplied name or exact email. Page through matches before selecting a unique exact match; if the result is ambiguous, ask which teammate they mean. If no person is specified and the wording does not imply the signed-in user, ask whose history to show.

For assignments, call `romify_apiv2_list_events` with `query: {userId, view: "summary", limit: 500}`. Follow `body.page.nextCursor` while `hasMore` is true, keeping filters and page size unchanged. Do not fetch each event or its leads for an assignment-only history. Default to past events by their venue-local end dates, regardless of lifecycle status; honor requested periods and statuses. Show events still in progress or upcoming separately if requested. The date filters in `list_events` match overlapping events, so apply any requested end-date rule to the returned rows before counting. These results reflect assignments Romify still shows, not proof of attendance or a complete record of removed assignments. Never use an event's `leadCount` as the person's own count.

For requested capture activity, read `captures-and-leads` and check `romify_apiv2_list_event_captures` for each event in the requested selection with `path: {eventId}` and `query: {capturedById: userId, view: "summary", limit: 1}`. Use `body.page.totalCount` for that person's submissions, including repeats and unmatched captures; label them **Captures**, not **Leads**. When the request is about where the person captured rather than where they were assigned, do not restrict discovery to their current assignments: inspect the authorized events in the requested period, using event date/status filters when applicable, and keep only verified matches. If unique leads are requested, use `romify_apiv2_list_leads` filtered by the same event and `capturedById`, with `limit: 1`, and call the result leads with at least one capture by that teammate. Other teammates can have captured the same lead. Keep only the counts, not sample capture or lead rows.

Show the teammate, read time, date range and coverage. List the newest events first with local dates, location, lifecycle status and a returned Hub link when available. Put assignment totals and any verified activity totals in separate labels. A chart by month or by event is useful when it adds context; use a table for exact values. If an event or page could not be read, mark it unknown and label totals partial. If nothing matches, say so without drawing an empty chart.
