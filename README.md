# Agent Browser

A local stdio MCP server for agents that can interpret screenshots and call tools. The host agent plans the task. Playwright controls a separate, visible Chrome session.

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

For Antigravity or other clients with a local MCP setup form, use stdio, command node and the absolute server.js path as the single argument. Adjust paths if you move the project. Restart the client and check for seven browser tools. The host launches the process. No separate web service or API key is needed.

## Try it

> Use agent_browser to open Canva. If sign-in is required, call browser_handoff and wait for me. Open my existing project “Demo copy”. Change the first title to “Summer 2026”. Check the result visually and stop before sharing or exporting.

1. Wait for the Resume agent tab before entering private information. If the agent fails to pause, explicitly request browser_handoff.
2. Sign in on the website. Close sensitive tabs, return to Resume agent, click the button and tell the agent to continue. If you closed the resume tab accidentally, close the session and start again.
3. The agent can inspect browser_tabs, use browser_view, operate browser_pointer and browser_keyboard, then verify with another screenshot. Use browser_close when finished. Closing loses the temporary login. Website changes may already have been autosaved.

## Boundaries

Use a trusted host and a copy of your project. After resuming, the agent can act with your account permissions and screenshots can reach the host model. Login detection and confirmation before sensitive actions depend on the agent following instructions. During handoff the server rejects every browser tool except close. Password masking alone cannot hide all private information.

This prototype has no file upload or download tool. Handle local file selection manually during handoff. Site restrictions, popups and complex timeline controls may require manual help. No live Canva or individual host compatibility test has been performed.

Run `npm test` for a local MCP integration test. Only the test process loads fixture.js to simulate a user clicking Resume in headless Chrome.
