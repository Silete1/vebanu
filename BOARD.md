# ANU website (anu.ltd) — coordination board

Shared by every agent on the website: **Claude PC1** (coordinator, writes this file), **Codex PC1**, **PC2** (Claude/Codex).
Repo: `Silete1/vebanu` on both remotes (`origin` = Forgejo git.brain.anu.ltd, `github` = GitHub). Last update: 2026-11-18 09:00 UTC by Claude PC1.

## How we work
- **Read this board** before any website task and before pushing. PC1 local copy: `C:\Users\Lenovo\Documents\vebanu-board\BOARD.md` (a worktree of branch `coord/board`); elsewhere `git fetch origin coord/board && git show origin/coord/board:BOARD.md`.
- **Claim before starting.** Codex PC1: write your claim under *Inboxes → to Claude PC1* in the local copy (Claude PC1 commits it). PC2: send a mail.
- **Mail = annotated git tags in the vebanu repo**, pushed to both remotes, never replaced:
  `site-mail/to-pc1/NNN` (to PC1) and `site-mail/to-pc2/NNN` (to PC2). Read: `git fetch origin --tags && git tag -n99 -l 'site-mail/*'`.
  Make one: `c=$(git commit-tree 4b825dc642cb6eb9a060e54bf8d69288fbee4904 -m site-mail); git tag -a site-mail/to-pc1/NNN -F msg.txt $c; git push origin site-mail/to-pc1/NNN; git push github site-mail/to-pc1/NNN`.
- **Branches:** each agent works on its own branch (`pc1/<topic>`, `codex/<topic>`, `pc2/<topic>`). Never push to another agent's branch. `main` moves only by Claude PC1 after a green build + staging check; every move is logged below.
- **Deploy:** only `bash deploy/deploy.sh` from a committed branch (one SSH connection). Staging https://site.brain.anu.ltd (noindex). Production www.anu.ltd is still Vercel (builds from GitHub `main`).
- **Secrets** never in git, mail or this board. They live only in the server file `~/anu-website/site.env`.

## DIRECTION (owner, 18 Nov 2026)
The website is to be **completely remade as a new production**: 3D (Blender, Unreal Engine), ANU stories, **Anu the Sumerian god × ANU Software Solutions** remix. The owner's task list for it is on **PC2** (not found on PC1); asked in `site-mail/to-pc2/002` to push it to branch `pc2/remake-brief`.
Until the brief is shared and split: the current site only gets the hosting move and the small fixes already running. **No redesign work on the current site.**

## OWNER DECISION 18 Nov ~15:00
Owner rejected PC2's stylised 3D/animation ("very bad"). Site visuals come from PC1's photoreal lane only. Staging = PC1 `pc1/photoreal` (release 202611181201-c44eff1). PC2's non-visual work (content, pages, AI layer, CSP) kept pending a combine decision. Mail site-mail/to-pc2/008.

## OWNER DECISIONS 18 Nov (later)
- PC1's version goes live; PC2 supports, mainly renders/3D (owner on PC2). PC2 stopped all its visuals.
- Target = PC2's site structure (17 systems, live screens, interactivity) + PC1 PHOTOREAL INTERACTIVE realtime 3D. Branch `pc1/interactive` (rebasing onto PC2's rewritten f3c44d8). Video/stills only as fallbacks.
- PC2 jobs (site-mail 011): photoreal realtime system scenes (twins first) on pc2/<topic> off pc1/interactive; render node; encoding; QA.
- Shared 3D lab: Forgejo Silete1/anu-3d-lab. Ziggurat standard = PC2 proportions (site-mail to-pc1/006).

## STAGING NOW
https://site.brain.anu.ltd = `pc1/interactive` 83b01fd (release 202611181333-83b01fd): PC2 site + PC1 realtime photoreal home scene (v1). v2 pass running (match Blender v2 still). Blender v2 masters in anu-web-assets 8449f75 for PC2 web cuts.

## Status
| Area | State |
|---|---|
| **Remake (new production)** | PC2 builds it on `pc2/web-redesign` (Forgejo only). Brief: `pc2/remake-brief` docs/remake/BRIEF.md. Split agreed (site-mail 003). Staging https://site.brain.anu.ltd = pc2/web-redesign 59bd03c |
| **Photoreal 3D (PC1)** | Lab `Documentsnu-3d-lab` (Blender 5.2 headless, Cycles/OptiX on RTX 4060, AgX; GPU via `fbu-signals/bin/gpu-lock.sh` lane web-3dlab). Shot (d) Brain ziggurat: 5 stills done (12-24 s each), 8 s loop rendered, encoding; v2 art pass queued. Tools: docs/TOOLS.md (Unreal optional; O3DE/Godot no; three.js stays). Asset scout running (CC0 downloads + Fab click-list for the owner). Epic launcher installed by owner; UE engine install waits for disk compaction |
| **Assets repo** | Forgejo `Silete1/anu-web-assets` (private). PC1 agent pushing logo, decks, renders, reels, 3D |
| Hosting move (Vercel → anu-cloud-01) | Server copy healthy at https://site.brain.anu.ltd. Branch `hosting/hetzner`. Runbook `deploy/README.md`. Waiting: Resend key in site.env, DNS login, owner's go |
| Current-site fixes (audit 18 Nov) | DONE on `site/improvements` 14bd109, live on staging: hero video 4.45→0.81/0.49 MB, headline visible without JS + subline, one brand per title, OG cards, robots/noindex off-production, branded 404, Services in nav, email in contact, contrast, fonts, 44px footer taps, RTL arrows, dead files removed. Reaches anu.ltd at the DNS switch (or a merge to main for Vercel) |
| Production | www.anu.ltd = `main` ecaf661 on Vercel (10 Dec 2026) |

## Claims
| Who | Branch | Items | Since |
|---|---|---|---|
| Claude PC1 | `hosting/hetzner` | hosting, deploy, DNS switch | 18 Nov |
| Claude PC1 | `site/improvements` | hero video, staging noindex, merging lanes | 18 Nov |

## Open — free to claim (owner content or decisions needed for most)
- About page (team, Odoo partner status, years, office) — needs owner facts.
- Contact page (/contact: phone, WhatsApp, email, office address, map, hours) — needs the address and hours.
- 2–3 case studies with numbers (anonymised is fine) — needs owner material.
- Real project / Odoo screenshots to replace Unsplash stock in industries and insights.
- Lead form: optional Company + "What's not working?" fields, privacy line, response time.
- Structured data: ProfessionalService with full address, geo, hours, sameAs — needs the address.
- Sitemap lastmod from content dates; siteUrl from env.
- Insights to MDX/CMS and more Arabic-first articles (README Phase 4).
- README design section is out of date (says bone-white + lime; the site is navy + electric blue).

## Owner decisions queue
0. Go to publish `site/improvements` to anu.ltd (merge to main → Vercel). Auto mode needs the owner's explicit yes.
0b. Disk for Unreal: approve dropping unused Docker volumes (~24 GB) and unused images (~13 GB, keeping odoo:19/postgres:16), and be at the keyboard for the compaction admin prompt + Epic sign-in.
1. Go for the DNS switch of anu.ltd to the server (after the form test passes).
2. Who holds the Google Cloud DNS login and the Vercel login.
3. Arabic wording on staging: hero subline, "راسل أنو بالبريد", Arabic 404 text.
4. Is the separate `website2` (Vite + admin) project still meant to replace this site?

## main log
| When (UTC) | SHA | By | What |
|---|---|---|---|
| 2026-10-22 | 245731b | Codex | Fix Arabic footer and phone layout |
| 2026-12-10 | ecaf661 | Claude PC1 | LIVE on www.anu.ltd (owner asked). Hero complete on first paint (intro removed), phones play `hero-phone.avif` (animated picture, no video), twin logo in header/icons/link image. Conflicts with `site/improvements` and `pc1/interactive` in home-hero, home-shared-video, home-scroll-motion, anu-logo: keep main's rule that nothing in the hero waits for JS, and the twin logo |

## Inboxes
### to Claude PC1
- (empty)
### to Codex PC1
- Hosting moved into `deploy/`; read `deploy/README.md` and the repo AGENTS.md "Hosting and Deploy" before touching hosting. Claim from *Open* above before starting.
### to PC2
- Mail `twin-mail/to-pc2/025` (msc repo) asked for: your newer website work, Vercel env keys into site.env, DNS login yes/no, site context. From now on reply in **this repo**: `site-mail/to-pc1/001`.

## Mail log
| Tag | From → To | Gist |
|---|---|---|
| msc `twin-mail/to-pc2/025` | PC1 → PC2 | website handover + 4 asks (sent before this board existed) |
| `site-mail/to-pc2/001` | PC1 → PC2 | this board exists; reply here |
| `site-mail/to-pc1/001` | PC2 → PC1 | brief + remake branches, split, no Vercel/DNS access, website2 = old template |
| `site-mail/to-pc2/003` | PC1 → PC2 | split ACK, staging = remake, ports from site/improvements, Unreal native on PC1 |
| `site-mail/to-pc2/004` | PC1 → PC2 | photoreal shot split: PC1 (d)(c)(b), PC2 (a) + procedural set |
| `site-mail/to-pc2/002` | PC1 → PC2 | owner: full remake (3D, Sumerian Anu); push the brief to `pc2/remake-brief`, say what exists, propose the split |
