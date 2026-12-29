export default {
  "convert-video": [
    { do: async (page, { file, assert }) => { await page.locator("input[type=file]").first().setInputFiles(file("clip.mp4")); await page.getByRole("button", { name: "Convert", exact: true }).click(); await page.locator(".tl-note[data-kind=error]").first().waitFor(); assert.match(await page.locator(".tl-note[data-kind=error]").first().innerText(), /server|connection|answer/i); } },
  ],
};
