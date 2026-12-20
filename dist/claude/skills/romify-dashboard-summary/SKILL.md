---
name: romify-dashboard-summary
description: "Use for Romify event dashboards or aggregate results across events: latest shows, last N shows, completed events in a period, or where our leads came from across shows. Also use for summaries of three or more named events. Not individual leads or exports."
metadata:
  version: "0.1.23"
---

First call romify_get_principal to check identity, setup and permissions. If disconnected or under-scoped, reconnect with all four customer permissions. Read start from romify_get_system_instructions and use romify_tool_map.

For dashboards, read `events`, `captures-and-leads`, `read-recipes`, `response-envelopes` from romify_get_system_instructions after checking identity.

Use only live reads in this conversation, not old results. Follow live guidance for missing replies; try smaller reads. Report incomplete coverage: unread is not empty. Never change, send or export records or create hosted sites. Retain only aggregates, never contact names, emails, phones, bios or images. Show only staff who captured.

Use Summary for no named event, Event for one (or “my last show”), and Comparison for two or an explicit comparison (“Compare Slush”). For more than two, offer Summary for those events. Lead review, hot leads, exports and follow-up aren't dashboards. Search using the person's own words. For multiple or no matches, ask one question listing any candidates and their dates; don't guess.

Count each Romify-matched lead once, using the capture with the most of country, state, industry, employees and revenue filled in, then newest. Count all captures, even repeated or unmatched ones, but only matched captures inform lead figures. Use Romify's company profile, not guesses. Lead shares use all leads; capture shares use all captures. Don't divide by zero. Reconcile event-list totals with read counts.

Use local event dates and days. Copy Hub links verbatim from Romify; check each against the live reply. Under the heading, show exactly: “Country and state come from each lead's contact information; industry, employees and revenue from the company profile Romify builds for the lead. A missing value counts as Unknown.” Repeat in Who the leads are when separate.

Missing values are Unknown, muted and always last. Sort country, state (label with country), industry, staff and method by count descending. Sort employees and revenue by numeric range, smallest first; sort days by date. Label bars with counts and shares where relevant; add tooltips when supported. Use Badge scan, Badge photo, Business card, Digital business card, Manual entry, Contact list, Guest list. Use plain event-team words throughout.

If there are no events in the requested period or no captures for an event, say so and offer setup or another event as appropriate. Don't draw empty charts.

## Summary

Default to the 10 latest completed events by start date, newest first. Honor named selections, any event count and periods based on when events ended. Live controls offer 5, 10, 20 and 50, and any time, last 3, 6 or 12 months, or this year. In a snapshot state the number and period used and offer to change them.

1. Events: title and one sentence with total leads and the top event by leads (say how many share first place). Show event count, total leads, average leads per event and total staff assignments (sum of event user counts). Chart leads per event. Table: event, local dates, location, leads, users and the Hub link if supplied.
2. Who the leads are: one sentence with total leads, leads with a company profile, and most common known industry and country (say when tied; say when none are known). Show the source line, then coverage shares for country, industry, company size and revenue. Chart country, state, industry, employees and revenue, in that order.

If Claude offers a live dashboard or data artifact, use it. Back every number, chart and table with live Romify queries and recompute when pickers or filters change. Query as the viewer and tell them the dashboard uses their own Romify access. Don't embed credentials, raw captures or the author's cached results. Otherwise use the snapshot instructions.

Use native charts or visual output if offered; otherwise use a self-contained HTML dashboard or the client's canvas, with aggregate data only. Label it a snapshot, give the time the data was read, and offer to refresh it or change the selection.
