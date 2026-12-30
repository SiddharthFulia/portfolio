import assert from 'node:assert/strict'

const kit = (name) => import(`../../src/tools/kits/social/${name}.js`)
const of = (list, name) => list?.find(([k]) => k === name)?.[1]
const gauge = (id) => (r) => r.picture.props.all.find((a) => a.id === id)
const B = "\u2800" // the sign that holds an empty line

// ── In the browser ─────────────────────────────────────────────
const write = (page, name, value) => page.getByLabel(name, { exact: true }).fill(value)
const pick = (page, name) => page.getByRole("radio", { name, exact: true }).click()
const press = (page, name) => page.getByRole("button", { name, exact: true })
const says = (page, re) => page.locator(".tl-note[data-kind=error]").filter({ hasText: re }).waitFor()
const still = (page) => page.waitForTimeout(450)
const save = async (page, help, name = "Download as PNG") => help.save(press(page, name))
const close = (a, b, by = 14) => a.every((v, i) => Math.abs(v - b[i]) <= by)

export default {
  // ── Sizes ──
  "image-sizes": [
    { do: async (page, help) => {
      // photo.jpg is 640 by 400: red, green over blue, white
      await page.locator("input[type=file]").first().setInputFiles(help.file("photo.jpg"))
      await page.getByText("smaller than this size").waitFor(); await still(page)
      const f = await save(page, help), i = await help.image(f.bytes)
      assert.equal(f.name, "instagram-portrait-post-1080x1350.png"); assert.deepEqual([i.width, i.height], [1080, 1350])
      assert(close(i.at(100, 100), [255, 0, 0, 255]) && close(i.at(980, 100), [0, 255, 0, 255]) && close(i.at(100, 1250), [0, 0, 255, 255]), "the middle of the picture is not in the middle")
    } },
    { do: async (page, help) => {
      await page.locator("input[type=file]").first().setInputFiles(help.file("logo.png"))
      await pick(page, "Links"); await pick(page, "Stays whole"); await pick(page, "A colour"); await still(page)
      const i = await help.image((await save(page, help)).bytes)
      assert.deepEqual([i.width, i.height], [1200, 630]); assert(close(i.at(20, 300), [255, 255, 255, 255])); assert(close(i.at(600, 315), [255, 136, 0, 255]))
    } },
    { do: async (page, help) => { await pick(page, "YouTube"); await still(page); const z = help.zip((await save(page, help, "All 4 for YouTube")).bytes); assert.deepEqual(Object.keys(z).sort(), ["youtube-channel-banner-2560x1440.jpg", "youtube-channel-picture-800x800.jpg", "youtube-short-1080x1920.jpg", "youtube-thumbnail-1920x1080.jpg"]) } },
    { do: async (page, help) => { await page.locator("input[type=file]").first().setInputFiles(help.file("broken.jpg")); await page.locator(".tl-note[data-kind=error]").waitFor() } },
  ],
  "story-safe-zones": [
    { do: async (page, help) => {
      await still(page)
      const i = await help.image((await save(page, help)).bytes)
      assert.deepEqual([i.width, i.height], [1080, 1920])
      // 14 % of 1920 is 269, 35 % is 672, 6 % of 1080 is 65
      assert.equal(i.at(540, 700)[3], 0); assert(i.at(540, 200)[3] > 90 && i.at(540, 1300)[3] > 90 && i.at(30, 700)[3] > 90)
      assert.match(await page.locator(".tl-stats").innerText(), /269 px/)
    } },
    { do: async (page) => { await page.getByRole("radio", { name: "Pinterest" }).or(page.locator("select")).first().waitFor(); const s = page.locator("select"); if (await s.count()) await s.first().selectOption("pin"); else await pick(page, "Pinterest"); assert.match(await page.locator(".tl-stats").innerText(), /270 px[\s\S]*440 px[\s\S]*65 and 195 px/) } },
  ],
  "grid-planner": [
    { do: async (page, help) => {
      const input = page.locator("input[type=file]").first()
      await input.setInputFiles([help.file("photo.jpg"), help.file("logo.png"), help.file("tall.webp")])
      const names = () => page.locator("[data-tile] button").evaluateAll((l) => l.map((b) => b.getAttribute("aria-label").split(", ")[1].split(". ")[0]))
      await page.getByRole("button", { name: /Post 3, photo\.jpg/ }).waitFor()
      await page.getByRole("button", { name: /photo\.jpg/ }).focus(); await page.keyboard.press("ArrowRight")
      assert.deepEqual(await names(), ["logo.png", "photo.jpg", "tall.webp"])
      const from = await page.locator('[data-tile="2"]').boundingBox(), to = await page.locator('[data-tile="0"]').boundingBox()
      await page.mouse.move(from.x + 30, from.y + 30); await page.mouse.down(); await page.mouse.move(to.x + 60, to.y + 40, { steps: 8 }); await page.mouse.up()
      assert.deepEqual(await names(), ["tall.webp", "logo.png", "photo.jpg"])
      const z = help.zip((await save(page, help, "All as 4:5, in this order")).bytes), first = await help.image(z["01-post.png"])
      assert.deepEqual(Object.keys(z).sort(), ["01-post.png", "02-post.png", "03-post.png"]); assert.deepEqual([first.width, first.height], [1080, 1350]); assert(close(first.at(60, 60), [255, 0, 0, 255]), "the last in the grid has to be posted first")
    } },
  ],

};
