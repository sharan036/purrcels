# Purrcels: Cat Logic Puzzle

Static HTML, CSS, and JavaScript. No build step or runtime dependencies.

## Preview

Run `python3 -m http.server 8080` from this directory, then open `http://localhost:8080/`.

Run `node --test tests/puzzle.test.cjs` to check the puzzle rules and each board's unique solution.

## Studio dashboard

Sign in to [Purrcels Studio](https://purrcels.devinnovations.co.in/dashboard/) with an operator account to inspect ranked attempts, save review notes and export filtered results. Studio reads the game’s existing Node.js and PostgreSQL backend. The public sign-in page contains no game records. Superadmins can investigate individual player accounts, inspect Firebase sign-in and game activity statistics, and manage time-limited or indefinite online bans with an audit log. Studio shows timestamps and daily activity in the viewer’s time zone, including IST in India. Verified attempts from updated games retain the exact active solve milliseconds and the device finish instant. Studio displays only whole seconds (MM:SS, no decimals); Game results sorts fastest first using the full millisecond values before pagination (older attempts use their labeled server interval, unsolved attempts appear last). CSV retains exact milliseconds. Official competitive rankings and chronological Overview/Review queue are unchanged. For individual notifications, choose **One player** and search or browse the **Player UID** dropdown.

The [operator guide](./tools/dashboard/README.md) covers account setup, live data and review handling. Run `node --test tests/*.test.cjs tests/*.test.mjs` for the website and dashboard regression suite.

## GitHub Pages

1. Create or open a repository dedicated to this site.
2. Commit these files at the root of its default branch. Include the hidden `.nojekyll` file.
3. Under **Settings → Pages → Build and deployment**, choose **Deploy from a branch**, the default branch, and **/(root)**.
4. Keep the existing `CNAME` custom domain (`purrcels.devinnovations.co.in`). After deployment, check the canonical HTTPS home, privacy and terms pages on [https://purrcels.devinnovations.co.in](https://purrcels.devinnovations.co.in/). Directory routes may add a trailing slash; the legacy `.html` legal URLs redirect for compatibility.

The [Privacy Policy](https://purrcels.devinnovations.co.in/privacy/) and [Terms & Conditions](https://purrcels.devinnovations.co.in/terms/) cover the website, Android application and supporting game services. The [account deletion request section](https://purrcels.devinnovations.co.in/privacy/#account-deletion) provides a public support-assisted request pathway. Before confirming final Play Data Safety compliance, verify the in-app deletion request entry point, the operator's actual verified deletion workflow and retention practices, SDK configuration/consent, contact mailbox and current Play Console declarations. Updating the notice does not implement account deletion in the game or backend. Add store links only after confirming the actual Purrcels listing.

Design direction adapts the linked [Liquid Glass guidance](https://github.com/affaan-m/ECC/blob/main/skills/liquid-glass-design/SKILL.md) to HTML and CSS. The puzzle experience uses Purrcels artwork and boards.
