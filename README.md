# Agent Browser

A local stdio MCP server for agents that can interpret screenshots and call tools. The host agent plans the task. Playwright controls a separate, visible browser session.

## Connect

Install Node.js 22+ and Chrome, then run `npm ci` in this folder. Dependencies are already installed in this workspace. For Edge set BROWSER_CHANNEL to msedge in the server environment.

For Codex merge this into your config.toml.

```toml
[mcp_servers.agent_browser]
command = "node"
args = ['E:\Desktop\browser_plugin\server.js']
```

For Claude Desktop or another client accepting mcpServers JSON, merge the entry into the existing server list.

```json
{
  "mcpServers": {
    "agent_browser": {
      "command": "node",
      "args": ["E:\\Desktop\\browser_plugin\\server.js"]
    }
  }
}
```

For Antigravity or other clients with a local MCP setup form, use stdio, command node and the absolute server.js path as the single argument. Adjust paths if you move the project. Restart the client and check for eight browser tools. The host launches the process. No separate web service or API key is needed.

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

Run the extended tests in PowerShell with installed browsers.

```powershell
$env:TEST_BROWSERS = 'chrome,edge,brave,firefox,chromium,webkit'
npm.cmd test
```

## Approve one task

Before visiting the first site, the server displays the proposed goal, exact origins and input permission in a separate browser context. Compare them with your request. Click Cancel if anything differs. Approval expires after 50 seconds while waiting for your decision. Close the browser to stop an active task.

- The first browser_open requires a short goal without secrets. Its URL supplies one allowed origin. Include up to ten additional origins in origins, including any sign-in providers you expect. Scheme, hostname and port must match. Paths do not narrow access.
- Default observe mode permits navigation, tab selection, screenshots, scrolling and manual handoff. Use interactive only for tasks needing clicks, dragging or keyboard input. The agent cannot upgrade an active session. A changed task needs a new approval.
- Browser navigation checks cover top-level pages. They do not isolate network traffic. Redirects can reach another server before a tab closes. Embedded frames and background requests can contact other sites. Even navigation can change site state.
- The server cannot interpret whether a particular input matches your intent. Interactive access allows actions across an approved site. Use a trusted agent. The instructions in policy.js require manual handoff for sensitive actions. They cannot control tools outside this server or force the host to follow instructions.

## End of task

The agent must call browser_close on completion or failure, then explain the goal, sites visited, actions taken, verified changes, failures and unfinished work. browser_close returns counts by action and visited origins. browser_report retrieves this summary during a task or after closing, until the next session starts or the server exits. No audit file is written. Counts exclude page content, goal text, typed values, URL paths and queries. Host logs and screenshots may still contain sensitive information.

## Try it

> Use agent_browser to open Canva. If sign-in is required, call browser_handoff and wait for me. Open my existing project “Demo copy”. Change the first title to “Summer 2026”. Check the result visually and stop before sharing or exporting.

1. Wait for the Resume agent tab before entering private information. If the agent fails to pause, explicitly request browser_handoff.
2. Sign in on the website. Close sensitive tabs, return to Resume agent, click the button and tell the agent to continue. If you closed the resume tab accidentally, close the session and start again.
3. The agent can inspect browser_tabs, use browser_view, operate browser_pointer and browser_keyboard, then verify with another screenshot. Use browser_close when finished. Closing loses the temporary login. Website changes may already have been autosaved.

## Boundaries

Use a trusted host and a copy of your project. After resuming, the agent can act with your account permissions and screenshots can reach the host model. Login detection and confirmation before sensitive actions depend on the agent following instructions. During handoff the server rejects every browser tool except close and report. Password masking alone cannot hide all private information.

This prototype has no file upload or download tool. Handle local file selection manually during handoff. Site restrictions, popups and complex timeline controls may require manual help. No live Canva or individual host compatibility test has been performed.

Run `npm test` for a local MCP integration test. Only the test process loads fixture.js to simulate approval, cancellation and Resume in headless Chrome.


