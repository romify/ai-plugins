---
name: romify-meeting-scheduler
description: "Use to set up, test, activate, deactivate, archive or restore a Romify meeting booking link (Calendly, HubSpot Meetings or Chili Piper), or check which personal or team link a rep gets at an event. Not for CRM connections or booking an appointment."
metadata:
  version: "0.1.12"
---

First call romify_get_principal to check identity and permissions. Do not start first-time setup for a booking-link request.

For the request, read the matching topic from romify_get_system_instructions:
- Meeting Scheduler links, prefill and event coverage: read `meeting-scheduler`.

A HubSpot Meetings, Calendly or Chili Piper URL is a booking link, not a CRM connection or a user profile booking link. Check that Meeting Scheduler is available for this account, then use romify_tool_map to find and list existing links. Match “my link” to the signed-in person; ask who owns it if the connection is shared. A personal link covers all events; a team link can cover one event or all events.
To add a link, preview and get approval to save it inactive. Test it by link ID with romify_preview_booking_link, which supplies a synthetic contact. Do not confirm an appointment when testing. Read the latest link, then preview activation separately and get approval. To verify coverage, preview by event and rep: active personal, then active event-specific, then active all-events. If no link applies, Schedule is hidden. Archive an obsolete link rather than deleting it.
