---
name: romify-dashboard-compare
description: "Use for Romify head-to-head show results: compare two events, A vs B, or this year's show against last year's. Also use for incomplete requests like Compare Slush: look up the named show, then clarify. For three or more, offer a summary."
metadata:
  version: "0.1.10"
---

First call romify_get_principal to check identity, setup and permissions. If disconnected or under-scoped, reconnect with all four customer permissions. Read start from romify_get_system_instructions and use romify_tool_map.

For dashboards, read `events`, `captures-and-leads`, `read-recipes`, `response-envelopes` from romify_get_system_instructions after checking identity.

Use only live reads in this conversation, not old results. Follow live guidance for missing replies; try smaller reads. Report incomplete coverage: unread is not empty. Never change, send or export records or create hosted sites. Retain only aggregates, never contact names, emails, phones, bios or images. Show only staff who captured.

Use Summary for no named event, Event for one (or “my last show”), and Comparison for two or an explicit comparison (“Compare Slush”). For more than two, offer Summary for those events. Lead review, hot leads, exports and follow-up aren't dashboards. Search using the person's own words. For multiple or no matches, ask one question listing any candidates and their dates; don't guess.

Count each Romify-matched lead once, using the capture with the most of country, state, industry, employees and revenue filled in, then newest. Count all captures, even repeated or unmatched ones, but only matched captures inform lead figures. Use Romify's company profile, not guesses. Lead shares use all leads; capture shares use all captures. Don't divide by zero. Reconcile event-list totals with read counts.

Use local event dates and days. Copy Hub links verbatim from Romify; check each against the live reply. Under the heading, show exactly: “Country and state come from each lead's contact information; industry, employees and revenue from the company profile Romify builds for the lead. A missing value counts as Unknown.” Repeat in Who the leads are when separate.

Missing values are Unknown, muted and always last. Sort country, state (label with country), industry, staff and method by count descending. Sort employees and revenue by numeric range, smallest first; sort days by date. Label bars with counts and shares where relevant; add tooltips when supported. Use Badge scan, Badge photo, Business card, Digital business card, Manual entry, Contact list, Guest list. Use plain event-team words throughout.

If there are no events in the requested period or no captures for an event, say so and offer setup or another event as appropriate. Don't draw empty charts.

## Comparison

If only one event is resolved, ask for the other. Title “Event A vs Event B” with actual names in requested order. Show a colour key and two live pickers when supported. One sentence gives leads and leads per event day for both.

Show a table with Measure, Event A, Event B and B minus A: leads, captures, staff who captured, leads per capturing staff member, event days (inclusive local dates), leads per event day, leads with a company profile, and coverage for country, industry, company size and revenue. Show share differences in percentage points (e.g. +12.5 pts). Under the table show event names, local dates, locations and statuses.

Chart paired shares with counts in brackets: captures by event day, capture method, country, industry, employees and revenue, in that order. Align local dates to each event's own start (Day 1, Day 2, etc.), with Before the event first and After the event after the numbered days. Use the same category rows for both events; rank categorical rows by combined count.

If Claude offers a live dashboard or data artifact, use it. Back every number, chart and table with live Romify queries and recompute when pickers or filters change. Query as the viewer and tell them the dashboard uses their own Romify access. Don't embed credentials, raw captures or the author's cached results. Otherwise use the snapshot instructions.

Use native charts or visual output if offered; otherwise use a self-contained HTML dashboard or the client's canvas, with aggregate data only. Label it a snapshot, give the time the data was read, and offer to refresh it or change the selection.
