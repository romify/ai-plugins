# Romify plugins

<!-- event-team:start -->
Romify helps event teams set up shows and lead forms, review leads after a show, send them to Salesforce or HubSpot, and prepare follow-up emails. A flow is the form your booth staff fill in: contact details and qualifying questions.

Connect with your own Romify account. Ask “Who am I connected as in Romify?” before working on an event, then try “List my events.” Your permissions determine what you can see or change. When you ask for a change, review what will happen and approve it before it goes through.

To answer your request, your assistant and Romify may exchange event names, contact details, and lead form answers. Only share details you're allowed to use. [Get help with Romify](https://help.romify.io/).
<!-- event-team:end -->

## Build and validate

The version in the package manifest drives plugin releases and the `metadata.version` in every generated skill. Rebuild the packages after bumping it.

Use Node.js 22 LTS or later. From this checkout:

```sh
npm ci
npm run build
npm run validate -- --offline
npm test
```

All client packages use one stable plugin and connection ID, `romify`, displayed as **Romify MCP**. The [Hub configuration](config/environments.json) defaults to the production Hub. For local development, set the Hub URL in your checkout and do not commit that override or the packages built from it.

Packages and guides are in `dist/<target>/`; uploads are in `dist/archives/`. Both commands accept `--target <target>`. Builds update only the catalogs for selected targets. The Claude and OpenAI marketplace manifests and the package trees they reference (`dist/claude/` and `dist/openai-codex/`) are checked in so clients can install directly from GitHub without building. When changing shared metadata or skills, rebuild Claude and OpenAI and include the regenerated files in the same change. Archives, the portable public-submission package, the private hosted package, and the other targets' generated output remain ignored. See [schema provenance](schemas/README.md). Build and validation use no network or accounts once Node dependencies are installed. Without `--offline`, validation also invokes the Claude validator if installed; the Microsoft native validator runs in its provisioning workflow. Codex, Copilot CLI and Gemini CLI smoke checks are separate from offline validation.

### Install from the GitHub marketplace

- **Claude web or Cowork:** Open **Customize → Plugins → Add marketplace**, enter `https://github.com/romify/ai-plugins`, and choose **Sync**. Install **Romify MCP** and sign in under its bundled **Connectors** section. On managed plans, your workspace owner may need to enable it.
- **Claude Code:** Run `claude plugin marketplace add romify/ai-plugins`, then `claude plugin install romify@romify-claude`. In a new session use `/mcp` to sign in.
- **ChatGPT Mac app and Codex:** Run `codex plugin marketplace add romify/ai-plugins`. In the Mac app open **Plugins → Romify MCP → Romify MCP**, or run `codex plugin add romify@romify-openai` in Terminal. Sign in to the bundled connection. If you already registered the local checkout under the same marketplace name, you can keep using it; remove that registration first only if you want to switch to GitHub.

ChatGPT on the web does not use the desktop catalog. Use the [private hosted workflow](#private-hosted-chatgpt-development-workspace) if you need the bundled skills in a web conversation.

If you previously installed `romify-dev` or `romify-test`, replace that installation with `romify` and sign in to the bundled connection again.

## Deploy and test individually

### Starter prompts

| Prompt | Expected answer |
| --- | --- |
| What can Romify do for my events? | An account-specific overview, a table of what Romify can help with before, during and after a show, and one suggested next step. |
| Set up Romify for my next trade show | Guided first-time setup when needed, or a status summary and next action if the account is already set up. |
| Show my latest leads and send them to my CRM or marketing automation | Recent leads, their delivery status, and the available destinations. Sending or resending requires approval of the exact change. |

ChatGPT and Codex promote the exact text through `interface.defaultPrompt` (three prompts, at most 128 characters each). Microsoft 365 Copilot adds short titles in `conversation_starters` without changing the text. Claude, GitHub Copilot and Gemini CLI show copyable examples in package documentation. Gemini app and Gemini Enterprise setup bundles include the same examples in their starter-prompt guides, not as native buttons.

Run `npm run deploy:<target>` or `npm run test:<target>`. `npm run deploy:active` preflights and deploys only the entries in [target config](config/targets.json): Claude and OpenAI. Production deploy commands require typing `deploy prod` in a terminal. None of the deploy commands publishes publicly.

For a new account or unfinished setup, the plugin offers first-time setup before the original request. Romify supplies the questions, performs setup after the answers, and returns what the plugin should show: the event check, summary, and team training link. The plugin does not research or define the setup rules itself.

The core skills route to the live guidance for first setup, events and lists,
leads and follow-up, CRM and outgoing deliveries, and team and account tasks.
Start-over requests follow Romify's review and approval flow.

### Event results dashboards

Three separate skills route summary, single-event and head-to-head requests.
They read Romify without changing, sending or exporting leads.

| Skill | Try asking | What you get |
| --- | --- | --- |
| Summary | “Show our completed events from the last 6 months.” | The 10 latest completed events by default, with a choice of number and period; event totals and who the leads are. |
| Event | “Make a dashboard for Dreamforce 2026.” | One event at any stage, with lead and capture totals, staff activity and who the leads are. |
| Comparison | “Compare Dreamforce and SaaStr.” | Two events side by side, with differences and charts that compare shares. For more than two, ask for a summary of those events. |

All three keep contact details out of the dashboard. Country and state come
from contact information; industry, employees and revenue come from the company
profile Romify builds for the lead. Missing values are shown as Unknown.

| Target | Output for all three styles |
| --- | --- |
| Claude | A live dashboard when the client offers a live dashboard or data artifact. Summary has number and period controls, Event has a show picker, and Comparison has two. The data runs with each viewer's own Romify access. Other Claude clients, including Claude Code, use snapshots. |
| ChatGPT and Codex | A timestamped snapshot using native charts or visual output where available, otherwise a self-contained HTML dashboard or canvas. |
| GitHub Copilot and Microsoft 365 Copilot | The same snapshot. GitHub Copilot uses the skills; Microsoft 365 uses the built-in agent instructions. |
| Gemini CLI | The same snapshot, with the dashboard instructions built into the extension. |
| Gemini app and Gemini Enterprise | The same snapshot when the supplied dashboard instructions are added to the app or supplied in chat. A connection alone does not install skills. |

Snapshots use data read in the conversation. Ask to refresh one or choose a
different event, event count or time period.

### Developer checks for skill routing

- `npm run smoke:mcp` checks both directions of topic coverage
  and prints a topic-by-skill matrix. The connection needs read and write
  discovery access, but the smoke test does not make changes.
- `npm run eval:triggers` runs the 63-prompt corpus with the local Claude
  package and prints per-skill precision and recall, including dashboard style
  selection and prompts that should stay with lead review, event setup or a
  non-Romify task. It requires a signed-in Claude Code session.
- ChatGPT manual checklist: in developer mode with the rebuilt package,
  try two account/team tasks (invite an admin, buy scans), two event tasks
  (readiness, attendee upload), two lead tasks (export, test a thank-you email),
  two CRM tasks (missing Salesforce leads, Zapier), one start-over request,
  and one unrelated task (invite someone to Zoom). Check the selected skill,
  the first task topic and that mutations stop at the approval prompt. Romify supplies the questions, performs setup after the answers, and returns what the plugin should show: the event check, summary, and team training link. The plugin does not research or define the setup rules itself.

| Target | First rollout | Local or console setup |
| --- | --- | --- |
| `claude` | Active | Run `claude --plugin-dir dist/claude` and check `/mcp`, or use the generated repo marketplace. For Claude chat or Cowork, open **Customize → Plugins → Add → Upload plugin** and use the Claude ZIP, then connect Romify under **Connectors**. |
| `openai` | Active | Deploy registers the local marketplace and installs the plugin with its connection in Codex. Follow the sign-in instructions below. ChatGPT desktop can browse the same catalog; test it separately. |
| `copilot-m365` | Not yet deployed | Install WIQD and use `deploy:copilot-m365 -- --tenant <tenant-id> --confirm-access`. The source action has an unresolved vault reference. WIQD generates the DCR action registration, validates and provisions in the selected tenant, then emits a sideload ZIP. If needed, upload it in Teams under **Apps → Manage your apps → Upload a custom app** and try it in Copilot. See the compatibility report before provisioning. |
| `github-copilot` | Not yet deployed | Sign in to Copilot, then run deployment with `--confirm-access`. In VS Code, add the delivered marketplace in agent plugin settings and enable Romify; the same catalog works in the Copilot CLI. |
| `gemini-cli` | Available from this checkout | [Install and connect in Gemini CLI](#install-and-sign-in-to-romify-in-gemini-cli). |
| `gemini-app` | Not yet deployed | Deployment prepares the listing, square placeholder, and registration checklist. Follow the generated guide in the Connected Apps console; the command does not register anything remotely. |
| `gemini-enterprise` | Not yet deployed | Deployment prepares a connector settings file and admin guide. Follow the console instructions in the intended Cloud project. The documented custom MCP creation flow is console-only; the script does not change Cloud resources. |

### Install and sign in to Romify in Gemini CLI

Use a current Gemini CLI with extension skills support. From this checkout:

```sh
npm run build -- --target gemini-cli
gemini extensions install ./dist/gemini-cli
npm run test:gemini-cli -- --skip-live
```

For development, use `gemini extensions link ./dist/gemini-cli` instead so rebuilds take effect in new sessions. `npm run deploy:gemini-cli -- --confirm-access` builds and verifies the package, then links it for a development Hub or installs it for production.

Open a new `gemini` session and sign in to Gemini if prompted. Run `/mcp auth romify` and complete the separate Romify sign-in in your browser. Use `/mcp list` to confirm `romify` is connected, then ask “Who am I connected as in Romify?” and “List my events.” The native test checks the enabled extension, Hub connection settings, and skills; it does not sign in for you.

The build also creates `dist/archives/romify-gemini-cli.zip`. To install from the ZIP, extract it and pass the directory containing `gemini-extension.json` to `gemini extensions install`. For public distribution, build with the production Hub and use the extension ZIP as the asset in a dedicated extension release.

### Install and sign in to Romify MCP in Codex

From the checkout, run `npm run deploy:openai`, or if the marketplace is already registered, run `codex plugin add romify@romify-openai`. Then sign in to the **bundled** connection:

```sh
codex mcp login romify --oauth-client-registration dcr --scopes romify:read
```

Approve sign-in in the browser, then start a fresh Codex session and ask “Who am I connected as in Romify?” No separately configured server is needed. To test changes, sign in again with the additional permissions required by the operation.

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

| Client | Test and organization rollout | Public distribution (production Hub only) |
| --- | --- | --- |
| ChatGPT / Codex | Sign in to Codex or ChatGPT and use an eligible workspace with custom plugins enabled. A ChatGPT workspace admin can publish to selected roles. | Use the [OpenAI submission portal workflow](https://developers.openai.com/plugins/deploy/submission) with an eligible publisher account, production endpoint, and verified listing. ChatGPT and Codex share the public directory. |
| Claude | Use Claude Code or a Claude account with plugin upload enabled. Organization owners or admins control availability and connector policy. | Submit to Anthropic through the [Claude submission workflow](https://claude.com/docs/plugins/pre-submission-checklist) using only the production plugin folder, its license, and approved branding. |
| Microsoft 365 Copilot | Sign in to the intended tenant with Copilot and custom app upload enabled; the tester needs tenant permission to provision and sideload. A Microsoft 365 admin approves tenant catalog submissions. | Use [Partner Center](https://learn.microsoft.com/en-us/plugins/package-plugin) for public certification. Tenant-only submission and approval use the tenant catalog and Microsoft 365 admin center. |
| GitHub Copilot | Use a Copilot account or assigned seat whose policy permits plugins and marketplaces. Organization administrators manage policies and approved marketplace access. | Publish the production package and catalog in a [GitHub marketplace repository](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/create-and-share-plugin-marketplaces) and distribute its repository URL. |
| Gemini app | Use a Google developer account with access to the listing in the Connected Apps console; testers need an eligible Gemini account. | Use the [Connected Apps platform](https://developers.google.com/connected-apps/mcp/oauth) console to register and submit the production listing for review. |
| Gemini Enterprise | Use a Google Cloud project with a Gemini Enterprise app. The setup user needs Discovery Engine Editor; an Organization Policy Administrator must allow custom MCP data stores for that project. | This is customer-admin distribution, not a public directory. Provide the production guide and arrange dedicated client registration per customer. See [setup requirements](https://docs.cloud.google.com/gemini/enterprise/docs/connectors/custom-mcp-server/set-up-custom-mcp-server). |
| Gemini CLI | Use a signed-in Gemini CLI account. Organization users need to follow their Gemini and extension policies. | Publish a production [Gemini CLI extension](https://geminicli.com/docs/extensions/) in a GitHub repository or release for installation and gallery discovery. |

### Developer authentication notes

The Romify sign-in page grants delegated OAuth rights: `romify:read` for viewing, `romify:write` for changes, `romify:external` for leads and external systems, and `romify:account` for account tasks. The selected client's consent and Romify's role checks determine what is available. The smoke test requests read and write access for discovery but makes only read calls. Plugin packages must never include staff permissions, passwords, client secrets or user tokens. Replace placeholder artwork before public submission.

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
