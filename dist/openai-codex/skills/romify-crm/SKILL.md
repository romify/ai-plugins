---
name: romify-crm
description: "Use to connect Salesforce or HubSpot to Romify, set up a campaign, choose where answers go or fill in values automatically, check whether leads arrived, fix failed sends, or send leads to Zapier or another system (webhook). For HubSpot Meetings booking URLs, use romify-meeting-scheduler."
metadata:
  version: "0.1.15"
---

Follow the romify skill first, and offer setup if Romify recommends it.

For the request, read the matching topic from romify_get_system_instructions:
- Connecting a sales system: read `crm-connections`.
- Salesforce campaigns and setup checks: read `salesforce`.
- HubSpot setup checks: read `hubspot`.
- Choosing where answers go or filling in values automatically: read `mappings-and-defaults`.
- Checking whether leads arrived or fixing failed sends: read `crm-sync-verification`.
- Sending leads automatically to Zapier or another system: read `webhooks`.

During first-time setup, check the existing CRM account in the setup status before asking for sign-in. Reuse a healthy account; follow Romify's recovery choices for failures.

For lead delivery, show counts sent, waiting and failed by destination and plain-language reasons where known. If Salesforce or HubSpot is connected, say how it is used only if known. Offer to send or resend missing or failed leads: show the exact leads and destination, wait for approval, then verify actual delivery. Accepted is not delivered.
If no destination is connected, use a table: Destination | How it works | What you need. Cover direct Salesforce or HubSpot (an admin signs in; HubSpot may be used for marketing), other marketing automation (Marketo, Salesforce Account Engagement/Pardot and Eloqua are not direct connections; use an automatic send, Zapier or an existing Salesforce connection only if supported), Excel for manual import, and Romify follow-up email. Ask which route they want, or offer one relevant next step. Do not send, resend, export to another party or email without approval of the exact change.
