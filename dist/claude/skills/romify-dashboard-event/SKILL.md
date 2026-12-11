---
name: romify-dashboard-event
description: "Use for a dashboard or results breakdown for one Romify event: dashboard for Dreamforce, how a named show or the last show went, or a show's lead breakdown by industry or country. Not event setup, readiness or individual leads."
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

## Event

Show one event of any status; “my last show” means the latest completed event. A live picker offers the 50 latest completed events and retains the requested event.

1. Header: event name, local dates, location, plain status (Planned, Training, Testing, Live, Completed, or Unsuccessful) and Hub link if supplied.
2. One sentence: leads, leads per staff member who captured and leads with a company profile.
3. Headline numbers: unique leads; all captures; staff who captured (“of N on the event team”); leads per staff member who captured.
4. Activity charts: captures by local calendar day, by staff member and by capture method.
5. Who the leads are: source line; coverage shares for country, industry, company size and revenue; charts for country, state, industry, employees and revenue, in that order.

If Claude offers a live dashboard or data artifact, use it. Back every number, chart and table with live Romify queries and recompute when pickers or filters change. Query as the viewer and tell them the dashboard uses their own Romify access. Don't embed credentials, raw captures or the author's cached results. Otherwise use the snapshot instructions.

Use native charts or visual output if offered; otherwise use a self-contained HTML dashboard or the client's canvas, with aggregate data only. Label it a snapshot, give the time the data was read, and offer to refresh it or change the selection.
