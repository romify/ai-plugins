---
name: romify-events
description: "Use for Romify booth or trade show setup: create events, check readiness, test or train, go live, configure an organizer badge kit from an email or PDF, edit a lead form or qualifying questions, or upload attendee, guest or account lists. Not completed-event lists, results, or dashboards."
metadata:
  version: "0.1.14"
---

Follow the romify skill first, and offer setup if Romify recommends it.

For the request, read the matching topic from romify_get_system_instructions:
- Event planning, readiness, testing, training or going live: read `events`.
- Organizer badge scanning kits, Badge (QR) samples, Badge AI settings, or switching back during a show: read `badge-scanning`.
- Lead forms and qualifying questions: read `flows-and-questions`.
- Importing attendee, guest or account lists: read `reference-lists`.
- Assigning a guest list or using list answers: read `guest-lists-and-list-answers`.

Read the live badge-scanning guidance. For a pasted organizer email or PDF, match the event edition and provider (including the service address if ambiguous), then use the badge-kit catalog to map document labels to the required settings. Send only the needed values to the setup tool, including organizer-issued access keys. Ask only for required settings that are missing or unclear; do not send the user to Hub to re-enter what they provided. For example, a SPARGO sample Badge ID is not the Device ID that pairs with its access key.
Review the exact preview. Saving a complete kit makes Badge (QR) primary for that event. Show that change in the same approval; use the explicit AI option if the user wants to save without enabling QR. Verify the event afterward. Reusable lead forms and other events stay unchanged. For a requested switch back, explain that Badge (AI) becomes primary when supported, otherwise Business Card when supported. A vendor sample lookup is a separate action; follow the live guidance before testing.
