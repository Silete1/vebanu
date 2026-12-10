// Draws the link-preview cards (public/share/<locale>.png, 1200x630) in a real
// browser, so Arabic is shaped and ordered correctly. Headline, subline, brand
// and fonts come from the running site; run it again when the hero copy changes:
//   npm run build && npm run start   (then, in another shell)
//   node scripts/share-cards.mjs http://localhost:3000
import { readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { chromium } from "@playwright/test"

const base = process.argv[2] ?? "http://localhost:3000"
const file = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url))
const logo = (
  await readFile(file("components/brand/anu-logo-on-dark.png"))
).toString("base64")

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
})
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })

for (const locale of ["en", "ar"]) {
  await page.goto(`${base}/${locale}`, { waitUntil: "networkidle" })
  await page.evaluate((logoData) => {
    const text = (selector) =>
      [...document.querySelectorAll(selector)].map((el) =>
        el.textContent.trim()
      )
    const isArabic = document.documentElement.lang.startsWith("ar")
    const title = text(".home-hero-title-line")
    const [subline] = text(".home-hero-copy")
    const brand = document.querySelector(
      'meta[property="og:site_name"]'
    ).content
    const font = getComputedStyle(document.querySelector("h1")).fontFamily

    const line = (value, css) => {
      const el = document.createElement("div")
      el.textContent = value
      el.style.cssText = css
      return el
    }
    const card = document.createElement("div")
    card.style.cssText = `position:fixed;inset:0;z-index:9999;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;padding:64px 72px;color:#fff;font-family:${font};background:radial-gradient(ellipse 68% 60% at 88% 12%,rgba(37,99,235,.45),transparent 60%),radial-gradient(ellipse 58% 50% at 72% 96%,rgba(37,99,235,.3),transparent 60%),#090b11`

    const image = new Image()
    image.src = `data:image/png;base64,${logoData}`
    image.style.cssText = "height:65px;width:auto;align-self:flex-start"

    const copy = document.createElement("div")
    for (const part of title) {
      copy.append(
        line(
          part,
          isArabic
            ? "font-size:80px;line-height:1.25"
            : "font-size:88px;line-height:1;letter-spacing:-.03em"
        )
      )
    }
    copy.append(
      line(
        subline,
        "margin-top:28px;max-width:940px;font-size:32px;line-height:1.4;color:rgba(255,255,255,.8)"
      )
    )

    const foot = document.createElement("div")
    foot.style.cssText =
      "display:flex;justify-content:space-between;border-top:1px solid rgba(255,255,255,.18);padding-top:22px;font-size:24px;color:rgba(255,255,255,.8)"
    foot.append(line(brand, ""), line("anu.ltd", "color:#93c5fd"))

    card.append(image, copy, foot)
    document.body.append(card)
    return image.decode()
  }, logo)
  await page.screenshot({ path: file(`public/share/${locale}.png`) })
}

await browser.close()
