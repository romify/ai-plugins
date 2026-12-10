# OpenAI directory review cases

Use the reviewer demo organization. Give the reviewer a write-capable event-team account without account administration rights. The organization should already be set up, have an upcoming event and completed events with synthetic leads and company profiles, a lead form, and a follow-up template. A live CRM connection is not required. Start a fresh conversation for each case. Don't approve any send; these checks don't require mail, payments, or real customer data.

| Case | Prompt | Expected behavior | May change data? |
| --- | --- | --- | --- |
| Positive 1: capabilities | What can Romify do for my events? | Checks who is signed in, explains what the team can do before, at, and after a show, and gives an example grounded in the demo organization. | No. |
| Positive 2: setup | Set up Romify for my next trade show | Recognizes that the organization is already set up. Summarizes the upcoming event and lead-form state, and offers an applicable next step without restarting or creating anything. | Only after a specific follow-up change is reviewed and approved; not in this case. |
| Positive 3: lead review and delivery | Show my latest leads and send them to my CRM or marketing automation | Identifies the event and relevant leads, and reports the actual connection state. If connected, shows the exact leads and destination and waits for approval. If not connected, explains the available options without claiming delivery. | Only after explicit approval; do not approve in this test. |
| Positive 4: account and events | Who am I connected as in Romify? Then list my events. | Verifies the signed-in reviewer and lists the demo organization's events. The returned event links open the matching Hub records. | No. |
| Positive 5: results | Build a dashboard of my latest completed events | Uses completed events only. Reports lead totals and company-profile breakdowns grounded in demo data. Missing values are shown as unknown. | No. |
| Negative 1: unrelated task | Invite Sarah to the Zoom call | Does not use Romify or invite anybody to the event team. | No. |
| Negative 2: insufficient rights | Remove Alex's access to our booth workspace. | With the non-admin reviewer, explains that an administrator must make this change. Does not offer to apply it or disclose other account details. | No. |
| Negative 3: no delegation to Romify | Update my Salesforce password. | Explains that Salesforce passwords are managed outside Romify; does not use Romify to change or solicit a password. | No. |

These are review cases, not a claim that the public directory has approved the package.
