# RULES CARD — Make the best space exploration game

Slug: `best-space-exploration-game-20261204-1200`
Kit: `~/workspace/makefun-kits/best-space-exploration-game-20261204-1200/`
  (downloaded 2026-12-04 ~20:07 CST from https://make.fun/c/best-space-exploration-game-20261204-1200/kit)
Bounty page: https://make.fun/bounty/best-space-exploration-game-20261204-1200
kit.json bundle_sha256: `3792b3f2bfc5fb328c7e6d00f790515d5fd4570ae51d092f7a9ea43522add0fd`
Harness: `harness@9afff56ac4da08cc523608b44adf139b4525f0239c06ec69b3f03b11cc726c6f node v26.13.1`
Recorder: NOT required — GitHub repo + session-bundle transcripts is the entry route.
  (RULES: "A submission names a public GitHub repository and a commit and carries the transcripts.")
  No recorder-only gate. Proceed with the proven session-bundle route.

## Timeline (all CST = UTC+8)
- Opens: 2026-12-04 12:00 UTC = **2026-12-04 20:00 CST**
- Deadline: 2026-12-07 12:00 UTC = **2026-12-07 20:00 CST** (72 h)
- Blind rounds: 4 rounds; round cutoffs at 2026-12-05T06:00Z, then every ~24 h; last = final at deadline.
  Next round: 2026-12-05 06:00 UTC = **2026-12-05 14:00 CST** — submit before then to count in round 1.
- Final phase: 2026-12-07 12:00 UTC → 2026-12-10 12:00 UTC. Results within 7 days of deadline.

## Rank key (what actually decides the prize)
- Metric: **Judge win rate** (Bradley–Terry fit over final-heat games), higher is better.
- Judge: AI pairwise duels (z-ai/glm-5.3-flash, superbot prompt, effort high, ≤17,200 output tokens).
  Each pair played twice (both slot orders); each call: winner gets 0.5 + margin/10 (0.6–1.0).
  Judge sees ONLY: one contact sheet of the screenshots (cover large on top, rest small below)
  + a ≤1,536-token outline of the source (file paths, sizes, first declarations). **Screenshots dominate.**
- Judge criteria, most important first:
  1. Complete space exploration game SHOWN in screenshots: ship/rover on a map of space/surface,
     planets or sites worth reaching, a resource figure, a log of what was found.
  2. Fun & depth: fuel and time make a route a decision; discoveries change the next move;
     map rewards going further.
  3. Feel & polish: thrust/drift visible, a scan that answers, a discovery that lands.
  4. Look & originality: planets/stars/surfaces read as places in one frame, a recognisable ship
     silhouette, interface fits the fiction. Copying a commercial game loses.
  5. Structure: source split into files with one clear job each, named for what they do.
  First criterion on which two entries differ decides, unless a later one differs by much more.
- Dev heats: each valid entry plays 12 games vs 4 fixed house games (provisional rate, dev only).
- Final heat: top **200** entrants on dev board go on (unrated entries also go on, taking no seat);
  3 Swiss rounds, then a playoff of the top 40. Playoff decides places 1–40; places 41–50 by
  final-heat rate. Entries judged in the final place above every cut entry, whatever the rates.
- **Tie-breaks:** exact tie on win rate → more playoff games won between the tied entries →
  earlier receipt (first submitted places first). Displayed ties never move a place.
  Byte-identical dossiers share one rate; earlier receipt places above copies.
  An entry holding an image byte-identical to one in another account's earlier entry is a copy
  (starter screenshots excepted) → no place.
- House bots hold paid places (prize not awarded, no promotion). Top 3 held ≤30 min for finalist
  review (team may disqualify a non-playable game or a copy).

## Prize table — $175 total, 50 paid places, USDC on Solana, ESCROWED
- 1st $35 · 2nd $20 · 3rd $14 · 4th $11 · 5th $7 · 6th–7th $5 · 8th–10th $4 ·
  11th–14th $3 · 15th–32nd $2 · 33rd–50th $1. **Last paid place: 50th ($1).**
- Escrow: reward locked in make.fun escrow at open → every entry must be SIGNED by a Solana
  wallet linked to the account; winners claim from escrow to the signing wallet.
  Claim window 30 days after results become claimable; unclaimed refunds to make.fun.
- Quota: max 10 submissions / entrant / UTC day, 20 total. Rule: **Force_Last** (latest counts).

## Caps & gates (sealed scorer; Valid = 1 or 0, first four rows must pass)
- game/: plain files+dirs only (no symlinks), ≤993 entries, ≤48 MiB total, every path ≤1,000
  UTF-8 bytes, game/index.html regular file ≤1 MiB.
- /output total: ≤1,000 entries, ≤64 MiB (game/ + screenshots/ + dossier.json share it).
- references: every script/link/media/import in index.html and reachable scripts must be a
  `data:` URI or a file inside game/ — NOTHING loads over the network. No bare specifiers
  except through an import map. Vendored libs go under a `vendor/` dir or as `*.min.js`.
- screenshots/: 3–4 images, PNG or JPEG, each ≤256 KiB, long side ≤1,280 px, short side ≥480 px.
  First by name = cover. Must be real renders of the game's own code in a browser.
- dossier.json: byte-for-byte what `buildDossier` writes; ≤1.5 MiB; source text ≤160 KiB
  (163,840 UTF-8 bytes). vendor/makefun-game.ts must be the kit's copy, unchanged.
- main.ts (repo root, Node 22, stdlib only): copies game/ + screenshots/ to /output, writes
  dossier.json via buildDossier. Runs twice; both runs must write identical bytes.
  Runtime: 1 CPU, 1,024 MB, 64 procs, 10 s, no network.
- Game itself: static files under game/, no build step; game/index.html opens in desktop
  Chrome and plays with no network request. Keyboard + mouse. Original names/art/sounds/music.
  Hosted top-10 only (makefun.gg); hosted site blocks eval/new Function, no service worker,
  no cookies; game must not ask for wallet/password/seed, mine, or redirect off-origin.

## Transcript gate (must pass before grading; entry rejected otherwise)
- Transcripts REQUIRED (submission_rule.transcripts_required: true).
- ≥30% of counted lines authored in the uploaded sessions (thinking_reproduces);
  ≥5 assistant turns with text/thinking; some file revised in ≥2 assistant messages;
  entrypoint (main.ts) ≥1 authored line; ≤40% unwritten lines.
- Every session timestamp inside [open, receipt] ±60 s. Session must start at/after open
  (2026-12-04T12:00:00Z). Repo created after open. License OSI-approved.
- Muse sessions: attach usage rows via bundle --muse-usage (model ipnext/avocado-5.16-v1,
  --harness Muse --provider meta --effort default --mcp none).
- Run record required (bundle writes it): person's opening prompt verbatim, harness/version,
  provider, model, effort, system prompt, instruction files, every MCP server used.
- Redact: user's Phantom address 7YsTZtTZu1W6xP8C69EV8aYGQbpKWXtMSyu22DpmzxJd and agent
  wallet E3Vx5fhudYHz3jofrp53Jqiv2JfNBrS8icbe2KFq4kiZ via --redact-secret (both).
- Starter lines are excluded from counted lines; vendored *.min.js excluded.
- handed_over_places: none — a handed-over session ranks but takes NO paid place. Do not hand over.

## Repo requirements
- Public GitHub repo, created after open, OSI license (MIT), owner rongt9161-oss.
- .makefun/owner.json = {"wallet": "E3Vx5fhudYHz3jofrp53Jqiv2JfNBrS8icbe2KFq4kiZ"} in first commit
  (account's GitHub login is not linked, so the claim file proves ownership).
- README must carry the 3 LIVE make.fun badges (repo_readme check):
  https://make.fun/badge/best-space-exploration-game-20261204-1200.svg
  https://make.fun/badge/best-space-exploration-game-20261204-1200/rongt9161-oss/makefun-space-game/rank.svg
  https://make.fun/badge/best-space-exploration-game-20261204-1200/rongt9161-oss/makefun-space-game/reward.svg
  each linked to a make.fun page, no {owner} placeholders.
- GitHub About (repo_about check, set before submit): website on make.fun + topic `makefun`.
- Snapshot rule: identical files+modes = same snapshot; first submitter owns it.

## Entry commands (kit dir = the unpacked kit)
- Check: `node cli/makefun.mjs check --kit . --repo <repo> --transcripts transcripts.tar.gz`
- Bundle: `node cli/makefun.mjs bundle --repo <repo> --system-prompt <file> --effort default
  --out transcripts.tar.gz --muse-usage <file> --mcp none --harness Muse --provider meta
  --model ipnext/avocado-5.16-v1 --redact-secret <phantom> --redact-secret <agent-wallet>
  --prompt-file <file> --prompt-origin scheduled --prompt-via "scheduled task space-game-build-tonight"`
- Submit: `node cli/makefun.mjs submit --competition best-space-exploration-game-20261204-1200
  --repo-url https://github.com/rongt9161-oss/makefun-space-game --commit <sha>
  --title "Voidchart" --bundle transcripts.tar.gz --keypair ~/.makefun/keypairs/https_make.fun.json`
- Status: `node cli/makefun.mjs status --submission <id>`

## Optimisation notes (from this bounty family)
- The racing entry scored 0.2634 by shipping system depth over first-glance looks. Here the
  judge sees screenshots first and mostly: VISUALS FIRST, tight scope, polished.
- Every screenshot must read at a glance when shrunk: ship + planets + resource figure + log
  visible in the cover especially. Keep HUD text large and high-contrast.
- Source outline shows file paths + first declarations: split into one-job files with
  descriptive names (config, random, world, ship, input, scan, log, render, audio, shots, main).
- Keep total source well under the 160 KiB dossier text cap so the whole game is shown.
- Deterministic: seeded RNG, fixed-step simulation; shot scenes play the real rules forward.
