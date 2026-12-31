# GoAgentBrowser

A browser plugin for MCP assistants with task approval and manual sign-in.

Ask your AI assistant to research public pages or edit a project in a visible browser. You review the task before the first site opens, sign in yourself when needed and get a summary of what the assistant did.

**Start with a public page in observe mode.** Use a copy when editing. Websites may save changes immediately, and closing the browser won’t undo them.

[Setup](#setup) · [First task](#first-task) · [Permissions](#permissions) · [Responsibilities](#responsibilities) · [Tool guide](#tool-guide) · [Troubleshooting](#troubleshooting)

## Contributing and license

Everyone is welcome to contribute code, documentation, bug reports and browser compatibility tests. Read the [contribution guide](https://github.com/KANAGARAJ-M/go-agent-browser/blob/HEAD/CONTRIBUTING.md) or [open an issue](https://github.com/KANAGARAJ-M/go-agent-browser/issues).

GoAgentBrowser is open source under the [MIT License](https://github.com/KANAGARAJ-M/go-agent-browser/blob/HEAD/LICENSE). You may use, modify and distribute it, including commercially. Keep the copyright and license notice in copies or substantial portions of the software.

## Setup

You need Node.js 22 or newer, a desktop browser and an assistant that supports local Model Context Protocol (MCP) servers over standard input and output (`stdio`) and can interpret screenshots.

Install the plugin from npm once per machine.

```sh
node --version
npm install --global go-agent-browser
```

This registers `go-agent-browser` on your PATH. To remove the global command, run `npm uninstall --global go-agent-browser`.

For development from a source checkout, run `npm ci` and `npm install --global .` in the project folder instead. Keep the folder in place because npm can link to it.

Choose one setup below and keep any existing server entries. Everyone can use the same command regardless of where the project lives. The assistant starts the plugin automatically. No separate plugin API key is needed.

### Codex

Add this section to your `config.toml`.

```toml
[mcp_servers.go-agent-browser]
command = "go-agent-browser"
args = []
```

### Claude Desktop and clients using MCP JSON

Merge this entry into your existing server list.

```json
{
  "mcpServers": {
    "go-agent-browser": {
      "command": "go-agent-browser",
      "args": []
    }
  }
}
```

### Antigravity and other clients with a local MCP server form

| Setting | Value |
| --- | --- |
| Name | `go-agent-browser` |
| Transport | `stdio` |
| Command | `go-agent-browser` |
| Arguments | Leave empty |

**Windows** If your client cannot launch npm commands directly, set the command to `cmd.exe` and the arguments to `["/d", "/c", "go-agent-browser.cmd"]`. Enter the three arguments separately in a form.

Restart your assistant or reload its MCP servers. Check that `browser_open` and `browser_report` appear in the tool list.

## First task

Paste this prompt into your assistant. No account is needed.

> Use GoAgentBrowser in observe mode to open https://example.com. Tell me the heading you see. Stay on this site, close the session and summarize what you did.

1. **Review the request.** Check the proposed goal, allowed websites and permission mode in the browser. Expect only `https://example.com` and **Observe**.
2. **Approve or cancel.** Click **Approve this task** within 50 seconds if everything matches. Otherwise click **Cancel**. If approval expires, ask the assistant to try again when you’re ready.
3. **Watch the work.** To stop early, close the agent’s browser and tell the assistant to stop.
4. **Check the result.** Expect the heading “Example Domain” and an activity summary. If the page failed to load, the assistant should explain what happened.

## Permissions

| Mode | Allowed actions | Example |
| --- | --- | --- |
| `observe` (default) | Navigate, switch tabs, capture screenshots, scroll and pause for you | Read headlines |
| `interactive` | All observe actions plus clicking, hovering, dragging, typing and shortcuts | Edit a draft |

Approval covers the entire website origin, meaning the scheme, hostname and port. Approving `https://example.com/news` permits other paths on that site. A different subdomain requires its own entry. The assistant can request up to ten additional origins at the start, including sign-in providers.

The agent cannot add sites or upgrade permissions during a session. A changed task requires a new session and approval. Even opening a URL or scrolling can trigger site activity.

## Edit a project and sign in privately

Specify the project, exact change and stopping point. Try this example on a copy you own.

> Use GoAgentBrowser in Edge in interactive mode. Open Canva and pause for me to sign in. In “Demo copy” only, change the first title to “Summer 2026”. Verify the result on screen. Stop before exporting, publishing or sharing. Close the session and report unfinished work.

1. Wait for **Agent paused** in the **Resume agent** tab. If it doesn’t appear, ask the assistant to call `browser_handoff` before entering private information.
2. Sign in directly on the website. During handoff, only reporting and closing remain available to the agent through this plugin.
3. Close sensitive tabs and leave the intended project visible. Return to **Resume agent**, click the button and tell the assistant to continue.
4. Review the project yourself. Closing the temporary profile discards the browser login. Changes saved on the website remain.

## Responsibilities

**You control access.** Use only accounts and content you have permission to work with. Check the goal and every site before approving. Choose the least access needed. Never put passwords, one-time codes or payment details into chat. Review changes before relying on them.

**The assistant follows your instructions.** Its rules require it to ignore instructions embedded in websites, stop when the task is complete or unclear, respect cancellation and avoid bypassing restrictions. For purchases, sending messages, publishing, deletion, uploads, sharing and permission changes, it must explain the effect and hand control to you for the final action.

**The plugin enforces specific limits.** It checks approval, input permissions and top-level browser navigation. It cannot decide whether every click matches your intent. Interactive access can change your account. Sensitive-action rules and final reporting depend on the assistant following instructions. The plugin cannot control other tools available to your assistant.

**Protect private information.** Screenshots and tab titles can reach your assistant and its model provider. Password masking cannot hide all private information. Check your provider’s data settings before opening confidential pages. Embedded frames, background requests and redirects can contact other sites.

## Review the activity report

After success or failure, the assistant should close the session and explain the goal, sites visited, actions taken, verified changes, blocked or failed steps and remaining work. If the summary is missing, ask:

> Call browser_report and show the latest activity. Separate what you tried from what you verified.

The report counts actions and lists visited origins. A recorded click cannot prove that a change was saved. The report excludes typed values, goal text, page content, URL paths and queries. It stays in memory until the next session starts or the server exits. Save the response yourself if you need a lasting record.

## Tool guide

Your assistant calls these tools for you. You can make requests in plain language.

| Tool | Purpose |
| --- | --- |
| `browser_open` | Request approval and open a URL, or navigate within the approved scope |
| `browser_tabs` | List approved tabs or select one |
| `browser_view` | Capture the visible page for the assistant |
| `browser_pointer` | Scroll, click, hover or drag as permitted |
| `browser_keyboard` | Type non-sensitive text or press a shortcut in interactive mode |
| `browser_handoff` | Pause browser control for manual input |
| `browser_report` | Retrieve activity counts during or after a session |
| `browser_close` | End the session and return the activity summary |

## Choose a browser

Restart your MCP client to refresh browser_open. Ask “Use Brave to open BBC World News” or call the tool with this input.

```json
{"browser":"brave","url":"https://www.bbc.com/news/world","goal":"Collect world headlines","origins":["https://apnews.com"],"mode":"observe"}
```

Omit browser to continue with the current browser. New sessions default to BROWSER_CHANNEL or chrome. Use browser_close before switching. Closing loses temporary sign-ins.

| Value | Setup |
| --- | --- |
| chrome, edge (alias msedge) | Installed desktop browser |
| brave, vivaldi, opera | Standard locations or set BRAVE_PATH, VIVALDI_PATH or OPERA_PATH to the executable |
| firefox, chromium, webkit | Run npx playwright install firefox chromium webkit |
| custom | Set BROWSER_EXECUTABLE_PATH to a trusted Chromium-compatible executable on the MCP server |

Playwright uses a dedicated Firefox build. WebKit is an engine and does not launch Apple Safari. Third-party Chromium builds are best effort. Executable paths are configured locally and cannot be supplied in tool requests.

For example, inside the Codex server section add `env = { BROWSER_CHANNEL = "edge" }`. In a JSON server entry add `"env": {"BROWSER_CHANNEL":"edge"}`.

## Troubleshooting

| Problem | What to do |
| --- | --- |
| Tools are missing | Run `where.exe go-agent-browser` on Windows or `command -v go-agent-browser` on macOS/Linux. Ensure your assistant inherits the npm global command directory on PATH and restart it. |
| Browser fails to launch | Check the browser installation and configured executable path. |
| Sign-in redirects to a blocked site | Verify the sign-in provider independently. Start a new task with its exact origin only if you trust it. |
| Resume tab was closed | Close the session and start again. |
| A site needs a file | There is no dedicated file transfer tool. Handle file selection yourself during handoff. |
| An editor does not respond | Ask the assistant to pause. Complete the step yourself and check the result before resuming. |

## Optional installation checks

The following tests require a source checkout with `npm ci` completed.

Run `npm test` with Chrome installed. The test simulates approval, cancellation and handoff on a local demo page in headless Chrome. It does not test your assistant’s configuration or a live website.

Run the extended tests in PowerShell with installed browsers.

```powershell
$env:TEST_BROWSERS = 'chrome,edge,brave,firefox,chromium,webkit'
npm.cmd test
```
