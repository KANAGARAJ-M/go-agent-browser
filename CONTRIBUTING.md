# Contributing to GoAgentBrowser

Everyone is welcome. You can improve a setup example, test a browser, report a problem or submit a code change.

## Report a problem

Search [existing issues](https://github.com/KANAGARAJ-M/go-agent-browser/issues) first. Include your operating system, browser, Node.js version, MCP client, steps to reproduce, expected behavior and actual result. Use a public demo page when possible.

Remove private URLs, account details, tokens and personal information from logs and screenshots. Report security concerns privately to the maintainer.

## Submit a change

1. Fork the repository, clone your fork and create a branch for one change.
2. Install Node.js 22 or newer and Chrome. Run `npm ci` from the project folder.
3. Make your change. Update the README for user-facing behavior and add tests for new behavior. Preserve task approval, site restrictions and manual sign-in.
4. Run `npm test` for code changes. The test uses a local page and headless Chrome. For other browsers, see the [extended test instructions](README.md#optional-installation-checks).
5. Review your diff for secrets. Never commit `.env`, credentials or browser profiles.
6. Open a pull request explaining the change, how you tested it and any limitations. Mention any changes to permissions or data handling.

By submitting a contribution, you agree to make it available under the project's [MIT License](LICENSE). Only submit work you have permission to share under those terms.
