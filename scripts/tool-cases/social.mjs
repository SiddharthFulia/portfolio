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
    { do: async (page, help) => { // Safari can't blur on a canvas: the soft picture is made another way there
    await page.addInitScript(() => { delete CanvasRenderingContext2D.prototype.filter }); await page.reload()
    await page.locator("input[type=file]").first().setInputFiles(help.file("photo.jpg")); await pick(page, "Stays whole"); await still(page)
    const i = await help.image((await save(page, help)).bytes), [r, g] = i.at(540, 90); assert(r > 60 && g > 60, `the back is not soft (${r}, ${g})`); assert(close(i.at(100, 500), [255, 0, 0, 255])) } },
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
    { do: async (page) => { await page.getByRole("radio", { name: "Pinterest" }).or(page.locator("select")).first().waitFor(); const s = page.locator("select"); if (await s.count()) await s.first().selectOption("pin"); else await pick(page, "Pinterest"); assert.match(await page.locator(".tl-stats").innerText(), /270 px[\s\S]*790 px[\s\S]*65 and 195 px/) } },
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

  // ── Pictures from words ──
  "quote-picture": [
    { do: async (page, help) => { await write(page, "The quote", "Less, but *better*."); await still(page); const f = await save(page, help), i = await help.image(f.bytes); assert.equal(f.name, "quote.png"); assert.deepEqual([i.width, i.height], [1080, 1350]) } },
    { do: async (page) => { await write(page, "The quote", ""); await says(page, /Write the quote first/); assert(await press(page, "Download as PNG").isDisabled()) } },
    { do: async (page) => { await write(page, "The quote", "So many words. ".repeat(500)); await says(page, /too much for one picture/) } },
  ],
  "carousel-maker": [
    { do: async (page, help) => {
      await write(page, "Your text, with an empty line between slides", "One\nand its text\n\nTwo\n\n---\n\nThree"); await page.getByText("One, 1 of 3").waitFor(); await still(page)
      const z = help.zip((await save(page, help, "All as ZIP")).bytes); assert.deepEqual(Object.keys(z).sort(), ["slide-01.png", "slide-02.png", "slide-03.png"])
      assert.equal((await help.image(z["slide-03.png"])).height, 1350)
      const pdf = await help.pdf((await save(page, help, "PDF")).bytes); assert.equal(pdf.getPageCount(), 3)
    } },
    { do: async (page) => { await write(page, "Your text, with an empty line between slides", Array.from({ length: 24 }, (_, i) => `Slide ${i}`).join("\n\n")); await says(page, /24 slides/) } },
  ],
  "countdown-picture": [
    { do: async (page) => { const { daysTo } = await kit("counted"); assert.equal(daysTo("2027-03-01", new Date(2027, 1, 27, 23, 59)), 2); assert.equal(daysTo("2028-03-01", new Date(2028, 1, 28)), 2); const d = new Date(); d.setDate(d.getDate() + 5); const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; await write(page, "The day", key); await page.getByRole("img", { name: /^5 days/ }).waitFor(); await page.getByRole("switch", { name: /One picture for every day/ }).click(); await page.getByText("5 days, 1 of 6").waitFor() } },
    { do: async (page) => { await write(page, "The day", "2020-01-01"); await says(page, /over/) } },
  ],
  "poll-picture": [
    { do: async (page, help) => {
      const { answersOf, percents } = await kit("counted"); assert.deepEqual(percents([1, 1, 1]), [34, 33, 33]); assert.deepEqual(percents([2, 1]), [67, 33]); assert.deepEqual(answersOf("Tea: 1,200\nAt 10:30: 4"), [["Tea", 1200], ["At 10:30", 4]]); assert(Number.isNaN(answersOf("At 10:30")[0][1]))
      await write(page, "The answers, one on each line", "A: 1\nB: 1\nC: 1"); await pick(page, "The result"); await still(page)
      const i = await help.image((await save(page, help)).bytes); assert.deepEqual([i.width, i.height], [1080, 1350])
    } },
    { do: async (page) => { await write(page, "The answers, one on each line", "Tea\nCoffee: 4"); await pick(page, "The result"); await says(page, /Write the votes behind each answer, like "Tea: 25"/) } },
    { do: async (page) => { await write(page, "The answers, one on each line", "Tea"); await says(page, /two answers/) } },
    { do: async () => { const { answersOf } = await kit("counted"); assert.deepEqual(answersOf("\u091a\u093e\u092f: \u0968\u0967\u096a\nTea: 1,20,000\nAt 10:30"), [["\u091a\u093e\u092f", 214], ["Tea", 120000], ["At 10:30", NaN]]) } },
  ],
  "thumbnail-maker": [
    { do: async (page, help) => {
      await page.locator("input[type=file]").first().setInputFiles(help.file("photo.jpg")); await write(page, "The words", ""); await write(page, "A small label in the corner", ""); await still(page)
      const f = await save(page, help), i = await help.image(f.bytes); assert.equal(i.width / i.height, 16 / 9)
      assert(close(i.at(30, 30), [255, 0, 0, 255]) && close(i.at(i.width - 30, i.height - 30), [255, 255, 255, 255]), "without words the picture is changed")
    } },
    { do: async (page) => { await write(page, "The words", "This is a very long sentence that nobody will ever be able to read on a telephone while they walk to the bus in the rain in the morning"); await says(page, /Three to five words/) } },
  ],
  "profile-ring": [
    { do: async (page, help) => {
      await page.locator("input[type=file]").first().setInputFiles(help.file("photo.jpg")); await pick(page, "One colour"); await write(page, "Words on the ring", ""); await still(page)
      const i = await help.image((await save(page, help)).bytes)
      assert.deepEqual([i.width, i.height], [1000, 1000]); assert(close(i.at(500, 20), [245, 158, 11, 255]), `the ring is ${i.at(500, 20)}`); assert(close(i.at(300, 300), [255, 0, 0, 255])); assert(close(i.at(4, 4), [255, 255, 255, 255]))
    } },
    { do: async (page) => { await write(page, "Words on the ring", "far too many words for one small ring around a face"); await says(page, /too long for a ring/) } },
  ],

  // ── Words for posts ──
  "post-counter": [
    { in: "a https://example.com/a/very/long/way/to/somewhere b", want: (r) => gauge("x")(r).n === 27 && gauge("bluesky")(r).n === 52 },
    { in: "\u65e5\u672c\u8a9e", want: (r) => gauge("x")(r).n === 6 && gauge("bluesky")(r).n === 3 },
    { in: "a".repeat(281), want: (r) => r.big.value === "X" && r.big.note === "X post: 1 too many." },
    { in: "a".repeat(161), with: { where: "messages" }, want: (r) => gauge("sms")(r).parts === 2 && gauge("sms")(r).limit === 306 },
    { in: "caf\u00e9 \ud83d\ude00", with: { where: "messages" }, want: (r) => gauge("sms")(r).limit === 70 && gauge("sms")(r).n === 7 },
    { in: "\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc67", want: (r) => gauge("x")(r).n === 2 && gauge("bluesky")(r).n === 1 },
    { in: "Tea", with: { where: "profiles" }, want: (r) => /widely reported/.test(r.note) },
  ],
  "thread-maker": [
    { in: "One two three four. Five six seven eight. Nine ten eleven twelve.", with: { net: "own", limit: "40" }, want: (r) => r.picture.props.parts.map((p) => p[0]).join("|") === "One two three four. 1/3|Five six seven eight. 2/3|Nine ten eleven twelve. 3/3" },
    { in: "Short.", want: (r) => r.text === "Short." && /one post/.test(r.note) },
    { in: "word ".repeat(700), want: (r) => r.picture.props.parts.every(([p, left]) => left >= 0 && p.length <= 280) && r.picture.props.parts.map((p) => p[0].replace(/ \d+\/\d+$/, "")).join(" ").split(" ").length === 700 },
    { in: "x".repeat(900), with: { how: "none" }, want: (r) => r.picture.props.parts.length === 4 && r.picture.props.parts.map((p) => p[0]).join("").length === 900 },
    { in: "hello", with: { net: "own", limit: "3" }, error: /40 or more/ },
  ],
  "caption-breaks": [
    { in: "a\n\n\nb", want: `a\n${B}\n${B}\nb` },
    { in: "a\n\nb", with: { how: "dot" }, want: "a\n.\nb" },
    { in: "One is here. Two is here.\r\nNext", with: { how: "plain" }, want: "One is here. Two is here.\nNext" },
    { in: "  ", error: /caption first/ },
  ],
  "hashtag-cleaner": [
    { in: "#Travel #travel, #slow-travel #2027 #Z\u00fcrich #\u0928\u092e\u0938\u094d\u0924\u0947", want: "#Travel #slowTravel #Z\u00fcrich #\u0928\u092e\u0938\u094d\u0924\u0947" },
    { in: "summer night, old town", with: { case: "each", line: true }, want: "#SummerNight\n#OldTown" },
    { in: "b, a, c", with: { sort: true, most: "2" }, want: "#a #b" },
    { in: "#a #b", with: { most: "none" }, error: /whole number/ },
    { in: "#२०२७ #हिन्दी #a #b #c #d #e", want: (r) => /#२०२७ can't be/.test(r.note) && /may have five/.test(r.note) },
  ],
  "bio-maker": [
    { in: "Ada\nBread\nBoats", with: { front: "\u2192 " }, want: "\u2192 Bread\n\u2192 Boats" },
    { in: `Ada\n${"a".repeat(151)}`, want: (r) => /^1 characters? too many for Instagram/.test(r.note) },
    { in: "Ada", want: (r) => /first line is your name/.test(r.note) },
  ],
  "emoji-picker": [
    { do: async (page) => {
      const { findEmoji, readEmoji, toned } = await kit("emojiFind"), all = readEmoji((await kit("emojiData")).default).all, find = (q) => findEmoji(all, q).slice(0, 3).map((e) => e.sign)
      assert(all.length > 1700 && all.length < 1950, `${all.length} emojis`); assert.equal(new Set(all.map((e) => e.sign)).size, all.length)
      assert.equal(find("rocket")[0], "\ud83d\ude80"); assert(find("thank you").includes("\ud83d\ude4f")); assert(find("party").some((e) => ["\ud83e\udd73", "\ud83c\udf89"].includes(e))); assert.equal(find("japan flag")[0], "\ud83c\uddef\ud83c\uddf5"); assert.equal(findEmoji(all, "zzzz").length, 0)
      assert.equal(toned("\ud83d\udc4d", "\ud83c\udffd"), "\ud83d\udc4d\ud83c\udffd"); assert.equal(toned("\u261d\ufe0f", "\ud83c\udfff"), "\u261d\ud83c\udfff")
      await page.getByLabel("Find an emoji").fill("thumbs up"); await press(page, "thumbs up").waitFor(); await page.getByRole("radio", { name: "Medium", exact: true }).click(); await press(page, "thumbs up").click()
      assert.equal(await page.getByLabel("Yours").inputValue(), "\ud83d\udc4d\ud83c\udffd")
      await page.getByLabel("Find an emoji").fill("rocket"); await press(page, "rocket").click(); await press(page, "Take the last one out").click()
      assert.equal(await page.getByLabel("Yours").inputValue(), "\ud83d\udc4d\ud83c\udffd")
      await page.getByLabel("Find an emoji").fill("qqqqq"); await page.getByText("Nothing fits").waitFor()
    } },
    { do: async (page) => { await page.locator(".tx-signs button").first().focus(); await page.keyboard.press("ArrowRight"); await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter"); assert((await page.getByLabel("Yours").inputValue()).length > 0); await page.getByRole("radio", { name: "Recent", exact: true }).waitFor() } },
    { do: async (page) => { // the words of India, in both alphabets, and nothing that only looks alike
    const { findEmoji, readEmoji } = await kit("emojiFind"), all = readEmoji((await kit("emojiData")).default).all, find = (q) => findEmoji(all, q).map((e) => e.name)
    for (const [q, name] of [["namaste", "folded hands"], ["\u0928\u092e\u0938\u094d\u0924\u0947", "folded hands"], ["\u091a\u093e\u092f", "hot beverage"], ["\u0926\u093f\u0932", "red heart"], ["\u0926\u093f\u0935\u093e\u0932\u0940", "diya lamp"], ["cricket", "cricket game"], ["\u0917\u093e\u092f", "cow"]]) assert.equal(find(q)[0], name, q)
    assert(!find("rain").includes("brain") && !find("gay").includes("cow"))
    await page.getByLabel("Find an emoji").fill("chai"); await press(page, "hot beverage").waitFor() } },
  ],

  // ── Names and links ──
  "username-check": [
    { in: "@ada.bakes", want: (r) => { const t = r.picture.props, at = (n) => t.table[0][t.nets.indexOf(n)]; return at("X") === "no dots" && at("TikTok") === null && at("Reddit") === "no dots" && at("Instagram, Threads") === null } },
    { in: "Ada", want: (r) => { const t = r.picture.props, at = (n) => t.table[0][t.nets.indexOf(n)]; return at("X") === "too short, 5 at least" && at("Discord") === "no capitals" && at("GitHub") === null } },
    { in: "ada bakes bread", want: (r) => r.chips.some(([c]) => c === "adabakesbread") && r.chips.every(([c]) => /^[a-z][a-z0-9]{4,14}$/.test(c)) },
    { in: "\n", error: /name first/ },
    { in: "राम कुमार", want: (r) => r.chips.some(([c]) => c === "ramkumar") },
    { in: "你好", want: (r) => !r.chips.length && !/above/.test(r.note) },
  ],
  "link-in-bio": [
    { do: async (page, help) => {
      await write(page, "Name", "Ada <b>"); await write(page, "Links, one on each line", "Shop example.com/shop\nMail me ada@example.com\nMore\nhttps://example.com/?a=1&b=\"2\""); await still(page)
      const html = (await save(page, help, "Download the page")).bytes.toString()
      assert.match(html, /<h1>Ada &lt;b&gt;<\/h1>/); assert.match(html, /<a href="https:\/\/example\.com\/shop" rel="noopener">Shop<\/a>/); assert.match(html, /<a href="mailto:ada@example\.com">Mail me<\/a>/); assert.match(html, /<h2>More<\/h2>/); assert(!/<script/i.test(html)); assert(html.includes("&amp;b=&quot;2&quot;"))
      assert.equal(await page.locator(".tx-phone iframe").getAttribute("sandbox"), ""); await page.frameLocator(".tx-phone iframe").getByRole("link", { name: "Shop" }).waitFor()
      await page.locator("input[type=file]").first().setInputFiles(help.file("photo.jpg")); await page.frameLocator(".tx-phone iframe").locator("img").waitFor()
      assert.match((await save(page, help, "Download the page")).bytes.toString(), /<img src="data:image\/jpeg;base64,/)
    } },
    { do: async (page) => { await write(page, "Links, one on each line", "javascript:alert(1)"); await says(page, /Add a link/) } },
  ],
  "chat-link": [
    { with: { phone: "+49 (0)151 2345 6789", text: "Hi & bye" }, want: (r) => r.picture.props.link === "https://wa.me/4915123456789?text=Hi%20%26%20bye" },
    { with: { phone: "", text: "Look" }, want: (r) => r.picture.props.link === "https://wa.me/?text=Look" },
    { with: { app: "tg", user: "https://t.me/harbour_cafe", text: "" }, want: (r) => r.picture.props.link === "https://t.me/harbour_cafe" },
    { with: { app: "mail", mail: "a@example.com", subject: "Tea?", text: "One\ntwo" }, want: (r) => r.picture.props.link === "mailto:a@example.com?subject=Tea%3F&body=One%0D%0Atwo" && r.text.includes("Tea%3F&amp;body=") },
    { with: { app: "sms", phone: "0044 20 7946 0958", text: "Hi" }, want: (r) => r.picture.props.link === "sms:+442079460958?&body=Hi" },
    { with: { phone: "0151 23456789" }, error: /code of its country/ },
    { with: { app: "tg", user: "@ab" }, error: /5 to 32/ },
    { with: { phone: "98765 43210" }, want: (r) => /for \+9876543210/.test(r.note) }, { with: { phone: "+91 98765 43210" }, want: (r) => r.text.includes("wa.me/919876543210") && !r.note },
  ],
  "share-links": [
    { with: { url: "example.com/a?b=1&c=2", text: "Tea & cake", nets: "X, email" }, want: (r) => { const l = r.picture.props.list; return l.length === 8 && of(l, "Facebook") === "https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fexample.com%2Fa%3Fb%3D1%26c%3D2" && of(l, "Telegram").endsWith("&text=Tea%20%26%20cake") && !r.text.includes("mailto") } },
    { with: { url: "not an address" }, error: /not an address/ },
  ],
  "campaign-link": [
    { with: { url: "https://example.com/a?x=1&utm_source=old#top", source: "News", medium: "Email", campaign: "May Day", content: "Top button" }, want: (r) => r.table.rows[0].join(" ") === "news Email https://example.com/a?x=1&utm_source=news&utm_medium=email&utm_campaign=may-day&utm_content=top-button#top" && /replaced/.test(r.note) },
    { with: { source: "google, facebook", medium: "cpc" }, want: (r) => r.table.rows.map((x) => x[1]).join() === "Paid Search,Paid Social" },
    { with: { source: "Flyer", medium: "paper", tidy: false }, want: (r) => r.table.rows[0][1] === "Unassigned" && r.table.rows[0][2].includes("utm_source=Flyer&") },
    { with: { source: " , " }, error: /source/ },
    { with: { url: "ftp://example.com" }, error: /not an address/ },
  ],

  // ── Planning and numbers ──
  "posting-plan": [
    { do: async (page, help) => {
      const { csvOf, fold, icsOf, monthDays, series } = await kit("planwork")
      // the first of January 2027 is a Friday, so the month begins with Monday the 28th of December
      assert.deepEqual([monthDays("2027-01")[0], monthDays("2027-01").length, monthDays("2027-02").length, monthDays("2027-02")[0]], ["2026-12-28", 35, 28, "2027-02-01"])
      assert.deepEqual(series({ from: "2027-01-01", weeks: "2", days: [0, 4], time: "09:00", net: "X", ideas: "a\nb" }).map((p) => `${p.date} ${p.text}`), ["2027-01-01 a", "2027-01-04 b", "2027-01-08 a", "2027-01-11 b"])
      const one = [{ id: "1", date: "2027-03-05", time: "09:30", net: "X", text: "Tea, cake; more\n=1+1" }]
      assert(icsOf(one).includes("DTSTART:20270305T093000\r\n") && icsOf(one).includes("DESCRIPTION:Tea\\, cake\\; more\\n=1+1")); assert(csvOf(one).includes('2027-03-05,Fri,09:30,X,"Tea, cake; more\n=1+1",')); assert(fold("\u00fc".repeat(100)).split("\r\n").every((l) => Buffer.byteLength(l) <= 75))
      await press(page, "Post").click(); await write(page, "Day", "2027-03-05"); await write(page, "Time", "18:15"); await page.getByLabel("Where").selectOption("Bluesky"); await page.locator("#tx-w").fill("The first one"); await press(page, "Add").click()
      await page.getByRole("heading", { name: "March 2027" }).waitFor(); assert.equal(await page.locator(".tx-posts li").count(), 1)
      const ics = (await save(page, help, "For your calendar")).bytes.toString(); assert.match(ics, /DTSTART:20270305T181500/); assert.match(ics, /SUMMARY:Bluesky: The first one/)
      await page.getByRole("checkbox").click(); assert.match((await save(page, help, "As a table")).bytes.toString(), /2027-03-05,Fri,18:15,Bluesky,The first one,yes/)
      await page.locator(".tx-open").click(); await press(page, "Remove").click(); await page.getByText("Nothing planned for this day yet").waitFor()
    } },
    { do: async (page) => { await press(page, "Series").click(); await write(page, "Weeks", "3"); await write(page, "From", "2027-02-01"); await write(page, "Ideas in turn, one on each line", "Tip\nQuestion"); await press(page, "Add the series").click(); await page.getByRole("heading", { name: "February 2027" }).first().waitFor(); assert.equal(await page.locator(".tx-posts li").count(), 6) } },
    { do: async (page) => { await press(page, "Series").click(); await write(page, "Weeks", "900"); await press(page, "Add the series").click(); await says(page, /1 to 52/) } },
    { do: async (page) => { // the month is one stop for the Tab key, and the arrows walk on into the next month
    const at = () => page.evaluate(() => document.activeElement.dataset.d ?? document.activeElement.innerText), stops = await page.locator(".tx-month button[tabindex='0']").count(); assert.equal(stops, 1)
    await page.locator(".tx-month button[tabindex='0']").focus(); const from = await at(); await page.keyboard.press("ArrowRight"); const next = await at(); assert.equal((new Date(next) - new Date(from)) / 864e5, 1)
    for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowDown"); assert.equal((new Date(await at()) - new Date(next)) / 864e5, 42); assert.equal(await page.locator(".tx-month button[tabindex='0']").count(), 1) } },
  ],
  "video-chapters": [
    { in: "0:00 Start\n1:05 - Middle\n(2:00) End", want: (r) => r.big.value === "Yes" && r.text === "0:00 Start\n1:05 Middle\n2:00 End" },
    { in: "0:05 Start\n1:00 B\n2:00 C", want: (r) => r.big.value === "Not yet" && /begin at 0:00, not at 0:05/.test(r.big.note) },
    { in: "0:00 A\n0:08 B\n1:00 C", want: (r) => /A is only 8 seconds/.test(r.big.note) },
    { in: "0:00 A\n59:00 B\n1:02:03 C", with: { long: "1:10:00" }, want: (r) => r.text === "0:00:00 A\n0:59:00 B\n1:02:03 C" && r.picture.props.list[2].long === 477 },
    { in: "0:00 A\n1:00 B\n2:00 C", with: { shift: "15" }, want: (r) => r.text === "0:00 A\n1:15 B\n2:15 C" },
    { in: "0:00 A\n1:75 B", error: /1:75/ },
    { in: "no times here", error: /no time/ },
  ],
  "engagement-rate": [
    { with: { base: "1,000", likes: "40", comments: "5", shares: "3", saves: "2" }, want: "5%" },
    { with: { base: "1000", likes: "100", comments: "", shares: "", saves: "", posts: "4" }, want: "2.5%" },
    { with: { by: "reach", base: "2000", likes: "100", comments: "0", shares: "0", saves: "0", posts: "4" }, want: "5%" },
    { with: { base: "0" }, error: /followers/ },
    { with: { base: "1,20,000", likes: "6,000", comments: "0", shares: "0", saves: "0" }, want: (r) => /^5(\.0+)?%/.test(String(r.big.value)) },
    { with: { base: "12.4K", likes: "1.2k", comments: "0", shares: "0", saves: "0" }, want: (r) => r.big.value === "9.68%" },
    { with: { base: "2 lakh", likes: "2,000", comments: "0", shares: "0", saves: "0" }, want: (r) => r.big.value === "1%" },
    { with: { base: "many" }, error: /the followers as a number/ },
  ],
  "ad-cost": [
    { with: { money: "10", seen: "5000", clicks: "100", buys: "4", back: "30" }, want: (r) => r.big.value === "2.00" && r.rows.map((x) => x[1]).join() === "0.10,2%,2.50,4%,3,20.00" },
    { with: { way: "plan", budget: "100", cpm: "5", ctr: "1", rate: "5", sign: "$" }, want: (r) => r.big.value === "10" && r.rows[0][1] === "$0.50" && r.rows[1][1] === "$10.00" },
    { with: { seen: "10", clicks: "20" }, error: /more clicks than views/ },
    { with: { money: "₹1,20,000", sign: "₹", seen: "10,00,000", clicks: "0", buys: "0", back: "2,50,000/-" }, want: (r) => r.big.value === "₹120.00" && r.rows.at(-1)[1] === "₹1,30,000.00" },
  ],
  "giveaway-winner": [
    { with: { list: "@a: hi @b\n@A: again @c\n@b nice\nCleo Smith", friend: false }, want: (r) => of(r.stats, "Take part") === "3" && r.note === "Left out: 1 double." },
    { with: { list: "@a: #sea @b\n@b: #sea\n@c: sea @a\n@d: #sea @d", friend: true, must: "#sea" }, want: (r) => of(r.stats, "Take part") === "1" },
    { with: { list: "a\nb", n: "3" }, error: /Only 2 people take part/ },
    { do: async (page) => {
      await write(page, "Who takes part, one on each line", "ann\nbo\ncy\ndee\nann"); await write(page, "Winners", "2"); await write(page, "Reserves", "2"); await press(page, "Draw").click()
      const record = page.locator(".tl-answer textarea"); await record.waitFor(); const first = await record.inputValue()
      assert.deepEqual([...first.matchAll(/(?:Winner|Reserve) \d: (\w+)/g)].map((m) => m[1]).sort(), ["ann", "bo", "cy", "dee"]); assert.match(first, /5 lines, 4 entries took part \(left out: 1 double\)/)
      const seen = new Set(); for (let i = 0; i < 12; i++) { await press(page, "Draw").click(); await page.waitForTimeout(60); seen.add((await record.inputValue()).match(/Winner 1: (\w+)/)[1]) } assert(seen.size > 1, "always the same winner")
      await write(page, "Winners", "1"); await page.getByText("4 entries are in the drum").waitFor()
    } },
    { with: { list: "Ada\n@ada\nADA", once: false, n: "2" }, error: /Only 1 person/ },
    { with: { list: "小明：我\n小红：你", n: "1", more: "0" }, want: (r) => r.stats[1][1] === "2" },
  ],
};
