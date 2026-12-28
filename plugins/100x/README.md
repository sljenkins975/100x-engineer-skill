# 100x Engineer for local use

This fork pairs the Claude skill files with the CLI from the same reviewed revision of [sljenkins975/100x-engineer-skill](https://github.com/sljenkins975/100x-engineer-skill). The upstream marketplace and npm packages lack these controls.

## Before use

Check out the reviewed fork commit by its full hash. Use Node.js 22 or newer and git. Run `node bin/100x.mjs validate` and `node scripts/build-claude-plugin.mjs --check` from that checkout. Review `node bin/100x.mjs install --dry-run` before deciding to install. Keep the approval terminal under human control. Verify that the installed command points to the reviewed checkout before opening a project.

Use the primary skill for local work and self-review. The policy at the top of each skill takes precedence over upstream examples. The agent never pushes to a remote. Do not activate overnight jobs, external judges, preview deployments or production deployments. The CLI blocks external helpers including the @cursor/sdk commands. Static reports and local scoring remain available.

## Permissions and data

- Approved commands have the user's filesystem and network permissions. Terminal challenges cannot prove a human is present. Keep credentials outside the test account. Host tools can act independently of the CLI.
- The current chat provider can receive project context. Review material before sharing. Project state is in `.100x/`, tracked evidence is under `verify/`, and user settings and install records live under `~/.100x/`.
- The owner can approve `100x browsers` to download Playwright and Chromium. The status command `100x browsers --check` inspects metadata only.
- The optional template `fresh-data-check.mjs` requests the supplied URL. Review the destination before authorizing that check. Project tests and pages may also make network requests.
- To remove links created by the installer use `100x install --uninstall`.

See the [security policy](https://github.com/sljenkins975/100x-engineer-skill/blob/main/SECURITY.md) for reporting guidance. The controls above apply to this fork.

MIT license. See NOTICE.md for upstream attribution.
