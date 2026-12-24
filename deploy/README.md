# Hosting anu.ltd on anu-cloud-01

The site runs on ANU's Hetzner server `anu-cloud-01` (65.21.246.142) as one Docker container behind Coolify's
Traefik (`coolify-proxy`, which owns ports 80/443 and gets Let's Encrypt certificates). Vercel stays as it is until
the DNS is switched, so either one can serve the site.

| File | What it is |
|---|---|
| `Dockerfile` | Next.js standalone build, Node 24 alpine, port 3000, health check |
| `docker-compose.yml` | project `anu-website` on the `coolify` network, Traefik labels, http→https, gzip, anu.ltd→www |
| `hosts` | the Traefik rule in use, one line |
| `hosts-live` | the rule from the switch on: today's pages beside the new website |
| `deploy.sh` | run on your PC: ships the committed HEAD over one SSH connection, builds and starts it on the server |
| `live.sh`, `remote-live.sh` | the switch to www.anu.ltd, once, after the DNS |
| `server.sh` | how the server is reached |
| `remote-deploy.sh` | runs on the server: build, start, health check, check each host through Traefik, keep 3 releases |

## Deploy

```bash
# Git Bash, repo root, changes committed (only HEAD is shipped)
bash deploy/deploy.sh
```

It needs the WSL key `/home/lenovo/.ssh/anu_cloud_ed25519` for `anu-operator@10.8.0.1` (VPN on; override with
`ANU_WEBSITE_KEY` / `ANU_WEBSITE_SSH`). It prints `container health: healthy` and `https://<host>/en -> 200` per host.

Staging address (works now, any time): **https://site.brain.anu.ltd/en** (`*.brain.anu.ltd` already points at the server).

## Secrets (server only, never in git)

`~/anu-website/site.env` on the server, `chmod 600`. It's created on the first deploy with only `ASSESSMENT_TO_EMAIL`.
Until `RESEND_API_KEY` is set, the assessment form answers "unavailable" and sends nothing.

```
RESEND_API_KEY=re_...                      # copy from Vercel → project → Settings → Environment Variables
ASSESSMENT_FROM_EMAIL="ANU Website <...>"  # the same value as on Vercel
ASSESSMENT_TO_EMAIL=info@anu.ltd
# SANITY_PROJECT_ID= / SANITY_DATASET=    # only if Field Notes come from Sanity
```

After changing it, run `bash deploy/deploy.sh` again (or, on the server, `cd ~/anu-website/src/deploy && cp ../../site.env . && docker compose up -d web`).

## Switch anu.ltd from Vercel to the server

The new website (ANU in Ur, repo `anu-3d-lab`, compose project `ur-site`) becomes the front of www.anu.ltd. This
container keeps answering today's pages (all below `/en/` and `/ar/`, `robots.txt`, `sitemap.xml`; `/en` and `/ar` themselves
lead to the new front), so that no link and no search result is lost. `deploy/hosts-live` is the rule for that: longer than the new site's
``Host(`www.anu.ltd`)``, so Traefik asks it first. `anu.ltd` without www is sent on to www here.

**DNS comes before the live rule.** Traefik asks for a certificate when a rule appears, and gets none while the name
still points at Vercel. The site has sent HSTS for two years ahead, so a returning visitor cannot pass a missing
certificate. Every step waits for the owner's own word.

1. Deploy as above; look at the pages on the staging address. No secret is needed for the switch: the form stands only on
   the old front page (`/en`, `/ar`), which the new site replaces. Links to it (`/en#assessment`) lead to the new front.
2. The new site stands on the server under its own staging address, tested.
3. The owner lowers the TTL of `anu.ltd` and `www.anu.ltd` in Squarespace, values unchanged, and the old TTL (4 hours) passes.
4. DNS, two values edited, no record added or deleted: `anu.ltd` A -> `65.21.246.142` (was `76.76.21.21`); `www` CNAME ->
   `anu.ltd` (was `cname.vercel-dns.com`). MX, TXT, `*.brain` and `my` stay as they are.
5. At once: `bash deploy/live.sh` here, and `playcanvas/deploy/live.sh` in the new site's repo. Ours refuses until the
   domain's own name servers answer the new address. It holds for every later deploy.
6. Vercel stays untouched for a week as the way back. Then the owner removes its domains and the project.

Rollback: put the two old DNS values back (`76.76.21.21`, and `cname.vercel-dns.com` for www).
On the server, to undo a bad release: `cd ~/anu-website/src/deploy && RELEASE=<older tag> SITE_HOSTS="$(cat hosts)" docker compose up -d web`
(`docker images anu-website` lists the 3 kept tags).

Memory: the container is capped at 512 MB.
