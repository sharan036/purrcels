# Purrcels Studio

Open [Purrcels Studio](https://purrcels.devinnovations.co.in/dashboard/) and sign in with the operator username and password issued by the game administrator. The sign-in page checks the game API before enabling the form. If the connection fails, use **Retry connection**. Players continue to use their existing Android sign-in.

## Read and handle results

- **Overview** shows ranked starts, verified completions, completion rate and median server time. Counts group attempts by local start date. Comparisons use the same local clock time in the previous period, including across daylight-saving changes.
- **Game results** lets you filter by game mode, outcome, Daily Bento difficulty and puzzle or attempt key. Results are sorted fastest first across the filtered reporting window, before pagination. Captured solve durations display completed whole seconds (MM:SS, no decimals) but sort and export using every millisecond; older attempts retain their labeled server time, and unfinished attempts appear last. Open an attempt to inspect its timing, stars and mistakes. Select **Flag for review** to save a note.
- **Review queue** lists reviewed attempts across all dates. Open a result to read the operator and update time, then resolve or reopen it. Each edit adds a revision in PostgreSQL. Until the game server receives the all-dates queue update, Studio labels the shorter reporting window on this screen.
- **Export CSV** downloads all results matching the current filters, including the review note, operator and last update. It includes UTC timestamps, local timestamps with their offsets, and the viewer’s time zone. A review queue export uses one reporting timestamp across its pages.
- **Data sources** shows the signed-in username, reporting window and live counts of profiles, synced puzzle records and ranked personal bests. Choose **Refresh** for an immediate update. The visible workspace otherwise refreshes about once a minute while you are outside an editor.

Studio reads the time zone configured on the operator’s device. For example, a browser set to India shows IST. Calendar days run from local midnight. Daily Bento challenge dates and elapsed solve durations keep their game-defined meaning.

While an older game server is running, an Indian browser requests UTC coverage and groups overview attempts in IST. The daily player chart labels its server-calculated dates in UTC during that interval. After the server update, that chart also uses Indian midnight.

Overview and Game results read up to 56 calendar dates. For a busy period they use the most recent complete dates that fit the 50,000-attempt limit. The review queue uses a separate, paginated query over stored reviews. Pseudonymous keys identify attempts in both views.

## Access and storage

An eight-hour session uses a host-only HTTP-only cookie on the game API. Sign out when finished. Password rotation and account disablement revoke sessions. Review notes and account changes apply across devices through the game database. The previous website’s browser annotations and local review files stay on their original device and do not appear in the shared queue.

The website serves static HTML and JavaScript. No credentials or results are bundled in it. The game repository contains the [deployment and account guide](https://github.com/sharan036/Purrcels-Cat-Logic-Puzzle/blob/main/backend/STUDIO.md). The SQL file beside this guide remains available to administrators for a standalone read-only export.

Run website checks from the checkout with `node --test tests/*.test.cjs tests/*.test.mjs`. The game backend repository tests the HTTP and PostgreSQL integration on a disposable database.

## Superadmin workspace

After the game administrator grants the superadmin role, sign in again with the existing Studio password. **Players** includes a searchable game directory and a paginated Firebase account directory. Open a player to view their profile, sign-in and token-refresh times, progress, results, wallet ledger, shop purchases, ad rewards, latest integrity check and moderation history. **View player** in a ranked result opens the same record. The dashboard reads each history 25 records at a time. Missing Firebase data is labelled separately.

The overview includes player metrics. **Players** adds unique ranked players for the last 24 hours, 7 days and 28 days, a 14-day trend in the displayed time zone, new profiles, premium ownership and active purchase holders. A ranked player has started a ranked attempt in the specified period.

Player directories and moderation lists refresh their visible data while open. Use **Refresh player** to update an individual record. The record stays in place while you review evidence or draft a moderation reason.

Choose **Ban player** on the player record to suspend online access for 24 hours, 7 days, 30 days or until reinstated. Give a reason and confirm. **Moderation** shows the operator, reason, decision time and expiry. Reinstatement also requires a reason and retains the original scores and audit history. The game API enforces active bans and filters public ranked and historical scoreboards. The [game server guide](https://github.com/sharan036/Purrcels-Cat-Logic-Puzzle/blob/main/backend/STUDIO.md) includes role activation and demotion.


## Notifications

Superadmins can open **Administration → Notifications** or start from **Players → Send notification**. Choose one player, all opted-in players, or opted-in players without the Cozy Cat Pack. A preview shows the eligible accounts and devices before the send is queued. The destination opens Daily Bento or the Fish Treat Shop.

Send history reports device acceptance, failures, unique recorded opens and verified buyers within seven days of a recorded open. A purchase may follow more than one campaign. The shop table lists active and revoked purchases by product over the last 28 days. Device registration requires the game update that adds **Game news and shop offers**. Server activation is documented in the game repository’s `backend/STUDIO.md`.

Snapshots include captured play milliseconds and the device finish instant when migration 008 is present. Older rows retain their server interval.
