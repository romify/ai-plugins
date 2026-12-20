import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { strToU8, zipSync } from 'fflate';
import { PNG } from 'pngjs';
import {
  archivePath, archiveTargets, catalogs, catalogSource, conversation, entrypoint, guidance, json, marketName, meta, options,
  platforms, root, scopes, submission, targetDir, targets, version, write,
} from './common.mjs';

const { tools, skills } = guidance;
const dashboardStyles = ['summary', 'event', 'compare'];
const userDashboardStyles = ['users', 'user-history'];
const dashboards = Object.fromEntries(await Promise.all(
  ['common', ...dashboardStyles, ...userDashboardStyles, 'snapshot', 'claude'].map(async (name) => [
    name, (await readFile(join(root, 'shared/guidance/dashboards', `${name}.md`), 'utf8')).trim(),
  ]),
));
const dashboardName = (style) => `romify-dashboard-${style}`;
const userDashboardGuides = Object.fromEntries(userDashboardStyles.map((style) => [dashboardName(style), dashboards[style]]));
const dashboardSkills = skills.filter(({ name }) => dashboardStyles.some((style) => name === dashboardName(style)));
const otherSkills = skills.filter((skill) => !dashboardSkills.includes(skill));
const followCore = 'Follow the romify skill first, and offer setup if Romify recommends it.';
const connectionRoute = 'For signing in, checking identity, signing out or switching Romify accounts, use romify-sign-in instead of onboarding.';
const connectionHelp = 'Ask “Who am I signed in as?”, “Switch to my other Romify account” or “Sign me out.” Signing out ends the Romify connection for all chats in this app that share it. Sign in again through the app’s Romify connector settings.';
const signIn = `1. Call ${tools.principal} to check the connection. If not connected or Romify rejects the sign-in, tell the user to sign in to Romify through this app’s connector or app settings. Never ask for a password, code or credentials and never sign in for the user.
2. Say who is signed in, the Romify organization, their role and their permissions in event-team terms. Use “sign in”, “sign out”, “Romify connection” and “permissions”. Leave all protocol names, permission identifiers and error codes out of replies. Do not start workspace setup for these requests.
3. Only on a request to sign out, disconnect, revoke this connection or switch accounts or organizations, first say that all chats using this same Romify connection in this app will be signed out. Then call ${tools.signOut} and report the result. On success, discard the old credentials and explain that signing in again through the app’s Romify connector settings creates a new connection. If you cannot complete sign-out, say so plainly and point the user to the app’s settings to check the connection.
4. To switch, ask the user to sign in again there as their other Romify user. Do not claim the switch is complete until ${tools.principal} on the new connection confirms it.`;
const starterList = `\n## Try asking\n\n${meta.prompts.map(([, text]) => `- ${text}`).join('\n')}\n`;
const licenseSection = "\n## License\n\nThe plugin files are licensed under Apache 2.0. Using the Romify service requires a Romify account and is governed by your organization's Romify agreement and the Romify End User License Agreement. The Romify name and logo are not licensed.\n";
const marketplaceRepository = new URL(meta.repository).pathname.slice(1);
const legalFiles = Object.fromEntries(await Promise.all(['LICENSE', 'NOTICE'].map(async (name) =>
  [name, await readFile(join(root, name), 'utf8')],
)));
const routeLines = ({ routes }) => Object.entries(routes)
  .map(([task, topic]) => `- ${task}: read \`${topic}\`.`).join('\n');
const offerFirst = 'If Romify recommends setup, offer it once in Romify’s words unless the request is specifically about a meeting booking link. If declined, help with the original request.';
const capabilityOverview = `For a capability overview, verify identity first. Read permitted live event names, dates, status and lead counts, lead forms, and connections. Start with one line on company, user rights, event and lead-form totals, and Salesforce or HubSpot status; say if setup or a fact is unavailable. Use a compact table: When | What I can help with | Try saying. Give each row a copyable example:
- Before the show: planning, lead forms, guest lists, staff and readiness or training.
- At the booth: staff scan badges and business cards in Romify's mobile app; you set up and review, not scan.
- After the show: qualify leads, export to Excel, prepare follow-up email, deliver leads and fix failed sends.
- Your account: team rights, scans, purchases and billing.
Explain that changes need approval. End with one question: offer setup in Romify's words if unfinished, a readiness check for an upcoming event, or lead review for a recent show.`;
const setupAnswer = `Check identity and setup state first. If already set up, do not restart: summarize upcoming events, lead forms, connections and gaps from permitted reads. Offer one next step: add the show, check readiness, or connect a CRM. Don't mention starting over unless asked.
For new or unfinished setup, let Romify lead. Relay its opening message rather than paraphrasing the effects or adding your own questions. Give brief progress if known. Present the returned results and links; finish with Romify's training instruction as given, without adding a different handoff.`;
const leadReview = `For latest leads and delivery, start with identity. Find the show with the latest leads; if several recent shows have leads, ask which, giving dates and counts. If none, say so and offer setup or a next step. Read the show's leads, form answers, connections and delivery status with permitted live reads. Summarize dates, total leads, top companies and how many qualified, naming the form answer used; never guess if no qualifying signal exists. Show up to ten relevant leads in a table: name, company, job title, key answers, scan time and delivery status. Omit unneeded contact details and link to the full list only if Romify gives a link. Then follow romify-crm for delivery.`;
const leadDelivery = `During first-time setup, check the existing CRM account in the setup status before asking for sign-in. Reuse a healthy account; follow Romify's recovery choices for failures.

For lead delivery, show counts sent, waiting and failed by destination and plain-language reasons where known. If Salesforce or HubSpot is connected, say how it is used only if known. Offer to send or resend missing or failed leads: show the exact leads and destination, wait for approval, then verify actual delivery. Accepted is not delivered.
If no destination is connected, use a table: Destination | How it works | What you need. Cover direct Salesforce or HubSpot (an admin signs in; HubSpot may be used for marketing), other marketing automation (Marketo, Salesforce Account Engagement/Pardot and Eloqua are not direct connections; use an automatic send, Zapier or an existing Salesforce connection only if supported), Excel for manual import, and Romify follow-up email. Ask which route they want, or offer one relevant next step. Do not send, resend, export to another party or email without approval of the exact change.`;
const meetingScheduler = `A HubSpot Meetings, Calendly or Chili Piper URL is a booking link, not a CRM connection or a user profile booking link. Check that Meeting Scheduler is available for this account, then use romify_tool_map to find and list existing links. Match “my link” to the signed-in person; ask who owns it if the connection is shared. A personal link covers all events; a team link can cover one event or all events.
Use \`customParameters\` on any personal or general link. For example, set HubSpot's \`message\` property to \`Met at {{eventName}}\`. List supported values with \`romify_list_magic_words\` in the \`BOOKING_LINK\` context. Read the current link before editing: the supplied list replaces all custom parameters. Do not put internal notes or answers the visitor should not see in a URL.

To add a link, preview and get approval to save it inactive. Test it with romify_preview_booking_link using its ID and the intended event ID. The preview supplies a synthetic contact and shows rendered parameters, warnings and which qualifying answers were supplied or defaulted. Use option labels or values for sample answers. Invalid samples are left out; if none are valid, the preview uses the question’s default when available. Event dates match the dates shown on the event. Ask the user to open the URL and check the booking form before activating. Do not confirm an appointment when testing. Read the latest link, then preview activation separately and get approval. To verify coverage, preview by event and rep: active personal, then active event-specific, then active all-events. If no link applies, Schedule is hidden. Archive an obsolete link rather than deleting it.`;
const badgeKits = `Read the live badge-scanning guidance. For a pasted organizer email or PDF, match the event edition and provider (including the service address if ambiguous), then use the badge-kit catalog to map document labels to the required settings. Send only the needed values to the setup tool, including organizer-issued access keys. Ask only for required settings that are missing or unclear; do not send the user to Hub to re-enter what they provided. For example, a SPARGO sample Badge ID is not the Device ID that pairs with its access key.
Review the exact preview, including the entered settings. Save the settings the customer has now, say what is still missing and when it usually arrives. A complete kit makes Badge (QR) primary for this event only; show the change in the same approval. Only assignments whose reusable lead form allows Badge (QR) switch. Name assignments that keep their methods and explain why. Reusable lead forms never change. Switching back restores Badge (AI), Business Card, or the next available method on each assignment. A sample test is separate: show its preview and ask first, even if the person supplied the badge. The organizer may record it as a booth scan. Run one test only after approval and explain the result in plain words. If the Maritz system is unclear, use the catalog’s customer wording and help the person ask Maritz Exhibitor Services. Do not list addresses alone or try the other system without asking. Never approve the save or test for the person. If you cannot ask them, return the preview to whoever started you.`;
const answerGuides = {
  romify: capabilityOverview,
  'romify-onboarding': setupAnswer,
  'romify-leads': leadReview,
  'romify-crm': leadDelivery,
  'romify-events': badgeKits,
  'romify-meeting-scheduler': meetingScheduler,
  ...userDashboardGuides,
};
const onboarding = `1. Call ${tools.onboarding} directly once the user agrees. Do not research the event or company yourself or read other guidance first. If the setup option is unavailable, direct the user to Setup › Setup guide in Romify Hub.
2. Show Romify's opening message and ask its questions one at a time. Let users give an optional lead goal and budget with the event name; do not ask separately. Pass supplied values in event research and submit answers as leadGoal and budget (amount and optional currency). Show them in the event review. At CRM, use the setup tool's live connection evidence: reuse one healthy account, ask which to use if both work, and offer reconnect or skip only as available.
3. Say setup is underway, submit all answers together, and quietly check at the interval Romify gives you.
4. When Romify needs the user, relay its message, link and choices as given. Send back only what the user actually said.
5. If the event is unconfirmed, ask for dates and city or an organizer link. Relay the reason and offered recovery choices. If CRM could not be verified, offer reconnect or continue without CRM when available. For a persistent conflict, offer retry or a start-over review, not waiting. Retry only on request; never confirm for the user.
6. When done, show Romify's summary rows as given, including every limitation and any separate note. Do not guess where any result came from. End with the training instruction and link Romify returns.

If asked to start setup over, read the onboarding guidance, use Romify's start-over option, explain that it removes all event lead management events, captures, leads and forms, follow-up emails and CRM connections, including records created outside setup, and wait for explicit approval before applying it. If Romify refuses, relay its sentence.`;
const routing = `${connectionRoute} Otherwise, first call ${tools.principal} to check identity, setup, and permissions. If disconnected or under-scoped, reconnect with all four customer permissions. For first-time Romify setup, follow romify-onboarding. For meeting booking links, follow romify-meeting-scheduler instead. ${offerFirst} If they accept, follow romify-onboarding. For other tasks read start from ${tools.guide}, use its index to find the task topic, then use ${tools.finder} for the right action.`;
const routes = otherSkills.map((skill) => [
  skill.name,
  answerGuides[skill.name],
  skill.name === 'romify-onboarding' ? onboarding
    : skill.name === 'romify-sign-in' ? signIn : routeLines(skill),
].filter(Boolean).join('\n')).join('\n\n');
const dashboardTopics = Object.values(dashboardSkills[0].routes).map((topic) => `\`${topic}\``).join(', ');
const dashboardRoute = `For dashboards, read ${dashboardTopics} from ${tools.guide} after checking identity.`;
const dashboardStart = `First call ${tools.principal} to check identity, setup and permissions. If disconnected or under-scoped, reconnect with all four customer permissions. Read start from ${tools.guide} and use ${tools.finder}.`;
const dashboardInstructions = (styles, target) => [
  dashboards.common, ...styles.map((style) => dashboards[style]),
  ...(target === 'claude' ? [dashboards.claude] : []), dashboards.snapshot,
].join('\n\n');
const dashboardContext = `${dashboardRoute}\n\n${dashboardInstructions(dashboardStyles)}`;
const instructions = `${routing}\n\n${routes}\n\n${dashboardContext}\n\n${conversation.trim()}`;
// This client has one instruction field (8,000 characters), not per-task skills.
const m365Routes = otherSkills.filter(({ name }) => !Object.hasOwn(userDashboardGuides, name)).map(({ name, routes }) =>
  `${name.replace(/^romify-/, '')}: ${Object.values(routes).join(', ')}`).join('\n');
const m365Answers = `Overview: company, rights, event/form totals, CRM and example prompts. Staff scan in app.
Setup: if done, summarize events, forms, connections and gaps. Else relay onboarding verbatim, no extra reads. Submit together; relay progress and results. Never retry or confirm for the user. Review removals and get approval for start-over.
Lead review: identify show by dates/counts. Give totals, top companies and verified qualifying counts. Show up to ten: name, company, title, answers, scan time, delivery and returned links.
Delivery: show sent, waiting, failed and why by destination. Get approval for exact leads/destination; verify delivery. If disconnected, compare Salesforce, HubSpot, supported automation, Zapier, Excel and Romify email.`;
const m365BadgeKits = 'Badge kits: follow badge-scanning. Submit kit keys only to the setup tool. Save partial kits; complete kits make QR primary for this event.';
const m365Instructions = [
  `Connection requests: call ${tools.principal}; report user, organization, role and permissions. If disconnected, direct sign-in through app settings. On sign-out or switch request only, explain all chats sharing this connection sign out, then call ${tools.signOut}. Stop using it; direct sign-in with the desired account. Never request credentials or sign in for the user.`,
  `Otherwise call ${tools.principal}; reconnect with all four customer permissions if needed. Offer recommended setup once, except for booking links. If accepted, call ${tools.onboarding}. Else read start from ${tools.guide} and use ${tools.finder}.`,
  `Topics:\n${m365Routes}`, m365Answers, m365BadgeKits, 'Booking links: read meeting-scheduler. Check availability, approve inactive save, test without booking, then approve activation. Verify by event and rep.',
  `Event dashboards: read ${dashboardTopics}.\n\n${dashboardInstructions(dashboardStyles)}`,
  'Users: page list_users summaries; exclude deleted and marked support accounts by default. Count by role/status. On completed events, average assignments including zeros; rank by leads captured. Label partial reads.',
  'Teammate event history: resolve one user; page list_events by userId. Show past assignments, not attendance. For activity, count event captures filtered by capturer.',
  'Use Hub words and returned links. Hide secrets. Preview changes, get approval, apply and verify.',
].join('\n\n');

function skillFiles(target) {
  return Object.fromEntries(skills.map((skill) => {
    const style = dashboardStyles.find((style) => skill.name === dashboardName(style));
    let sections;
    if (style) {
      sections = [dashboardStart, dashboardRoute, dashboardInstructions([style], target)];
    } else if (Object.hasOwn(userDashboardGuides, skill.name)) {
      sections = [dashboardStart, routeLines(skill), userDashboardGuides[skill.name]];
    } else if (skill.name === 'romify') {
      sections = [routing, routeLines(skill), conversation.trim(), capabilityOverview];
    } else if (skill.name === 'romify-onboarding') {
      sections = [followCore, setupAnswer, onboarding];
    } else if (skill.name === 'romify-sign-in') {
      sections = [signIn];
    } else {
      sections = [
        skill.name === 'romify-meeting-scheduler'
          ? `First call ${tools.principal} to check identity and permissions. Do not start first-time setup for a booking-link request.`
          : followCore,
        `For the request, read the matching topic from ${tools.guide}:\n${routeLines(skill)}`,
        answerGuides[skill.name],
      ].filter(Boolean);
    }
    return [
      `skills/${skill.name}/SKILL.md`,
      `---\nname: ${skill.name}\ndescription: ${JSON.stringify(skill.description)}\nmetadata:\n  version: ${json(version).trim()}\n---\n\n${sections.join('\n\n')}\n`,
    ];
  }));
}

function png(size, outline = false) {
  const image = new PNG({ width: size, height: size });
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const central = x >= size / 4 && x < size * 3 / 4 && y >= size / 4 && y < size * 3 / 4;
      const border = central && Math.min(x - size / 4, y - size / 4, size * 3 / 4 - x - 1, size * 3 / 4 - y - 1) < size / 8;
      image.data.set(outline ? [255, 255, 255, border ? 255 : 0] : central ? [255, 255, 255, 255] : [28, 75, 109, 255], i);
    }
  }
  return PNG.sync.write(image);
}

const svg = `<svg xmlns="${platforms.svgNamespace}" width="500" height="500" viewBox="0 0 500 500" role="img" aria-label="Romify placeholder logo">
  <rect width="500" height="500" rx="80" fill="#1c4b6d"/>
  <path d="M155 140h100a85 85 0 0 1 24 167l75 57h-77l-70-55v55h-52zm52 52v65h48a33 33 0 0 0 0-65z" fill="white"/>
</svg>\n`;
const assetNote = 'The bundled artwork is a placeholder. Replace it with approved Romify brand artwork before publication.\n';
const codexManifest = '.codex-plugin/plugin.json';

function codexFiles(files, config) {
  const { 'plugin.json': plugin, 'mcp.json': mcp, ...shared } = files;
  const { $schema, extensions, ...identity } = JSON.parse(plugin);
  const { url } = JSON.parse(mcp).mcpServers[config.name];
  return {
    ...shared,
    [codexManifest]: json({
      ...identity, ...extensions['com.openai'], skills: './skills/', mcpServers: './.mcp.json',
    }),
    '.mcp.json': json({ mcpServers: { [config.name]: { url } } }),
  };
}

export function packageFiles(target, config) {
  const files = packageContents(target, config);
  return {
    ...legalFiles,
    ...Object.fromEntries(Object.entries(files).map(([path, contents]) =>
      [path, path.endsWith('README.md') ? contents + licenseSection : contents],
    )),
  };
}

function packageContents(target, config) {
  const { name, displayName, mcp, hub, privacy, terms } = config;
  const description = ['github-copilot', 'gemini-cli'].includes(target)
    ? `${displayName}: ${meta.short}`
    : meta.short;
  const identity = { name, version, description };
  const publisher = submission.publisher || meta.author;
  const author = { name: publisher, url: hub };
  const skillPackage = skillFiles(target);
  const listingLinks = Object.fromEntries(Object.entries(submission).filter(([key, value]) => key.endsWith('URL') && value));
  const help = listingLinks.supportURL
    ? `[Get help with Romify](${listingLinks.supportURL}).`
    : 'Support link: needs a value from Romify.';
  const geminiGuides = {
    'dashboard-instructions.md': `# Romify dashboards\n\n${dashboardStart}\n\n## Event results\n\n${dashboardContext}\n\n## Organization users\n\n${dashboards.users}\n\n## One teammate's event history\n\n${dashboards['user-history']}\n`,
    'sign-in-instructions.md': `# Manage your Romify connection\n\n${signIn}\n`,
  };
  const geminiGuidanceNote = '\nUse [dashboard instructions](dashboard-instructions.md) and [sign-in instructions](sign-in-instructions.md) in an app that supports custom instructions, or supply them in the conversation with the matching request. The connection settings alone do not install skills.\n';

  switch (target) {
    case 'openai':
    case 'github-copilot': {
      const openai = target === 'openai';
      return {
        ...skillPackage,
        'plugin.json': json({
          $schema: platforms.schemas['portable-plugin'], ...identity, author, license: meta.license, homepage: hub, repository: meta.repository,
          ...(openai && { extensions: { 'com.openai': { interface: {
            displayName, shortDescription: meta.openaiShort, longDescription: meta.long, developerName: publisher,
            category: 'Productivity', capabilities: ['Read', 'Write'], ...listingLinks,
            defaultPrompt: meta.prompts.map(([, text]) => text),
            composerIcon: './assets/icon.png', logo: './assets/logo.png',
          } } } }),
        }),
        'mcp.json': json({
          $schema: platforms.schemas['portable-mcp'],
          mcpServers: { [name]: {
            type: 'streamable-http', url: mcp,
            ...(openai && { extensions: { 'com.openai': { auth: { type: 'oauth', client: { mode: 'dcr' } } } } }),
          } },
        }),
        'README.md': `# ${displayName}\n\n${meta.long}\n\n${connectionHelp}\n\n${help}\n${starterList}`,
        ...(openai ? { 'assets/icon.png': png(48), 'assets/logo.png': png(512), 'assets/README.md': assetNote }
          : { 'com.github.copilot/README.md': `This package uses the shared Romify skills and connection. There are no Copilot-only commands.\n${starterList}` }),
      };
    }
    case 'claude':
      return {
        ...skillPackage,
        '.claude-plugin/plugin.json': json({
          ...identity, displayName, author, license: meta.license, homepage: listingLinks.websiteURL ?? hub,
          repository: meta.repository, icon: './assets/icon.png',
          privacyPolicyUrl: listingLinks.privacyPolicyURL,
        }),
        '.mcp.json': json({ mcpServers: { [name]: { type: 'http', url: mcp } } }),
        'assets/icon.png': png(512),
        'assets/README.md': assetNote,
        'README.md': `# ${displayName}\n\n${meta.long}\n\nThe plugin connects only to Romify at ${new URL(hub).hostname}. Sign in with your own Romify account. What you can see and do depends on your rights. Your assistant and Romify exchange event names, contact details, and lead form answers as needed to help with your request. You approve changes before they go through.\n\n${connectionHelp}\n\n${help}\n${starterList}\n## Install in Claude Code\n\n\`/plugin install ${name} --marketplace ${marketplaceRepository}\`\n`,
      };
    case 'gemini-cli':
      return {
        ...skillPackage,
        'gemini-extension.json': json({
          ...identity, contextFileName: 'GEMINI.md', mcpServers: { [name]: { httpUrl: mcp, oauth: { enabled: true } } },
        }),
        'GEMINI.md': `${instructions}\n`,
        'README.md': `# ${displayName} for Gemini CLI\n\n${meta.long}\n\n## Install and connect\n\nRun \`gemini extensions install ${meta.repository}\`. From a checkout that contains this directory, you can also run \`gemini extensions install ./dist/gemini-cli\` from the repository root. Open a new Gemini CLI session, run \`/mcp auth ${name}\`, and sign in to Romify in the browser. Ask “Who am I connected as in Romify?” to check the connection.\n${starterList}`,
      };
    case 'copilot-m365':
      return {
        'manifest.json': json({
          $schema: platforms.schemas['m365-app'], manifestVersion: '1.23', version, id: '${{TEAMS_APP_ID}}',
          developer: { name: meta.author, websiteUrl: hub, privacyUrl: privacy, termsOfUseUrl: terms },
          name: { short: displayName }, description: { short: 'Review event leads and follow up with Romify.', full: meta.long },
          icons: { color: 'color.png', outline: 'outline.png' }, accentColor: '#1c4b6d',
          copilotAgents: { declarativeAgents: [{ id: 'romify', file: 'declarativeAgent.json' }] },
        }),
        'declarativeAgent.json': json({
          $schema: platforms.schemas['m365-agent'], version: 'v1.6', name: displayName, description: meta.long, instructions: m365Instructions,
          conversation_starters: meta.prompts.map(([title, text]) => ({ title, text })),
          actions: [{ id: 'romify', file: 'romify-action.json' }],
        }),
        'romify-action.json': json({
          $schema: platforms.schemas['m365-action'], schema_version: 'v2.4', name_for_human: displayName,
          namespace: name.replaceAll('-', ''), description_for_human: meta.short, description_for_model: meta.long,
          legal_info_url: terms, privacy_policy_url: privacy,
          runtimes: [{ type: 'RemoteMCPServer', auth: { type: 'OAuthPluginVault', reference_id: '${{ROMIFY_AUTH_CONFIG_ID}}' }, spec: { url: mcp } }],
        }),
        'color.png': png(192), 'outline.png': png(32),
        'README.md': `# ${displayName} for Microsoft 365 Copilot\n\n${assetNote}\nThis is an unprovisioned source package. Create the DCR auth configuration and provision the app in the selected tenant before packaging for sideload. Required Romify redirect: ${platforms.m365Redirect}\n`,
      };
    case 'gemini-app': {
      const redirects = platforms.geminiAppRedirectOrigins.flatMap((origin) => [`${origin}/r/*`, `${origin}/a/*`]);
      return {
        ...geminiGuides,
        'listing.json': json({
          ...identity, displayName, longDescription: meta.long, homepage: hub, support: meta.support,
          privacy, terms, logo: './logo.svg',
        }),
        'registration.json': json({ serverUrl: mcp, authorizationMetadataUrl: `${hub}/.well-known/oauth-authorization-server/oauth`, redirectAllowlist: redirects }),
        'logo.svg': svg,
        'starter-prompts.md': starterList.trimStart(),
        'README.md': `# ${displayName} for Gemini\n\n${meta.long}\n\n${assetNote}\n1. Sign in to the Connected Apps console with the account that owns the listing.\n2. Create a listing for **${displayName}** and enter the copy, legal links and square logo from this bundle.\n3. Set the connection URL to \`${mcp}\`. Use OAuth authorization code plus PKCE; prefer discovery and dynamic registration. Check that Google finds JSON metadata rather than an HTML fallback.\n4. Ask the Romify server team to allow these callback patterns:\n${redirects.map((url) => `   - \`${url}\``).join('\n')}\n5. Test linking, return to the app later to check persistent sign-in, then submit the listing for review. Do not publish a development listing.\n${geminiGuidanceNote}`,
      };
    }
    case 'gemini-enterprise':
      return {
        ...geminiGuides,
        'connector.json': json({
          ...identity, displayName, longDescription: meta.long, transport: 'streamable-http', serverUrl: mcp,
          authorizationUrl: `${hub}/oauth/authorize`, tokenUrl: `${hub}/oauth/token`,
          redirectUri: platforms.geminiEnterpriseRedirect, scopes,
        }),
        'starter-prompts.md': starterList.trimStart(),
        'README.md': `# ${displayName} for Gemini Enterprise\n\n${meta.long}\n\n1. Select the customer project and have its organization policy administrator allow custom connections in that project.\n2. Ask Romify for a dedicated OAuth client for this customer and allow \`${platforms.geminiEnterpriseRedirect}\`. Enter the credentials only in Google Cloud.\n3. In Gemini Enterprise, add a custom MCP server data store. Name it **${displayName}**, use the description above, and enter \`${mcp}\` as the Streamable HTTP URL.\n4. Use the authorization and token URLs from the connector settings. Request all four customer permissions: reading Romify, changing records, working with leads and connected systems, and managing account tasks.\n5. Attach the data store to the intended Gemini Enterprise app. Test linking and grant access only to the intended group.\n${geminiGuidanceNote}`,
      };
    default:
      throw new Error(`Unknown target "${target}".`);
  }
}

export function archive(files) {
  return zipSync(Object.fromEntries(Object.entries(files).map(([name, contents]) => [
    name, [typeof contents === 'string' ? strToU8(contents) : contents, { mtime: new Date('2026-01-01T00:00:00') }],
  ])));
}

async function catalog(target, { name, displayName }) {
  const path = catalogSource(target);
  const plugin = {
    name, description: target === 'github-copilot' ? `${displayName}: ${meta.short}` : meta.short, version,
    ...(target === 'openai'
      ? { source: { source: 'local', path }, policy: { installation: 'AVAILABLE', authentication: 'ON_INSTALL' }, category: 'Productivity' }
      : { source: path, ...(target === 'claude' && { displayName }) }),
  };
  await write(join(root, catalogs[target]), json({
    name: marketName(target),
    ...(target === 'openai' ? { interface: { displayName } } : { owner: { name: meta.author } }),
    plugins: [plugin],
  }));
}

export async function build(config, selected = targets) {
  for (const target of selected) {
    const dir = targetDir(target);
    const files = packageFiles(target, config);
    await Promise.all(Object.entries(files).map(([path, contents]) => write(join(dir, path), contents)));
    if (archiveTargets.includes(target)) {
      await write(archivePath(config, target), archive(files));
    }
    if (target === 'openai') {
      await Promise.all(Object.entries(codexFiles(files, config)).map(([path, contents]) =>
        write(join(root, catalogSource(target), path), contents)));
    }
    if (target === 'gemini-cli') {
      // GitHub installs look for the manifest and skills at the repository root.
      const manifest = JSON.parse(files['gemini-extension.json']);
      const contextFileName = `dist/${target}/${manifest.contextFileName}`;
      await Promise.all([
        write(join(root, 'gemini-extension.json'), json({ ...manifest, contextFileName })),
        ...Object.entries(files).filter(([path]) => path.startsWith('skills/'))
          .map(([path, contents]) => write(join(root, path), contents)),
      ]);
    }
    if (Object.hasOwn(catalogs, target)) await catalog(target, config);
    console.log(`Built ${config.name} for ${target}`);
  }
}

export async function filesUnder(dir) {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries.filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name));
}

entrypoint(import.meta.url, async (args) => {
  const config = options(args, { target: { type: 'string' } });
  await build(config, config.target ? [config.target] : targets);
});
