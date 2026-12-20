# Romify plugins

<!-- event-team:start -->

Romify helps trade show teams get ready for an event, capture and qualify leads at the booth, and follow up after the show. The Romify plugins let you work with your company's Romify records from your AI assistant: ask a question in plain language, check what needs attention, or prepare a change for review.

- **Before the show:** Set up the event, add booth staff, import a guest list, and build the lead form. In Romify, this form is called a **flow**: it determines which contact details staff collect and which questions they ask to qualify a lead.
- **At the booth:** Staff use the Romify mobile app to scan badges or business cards and record answers. Romify automatically enriches captured lead data and builds profiles for leads and their companies, giving you more context for qualification and follow-up. The assistant can check booth readiness and review captured leads; it doesn't do the scanning or enrichment.
- **After the show:** Review qualified leads and their answers, prepare follow-up emails, and share leads with the systems your team uses. Send them directly to Salesforce or HubSpot, or connect other systems through webhooks or Romify’s REST interface. Check which deliveries still need attention, or use a dashboard to compare this show's results with another event.

Connect with your own Romify account. Ask “Who am I connected as in Romify?” before working on an event, then try “List my events.” Your permissions determine what you can see or change. When you ask for a change, review what will happen and approve it before it goes through.

To answer your request, your assistant and Romify may exchange event names, contact details, and lead form answers. Only share details you're allowed to use. [Get help with Romify](https://help.romify.io/).

<!-- event-team:end -->

## How the skills and MCP tools work together

**Skills** guide the assistant through common event-team tasks. They help it choose the right workflow, ask for missing details, and explain the result. A skill alone does not connect to your account or contain your Romify data.

**MCP tools** are the live connection to Romify Hub. MCP stands for Model Context Protocol: it lets your assistant read records and request actions in Romify using the account you signed in with. The tools available to you depend on your permissions.

### Romify skills

| Skill                 | What it helps with                                                                                                                                    | Try asking                                                |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| **Romify overview**   | Learn what you can do and how to review a proposed change.                                                                                             | “What can Romify do for my events?”                       |
| **Sign in and out**   | Check your user, organization and permissions, switch accounts, or end the Romify connection for all chats in this app that share it.                   | “Who am I signed in as?” / “Sign me out.”                 |
| **Onboarding**        | Guide you through first-time setup or pick up an unfinished setup. Starting over is a separate action that requires approval.                         | “Help me finish setting up Romify for my next show.”      |
| **Events**            | Set up a show, build its lead form and qualifying questions, import a guest list, and check whether your booth is ready to go live.                   | “Is our Dreamforce booth ready for the show?”             |
| **Leads**             | Review individual scans and qualifying answers, find hot leads, export to Excel, and prepare or test follow-up emails.                                | “Show me the qualified leads from our last show.”         |
| **Meeting Scheduler** | Add, test, and manage personal or team booking links; check which link a rep gets at an event. No CRM connection is needed.                              | “Add my HubSpot Meetings link to Romify.”                 |
| **CRM and delivery**  | Set up direct delivery to Salesforce or HubSpot, or use webhooks for Zapier and other systems. Choose where answers go and troubleshoot failed sends. | “Which leads from Dreamforce didn't reach HubSpot?”       |
| **Team and account**  | Manage booth staff and their access, check remaining scans, and find billing or purchase details.                                                     | “How many scans do we have left?”                         |
| **Dashboard summary** | Summarize results across recent or selected shows, including event totals and aggregate lead breakdowns.                                              | “Summarize our completed shows from the past six months.” |
| **Event dashboard**   | Break down one show's leads, captures, staff activity, and lead profiles.                                                                             | “Show me a dashboard for Dreamforce.”                     |
| **Event comparison**  | Compare two shows side by side, including activity, leads, and differences in who you reached.                                                        | “Compare Dreamforce and SaaStr.”                          |

The three [dashboard skills](#event-results-dashboards) read and summarize results without changing records or exposing individual lead contact details.

To switch, ask the assistant to switch your Romify account, then sign in as
the other user through the app’s Romify connector settings. Sign-out affects
that connection only. A new sign-in creates a new connection.

For custom integrations, Romify can send leads to other systems through webhooks, and those systems can also retrieve leads through the Romify REST API.

### What the live tools do

- **Check identity and find the right action.** The assistant can verify the connected user, company, permissions, and setup status. It reads current Romify guidance and finds the tools for the task instead of assuming what your account can do.
- **Read and check live records.** Tools can find events, forms, scans, leads, guest lists, team members, and connected systems. Other tools check event readiness, preview a follow-up email, or look up a delivery result.
- **Make approved changes and verify outcomes.** With the right access, tools can edit an event or lead form, invite teammates, or send leads to a connected system. The assistant shows what will change and waits for your approval before applying it. For delivery, it checks what actually arrived rather than treating an accepted request as a successful send.

For example, “Why didn't our Dreamforce leads reach HubSpot?” uses the **CRM and delivery** skill to guide the investigation. The tools look up the event, connection, and delivery status in Romify. The assistant can explain what it found without changing anything; if you want to retry a send, it should show the exact leads and destination before asking you to approve it.

## Install Romify in your AI assistant

You don't need to clone the repository or build anything. Choose the app you already use:

| Where you work                                                                 | How to get Romify                                                                            |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| [Claude desktop / Cowork or Claude on the web](#claude-desktop-cowork-and-web) | Add the Romify marketplace and install it in Claude.                                         |
| [ChatGPT desktop / Codex](#chatgpt-desktop-and-codex)                          | Install from your workspace's **Plugins** tab when Romify is available.                      |
| [ChatGPT web](#chatgpt-web)                                                    | Install the version your workspace admin has made available for the web.                     |
| [Gemini on the web](#gemini-on-the-web)                                        | Connect Romify directly from **Connected Apps** if your Google account supports custom apps. |
| [Gemini CLI](#gemini-cli)                                                      | Install the prebuilt extension with both the Romify connection and skills.                   |

After connecting, start a new conversation and ask **“Who am I connected as in Romify?”** and **“List my events.”** Check that the company and events are yours. If you have an older `romify-dev` or `romify-test` installation, replace it with **Romify MCP** and reconnect.

The checked-in marketplace packages currently point to a development Hub. For live events, use a Romify package or connector that your admin has configured for production.

### Claude desktop, Cowork, and web

1. Open **Customize → Plugins → Add marketplace**. Enter `https://github.com/romify/ai-plugins` and select **Sync**.
2. Select **Romify MCP → Install**. If the plugin isn't available on a managed plan, ask your workspace admin to enable it.
3. Open the installed plugin's **Connectors** section and sign in to Romify.

### ChatGPT desktop and Codex

1. In the ChatGPT desktop app, switch to the workspace that provides Romify and open **Plugins**.
2. Select your workspace's tab, search for **Romify MCP**, open it, and select **+** to install it.
3. Sign in to Romify when prompted and start a new chat. You can use the installed plugin in Codex in the same app.

If Romify isn't listed, ask your workspace admin to [import the Romify marketplace](https://help.openai.com/en/articles/20001504-importing-and-syncing-plugin-marketplaces-from-github) and make the plugin available to you. If you're setting up your own marketplace without an admin, see [Terminal installs](#terminal-installs).

### ChatGPT web

Open **Plugins** in your workspace and install **Romify MCP** if your admin has made a web-compatible version available. In a new conversation, select **Romify MCP** with `@` and sign in when prompted. A plugin marked **Desktop only** won't run on the web. If Romify isn't listed, ask your admin about the [private hosted setup](#private-hosted-chatgpt-development-workspace).

### Gemini on the web

1. Open [Connected Apps in Gemini on the web](https://gemini.google.com/apps), then under **Custom apps** choose **Add a custom app**. You don't need to download or upload a ZIP.
2. Enter your Romify Hub's connection URL. For this repository's test Hub, use `https://test-hub.romify.io/mcp`. Select **Next** and follow the Romify sign-in prompts.
3. In a new Gemini chat, type `@`, select the Romify connection, and ask **“Who am I connected as in Romify?”** Then try **“List my events.”**

Google's [custom app setup](https://support.google.com/gemini/answer/17209137?hl=en) currently requires an eligible personal Google account and is set up on the web, not in the Mac app. **Customize → Skills → Upload skill** doesn't connect to Romify. If you don't see **Custom apps**, use the prebuilt Gemini CLI extension below for the live connection and bundled skills.

### Gemini CLI

Install from this repository in Terminal. No separate download or build is needed. The extension connects to the configured development Hub.

If you previously installed Romify from a ZIP, local folder, or the old `gemini-cli` branch, first run `gemini extensions uninstall romify` to replace that installation.

```sh
gemini extensions install https://github.com/romify/ai-plugins
```

Start a new `gemini` session, run `/mcp auth romify`, and complete Romify sign-in in your browser. Run `/mcp list` to check that `romify` is connected. To update later, run `gemini extensions update romify`.

### Terminal installs

These commands install the prebuilt packages. Use them if you already use Claude Code or Codex CLI, or to add the marketplace yourself before using the ChatGPT desktop app.

**Claude Code**

1. Run these commands in Terminal:

   ```sh
   claude plugin marketplace add romify/ai-plugins
   claude plugin install romify@romify-claude
   ```

2. Start a new Claude Code session. Run `/mcp`, select **Romify**, and sign in.

**ChatGPT desktop without a workspace marketplace:** In Terminal, run `codex plugin marketplace add romify/ai-plugins` once using the Codex CLI. Restart the desktop app, open **Plugins**, and install **Romify MCP** from the **Romify MCP** marketplace. Sign in to the bundled Romify connection when prompted.

**Codex CLI**

1. Add the marketplace if you haven't already, then install the plugin and sign in:

   ```sh
   codex plugin marketplace add romify/ai-plugins
   codex plugin add romify@romify-openai
   codex mcp login romify --oauth-client-registration dcr --scopes romify:read,romify:write,romify:external,romify:account
   ```

2. Finish sign-in in the browser, then start a new Codex session. This requests standard customer permissions for reading, changing Romify data, managing connected systems, and managing the account. Your Romify role still controls which actions you can take.

## Build and validate

The version in the package manifest drives plugin releases and the `metadata.version` in every generated skill. Rebuild the packages after bumping it.

Use Node.js 22 LTS or later. From this checkout:

```sh
npm ci
npm run build
npm run validate -- --offline
npm test
```

All client packages use one stable plugin and connection ID, `romify`, displayed as **Romify MCP**. The [Hub configuration](config/environments.json) selects the Hub for all builds. For a production release, follow the [production cutover](#releasing-to-the-directories).

Packages and guides are in `dist/<target>/`; archives are in `dist/archives/`. Build and validation accept `--target <target>`. The Claude and OpenAI marketplace manifests and their package trees (`dist/claude/` and `dist/openai-codex/`), and the Gemini CLI extension (`dist/gemini-cli/`), are checked in. When changing shared metadata or skills, rebuild all three and include the regenerated files in the same change. Archives and other generated packages remain ignored. See [schema provenance](schemas/README.md). Build and validation use no network or accounts once Node dependencies are installed. Without `--offline`, validation also invokes the Claude validator if installed; the Microsoft native validator runs in its provisioning workflow. Codex, Copilot CLI and Gemini CLI smoke checks are separate from offline validation.

## Deploy and test individually

### Starter prompts

| Prompt                                                               | Expected answer                                                                                                                  |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| What can Romify do for my events?                                    | An account-specific overview, a table of what Romify can help with before, during and after a show, and one suggested next step. |
| Set up Romify for my next trade show                                 | Guided first-time setup when needed, or a status summary and next action if the account is already set up.                       |
| Show my latest leads and send them to my CRM or marketing automation | Recent leads, their delivery status, and the available destinations. Sending or resending requires approval of the exact change. |

ChatGPT and Codex promote the exact text through `interface.defaultPrompt` (three prompts, at most 128 characters each). Microsoft 365 Copilot adds short titles in `conversation_starters` without changing the text. Claude, GitHub Copilot and Gemini CLI show copyable examples in package documentation. Gemini app and Gemini Enterprise setup bundles include the same examples in their starter-prompt guides, not as native buttons.

Run `npm run deploy:<target>` or `npm run test:<target>`. `npm run deploy:active` preflights and deploys only the entries in [target config](config/targets.json): Claude and OpenAI. Production deploy commands require typing `deploy prod` in a terminal. None of the deploy commands publishes publicly.

For a new account or unfinished setup, the plugin offers first-time setup before the original request, except when the request is specifically about meeting booking links. Romify supplies the questions, performs setup after the answers, and returns what the plugin should show: the event check, summary, and team training link. The plugin does not research or define the setup rules itself.

The core skills route to the live guidance for first setup, events and lists,
leads and follow-up, meeting booking links, CRM and outgoing deliveries, and team and account tasks.
Start-over requests follow Romify's review and approval flow.

### Event results dashboards

Three separate skills route summary, single-event and head-to-head requests.
They read Romify without changing, sending or exporting leads.

| Skill      | Try asking                                          | What you get                                                                                                                    |
| ---------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Summary    | “Show our completed events from the last 6 months.” | The 10 latest completed events by default, with a choice of number and period; event totals and who the leads are.              |
| Event      | “Make a dashboard for Dreamforce 2026.”             | One event at any stage, with lead and capture totals, staff activity and who the leads are.                                     |
| Comparison | “Compare Dreamforce and SaaStr.”                    | Two events side by side, with differences and charts that compare shares. For more than two, ask for a summary of those events. |

All three keep contact details out of the dashboard. Country and state come
from contact information; industry, employees and revenue come from the company
profile Romify builds for the lead. Missing values are shown as Unknown.

| Target                                   | Output for all three styles                                                                                                                                                                                                                                                         |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Claude                                   | A live dashboard when the client offers a live dashboard or data artifact. Summary has number and period controls, Event has a show picker, and Comparison has two. The data runs with each viewer's own Romify access. Other Claude clients, including Claude Code, use snapshots. |
| ChatGPT and Codex                        | A timestamped snapshot using native charts or visual output where available, otherwise a self-contained HTML dashboard or canvas.                                                                                                                                                   |
| GitHub Copilot and Microsoft 365 Copilot | The same snapshot. GitHub Copilot uses the skills; Microsoft 365 uses the built-in agent instructions.                                                                                                                                                                              |
| Gemini CLI                               | The same snapshot, with the dashboard instructions built into the extension.                                                                                                                                                                                                        |
| Gemini app and Gemini Enterprise         | The same snapshot when the supplied dashboard instructions are added to the app or supplied in chat. A connection alone does not install skills.                                                                                                                                    |

Snapshots use data read in the conversation. Ask to refresh one or choose a
different event, event count or time period.

### Users dashboard

Ask “Build a dashboard of our Romify users.” The read-only snapshot shows
teammate counts by role and account status, including active administrators,
plus average event assignments per teammate and a leaderboard by leads
captured on completed events. Ask for the roster to see names, roles and statuses.

For an individual dashboard, ask “Show my Romify event history” or “Which
events was Priya assigned to last year?” It shows past assignments and can
verify the teammate’s capture activity separately on request.

### Developer checks for skill routing

- `npm run smoke:mcp` checks both directions of topic coverage
  and prints a topic-by-skill matrix. The connection needs all four customer
  permissions for discovery, but the smoke test does not make changes.
- `npm run eval:triggers` runs the routing prompt corpus with the local Claude
  package and prints per-skill precision and recall, including dashboard style
  selection and prompts that should stay with lead review, event setup or a
  non-Romify task. It requires a signed-in Claude Code session.
- ChatGPT manual checklist: in developer mode with the rebuilt package,
  try two account/team tasks (invite an admin, buy scans), two event tasks
  (readiness, attendee upload), two lead tasks (export, test a thank-you email),
  two CRM tasks (missing Salesforce leads, Zapier), one start-over request,
  and one unrelated task (invite someone to Zoom). Check the selected skill,
  the first task topic and that mutations stop at the approval prompt. Romify supplies the questions, performs setup after the answers, and returns what the plugin should show: the event check, summary, and team training link. The plugin does not research or define the setup rules itself.

### Local setup

| Target       | First rollout                | Local setup                                                                                                                                                                                                                                    |
| ------------ | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `claude`     | Active                       | Run `claude --plugin-dir dist/claude` and check `/mcp`, or use the generated repo marketplace. For Claude chat or Cowork, open **Customize → Plugins → Add → Upload plugin** and use the Claude ZIP, then connect Romify under **Connectors**. |
| `openai`     | Active                       | Deploy registers the local marketplace and installs the plugin with its connection in Codex. See [local Codex setup](#install-the-local-build-in-codex). ChatGPT desktop can browse the same catalog; test it separately.                      |
| `gemini-cli` | Available from this checkout | [Build and test the Gemini CLI extension](#build-and-test-the-gemini-cli-extension).                                                                                                                                                           |

### Build and test the Gemini CLI extension

Use a current Gemini CLI with extension skills support. From this checkout:

```sh
npm ci
npm run build -- --target gemini-cli
gemini extensions install ./dist/gemini-cli
npm run test:gemini-cli -- --skip-live
```

For development, use `gemini extensions link ./dist/gemini-cli` instead so rebuilds take effect in new sessions. `npm run deploy:gemini-cli -- --confirm-access` builds and verifies the package, then links it for a development Hub or installs it for production.

Follow the [Gemini CLI sign-in steps](#gemini-cli) after installing. The native test checks the enabled extension, Hub connection settings, and skills; it does not sign in for you.

The build also updates the root Gemini manifest and skills for direct GitHub installs from `main`. Commit them together with the regenerated `dist/gemini-cli/` package. Use a production build before distributing the extension to people who need live event data.

### Install the local build in Codex

From the checkout, run `npm run deploy:openai`, or if the marketplace is already registered, run `codex plugin add romify@romify-openai`. Then sign in to the **bundled** connection:

```sh
codex mcp login romify --oauth-client-registration dcr --scopes romify:read,romify:write,romify:external,romify:account
```

Approve sign-in in the browser, then start a fresh Codex session and ask “Who am I connected as in Romify?” No separately configured server is needed. The command requests the standard customer scopes. On any environment, check that the connector points to your Hub before approving changes.

If the marketplace is already registered for another source, keep using that source or remove its registration before switching to this checkout.

The local marketplace uses `dist/openai-codex/`, a Codex-compatibility build generated from the same skills and metadata. Codex CLI 0.174.0 loaded the skills but not the bundled connection from the portable layout. The bundled connection uses OAuth discovery for the resource identifier; an explicit override can make Codex send it twice. The portable OpenAI submission package and ZIP remain separate; don't point the local marketplace at that upload folder.

### Private hosted ChatGPT (development workspace)

This is separate from both the local Codex marketplace and public submission. A workspace import with `mcp.json` or `.mcp.json` can be classified **Desktop only**, even for a remote HTTPS server. App references do not change that classification on their own.

1. In the intended ChatGPT web workspace, choose **Plugins → + → Add custom MCP server**. Set the Hub configuration to your development Hub locally, then use its MCP URL, choose OAuth with dynamic registration if offered, create the connection, and sign in. Check the tool list, then try the registered connection directly in a new web conversation. Workspace plan, role, and app policies apply.
2. Copy the `plugin_asdk_app_…` ID from the plugin page URL (or the underlying `asdk_app_…` ID). Run `npm run build:chatgpt-hosted -- --app-id '<registered app ID>'`. Supply only the ID, never a sign-in URL, callback or credential. The build creates a workspace catalog in `dist/openai-hosted/` and a package-only ZIP in `dist/archives/`; both are git-ignored.
3. For the documented GitHub workspace import, put the generated catalog and its `plugins/` directory together in a private distribution repo readable by the workspace admin. In **Admin Console → Plugins → Add → Import marketplace**, select that repo and the directory containing the catalog. Enable the registered app for the intended roles, install the imported plugin, and confirm it is not marked **Desktop only**. Sync after updates. [OpenAI workspace import guide](https://help.openai.com/en/articles/20001504-importing-and-syncing-plugin-marketplaces-from-github).
4. In a fresh hosted web conversation, select **Romify MCP** with `@`. Ask it to verify the signed-in Romify user and organization using its tools, then ask it to list events. Compare to the dev Hub rather than accepting an answer inferred from the chat profile.

The private hosted build references the workspace app as required and deliberately contains no raw MCP configuration. It does not touch the local Codex package, marketplace, or credentials. To restore the existing local install if necessary, run `npm run deploy:openai`; do not point Codex at the hosted marketplace. For public distribution, use the portable package rebuilt against production via **With MCP**, not the private workspace ZIP: the public portal does not accept `.app.json` references.

### Live smoke test

```sh
npm run smoke:mcp
```

The test uses SDK discovery, DCR and authorization code with PKCE. It opens a browser on macOS/Linux for Romify sign-in and listens only on `127.0.0.1:53683`. It checks tool titles and action annotations, and prints routing results without printing your account response. Add `--verify-refresh` to verify refresh with an existing authorization, or `--show-guidance` to see the live index and start topic. It does not create or edit Romify records. Its credential cache is `~/.romify-plugin-smoke/<hub-hostname>.json`, created with permissions `0600` outside the repository; remove that one file to force registration and sign-in again. WIQD provisioning state also stays outside the repo, under `~/.romify-plugins/copilot-m365/`. Do not copy either location into the repo or logs. Use the development Hub and synthetic records for client tests.

### Manual end-to-end checklist

Required now: **Claude web/Cowork and Claude Code**, and **ChatGPT desktop or developer mode and Codex**. Complete the following in each:

- [ ] Install Romify and sign in to the development Hub.
- [ ] Ask “Who am I connected as in Romify?” Confirm it checks the connected identity and reports the intended company and user rights.
- [ ] Ask “List my events.” Confirm event links open the right records in the Hub.
- [ ] Ask to rename a disposable dev event. Confirm the assistant shows the before and after and waits for human approval of the exact change. Cancel once and confirm nothing changed. On a separate preview, approve explicitly and verify the outcome in the Hub.
- [ ] Confirm replies sound like an event teammate and don't expose tool names, identifiers, or raw data.

Repeat these checks when rolling out the Gemini CLI extension. Microsoft 365 sideload, GitHub Copilot installation, Gemini app console registration and linking, and Gemini Enterprise connector setup remain separate rollouts.

## Accounts and permissions

Use an account on the configured Romify Hub. Use a Romify administrator for setup and full validation; ordinary users retain their own rights. Romify server administrators must verify each client's redirect URLs before rollout.

| Client          | Test and organization rollout                                                                                                                   | Public distribution (production Hub only)                                                                                                                                                                                         |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ChatGPT / Codex | Sign in to Codex or ChatGPT and use an eligible workspace with custom plugins enabled. A ChatGPT workspace admin can publish to selected roles. | Use the [OpenAI submission portal workflow](https://developers.openai.com/plugins/deploy/submission) with an eligible publisher account, production endpoint, and verified listing. ChatGPT and Codex share the public directory. |
| Claude          | Use Claude Code or a Claude account with plugin upload enabled. Organization owners or admins control availability and connector policy.        | Submit to Anthropic through the [Claude submission workflow](https://claude.com/docs/plugins/pre-submission-checklist) using only the production plugin folder, its license, and approved branding.                               |
| Gemini CLI      | Use a signed-in Gemini CLI account. Organization users need to follow their Gemini and extension policies.                                      | Publish a production [Gemini CLI extension](https://geminicli.com/docs/extensions/) in a GitHub repository or release for installation and gallery discovery.                                                                     |

### Developer authentication notes

The Romify sign-in page grants delegated OAuth rights: `romify:read` for viewing, `romify:write` for changes, `romify:external` for leads and external systems, and `romify:account` for account tasks. The selected client's consent and Romify's role checks determine what is available. Request all four customer scopes. Romify requests all four at consent when a client omits the scope parameter. The smoke test uses all four and makes no changes. Plugin packages must never include staff permissions, passwords, client secrets or user tokens. Replace placeholder artwork before public submission.

## Releasing to the directories

**Production cutover.** Change only the `hub` value in [Hub configuration](config/environments.json) to `https://hub.romify.io`. Bump the [package version](package.json), then run `npm run build` and `npm run validate -- --offline`. Keep the plugin ID `romify` and the marketplace names unchanged. Users should sign in again when the connection moves to production.

**Listing inputs.** Set the verified publisher and public listing links in [submission configuration](config/submission.json). The publisher must match the portal's verified name in plain ASCII. The offline checks report any values still needed from Romify; they are not a replacement for the portals' own checks. Use approved brand artwork, not the placeholder images.

**Claude**

1. Run `claude plugin validate --strict dist/claude`.
2. Run `npm run validate:submission -- --target claude`.
3. A release owner creates the dedicated release branch or tag, points the directory at it, and selects **Validate** in the [Claude developer portal](https://claude.ai/directory/manage). Submit only `dist/claude/`, one plugin per submission. The directory rescans new commits on the branch or tag it follows; do not point it at the default branch.

**OpenAI**

1. Run `npm run validate:submission -- --target openai`.
2. A release owner uploads `dist/archives/romify-openai.zip` in the [OpenAI submission portal](https://developers.openai.com/plugins/deploy/submission). Do not upload the Codex compatibility folder or private hosted build.
3. In the review panel, add the reviewer demo account (email and password, no MFA), [five positive and three negative cases](docs/submission/openai-test-cases.md), a video walkthrough link, and release notes. Enter credentials only in the review panel.
4. Metadata, icon, or skill changes need a new ZIP and review. Server changes are rescanned daily. New tools are not available in ChatGPT until approved, so ship server tools before releasing skills that need them.

## License

The plugin files are licensed under [Apache 2.0](LICENSE). Using the Romify service requires a Romify account and is governed by your organization's Romify agreement and the Romify End User License Agreement. The Romify name and logo are not licensed. See [NOTICE](NOTICE).
