// What a post achieved, and what an advert costs.
import { num } from "../../parts/numbers.js";
import { problem } from "../../problem.js";
import { Funnel, h } from "./view.js";

const show = (n, d = 2) => n.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: 0 }), pct = (n) => `${show(n, n < 1 ? 3 : 2)}%`;
const TIMES = { k: 1e3, m: 1e6, mn: 1e6, lakh: 1e5, lac: 1e5, crore: 1e7, cr: 1e7 };
/** A count as the networks and people write it: 12,400, 12.4K, 1.2M, 2 lakh. */
const count = (v, what, empty = 0) => {
  if (!String(v).trim()) return empty;
  const [, front, unit] = /^(.*\d)\s*(k|mn?|lakh|lac|crore|cr)$/i.exec(String(v).trim()) ?? [0, v, ""], n = Math.round(num(front) * (TIMES[unit.toLowerCase()] ?? 1) * 1e6) / 1e6;
  if (!(n >= 0)) problem(`Write ${what} as a number, for example 12,400 or 12.4K.`);
  return n;
};

const BY = { followers: ["Followers", "followers"], reach: ["People reached", "people reached"], views: ["Views", "views"] };
export const engagementRate = {
  kind: "form",
  fields: [
    { id: "by", label: "Measured against", type: "choice", options: Object.entries(BY).map(([k, v]) => [k, v[0]]), wide: true },
    { id: "base", label: "How many", type: "number", default: "12,400", wide: true, hint: "Followers, people reached or views, as chosen above." },
    { id: "likes", label: "Likes", type: "number", default: "486" }, { id: "comments", label: "Comments", type: "number", default: "37" },
    { id: "shares", label: "Shares", type: "number", default: "52" }, { id: "saves", label: "Saves", type: "number", default: "64" },
    { id: "posts", label: "From how many posts", type: "number", default: "1", hint: "For an average, add up the reactions of all posts." },
  ],
  compute(v) {
    const parts = [["Likes", count(v.likes, "the likes")], ["Comments", count(v.comments, "the comments")], ["Shares", count(v.shares, "the shares")], ["Saves", count(v.saves, "the saves")]], all = parts.reduce((a, b) => a + b[1], 0), base = count(v.base, `the ${BY[v.by][1]}`), posts = count(v.posts, "the number of posts", 1);
    if (!(base > 0)) problem(`Write how many ${BY[v.by][0].toLowerCase()} there were.`);
    if (!(posts >= 1 && Number.isInteger(posts))) problem("Write the number of posts as a whole number, 1 or more.");
    // the reach and the views are sums over all posts, the followers are the same people each time
    const per = v.by === "followers" ? all / posts : all, rate = (100 * per) / base;
    return {
      big: { label: "Engagement rate", value: pct(rate), note: `${show(rate, 1)} reactions for every hundred ${BY[v.by][1]}${posts > 1 && v.by === "followers" ? ", on average for each post" : ""}` },
      chart: all ? { kind: "parts", data: parts.filter((p) => p[1]) } : undefined,
      rows: [["All reactions", show(all), posts > 1 ? `${show(all / posts, 1)} for each post` : undefined], ["Talking or passing on", all ? pct((100 * (parts[1][1] + parts[2][1])) / all) : "0%", "comments and shares, among all reactions"], [`For one more percent you need`, show(Math.ceil(base / 100) * (v.by === "followers" ? posts : 1)), "more reactions"]],
      note: rate > 100 ? "More reactions than people: some reacted more than once, or a number is missing a digit." : "There is no official mark for good. Large accounts have lower rates than small ones, so compare your posts with each other.",
    };
  },
};

export const adCost = {
  kind: "form",
  fields: [
    { id: "way", label: "I have", type: "choice", options: [["past", "The numbers of an advert"], ["plan", "A budget to plan"]], wide: true },
    { id: "money", label: "Money spent", type: "number", default: "250", when: (v) => v.way !== "plan" }, { id: "budget", label: "Budget", type: "number", default: "500", when: (v) => v.way === "plan" },
    { id: "sign", label: "Currency", type: "text", placeholder: "for example ₹, £ or EUR" },
    { id: "seen", label: "Times it was shown", type: "number", default: "42,000", when: (v) => v.way !== "plan" }, { id: "clicks", label: "Clicks", type: "number", default: "610", when: (v) => v.way !== "plan" },
    { id: "buys", label: "Sales or sign-ups", type: "number", default: "18", when: (v) => v.way !== "plan" }, { id: "back", label: "Money it brought in", type: "number", default: "940", when: (v) => v.way !== "plan" },
    { id: "cpm", label: "Price for 1,000 views", type: "number", default: "6", when: (v) => v.way === "plan" }, { id: "ctr", label: "Of 100 viewers click", type: "number", default: "1.5", unit: "%", when: (v) => v.way === "plan" }, { id: "rate", label: "Of 100 clicks buy", type: "number", default: "3", unit: "%", when: (v) => v.way === "plan" },
  ],
  compute(v) {
    const sign = v.sign.trim(), cash = (n) => { const s = n.toLocaleString(/^(₹|rs\.?|inr)$/i.test(sign) ? "en-IN" : "en-US", { minimumFractionDigits: 2, maximumFractionDigits: n < 0.1 && n > 0 ? 4 : 2 }); return !sign ? s : /^\p{L}{2,}$/u.test(sign) ? `${s} ${sign}` : `${sign}${s}`; };
    const line = (label, value, hint) => [label, value, hint];
    // shown, clicked, bought: what is left after each step, and what each costs
    const funnel = (money, seen, clicks, buys, back) => h(Funnel, { steps: [
      [show(seen, 0), "times shown", `${cash((money / seen) * 1000)} for 1,000`],
      [show(clicks, clicks < 10 ? 1 : 0), clicks === 1 ? "click" : "clicks", clicks ? `${cash(money / clicks)} each` : "", `${pct((100 * clicks) / seen)} click`],
      [show(buys, buys < 10 ? 1 : 0), "sales or sign-ups", buys ? `${cash(money / buys)} each` : "", clicks ? `${pct((100 * buys) / clicks)} buy` : ""],
      ...(back >= 0 && money > 0 ? [[cash(back), "brought in", back < money ? `${cash(money - back)} less than spent` : `${cash(back - money)} more than spent`]] : []),
    ] });
    if (v.way === "plan") {
      const b = count(v.budget, "the budget"), cpm = count(v.cpm, "the price for 1,000 views"), ctr = count(v.ctr, "the clicks"), rate = count(v.rate, "the sales");
      if (!(b > 0)) problem("Write the budget first."); if (!(cpm > 0)) problem("Write what 1,000 views cost. The advert manager of the network shows an estimate.");
      if (ctr > 100 || rate > 100) problem("Out of 100 there can't be more than 100.");
      const seen = (b / cpm) * 1000, clicks = (seen * ctr) / 100, buys = (clicks * rate) / 100;
      return { big: { label: "Sales or sign-ups to expect", value: show(buys, buys < 10 ? 1 : 0), note: `for ${cash(b)}, if the numbers hold` }, picture: funnel(b, seen, clicks, buys), rows: [line("One click costs", clicks ? cash(b / clicks) : "no clicks", "CPC"), line("One sale costs", buys ? cash(b / buys) : "no sales", "CPA"), line("For one sale it is shown", buys ? show(seen / buys, 0) : "no sales", "times")], note: "An estimate from your own numbers. Try it with worse ones as well before you spend anything." };
    }
    const m = count(v.money, "the money spent"), seen = count(v.seen, "how often it was shown"), clicks = count(v.clicks, "the clicks"), buys = count(v.buys, "the sales"), back = count(v.back, "the money it brought in", NaN);
    if (!seen) problem("Write how often the advert was shown.");
    if (clicks > seen) problem("There are more clicks than views. One of the two numbers is wrong.");
    const rows = [line("One click costs", clicks ? cash(m / clicks) : "no clicks", "CPC"), line("Of 100 viewers clicked", pct((100 * clicks) / seen), "click rate, CTR"), line("One sale costs", buys ? cash(m / buys) : "no sales", "CPA"), line("Of 100 clicks became a sale", clicks ? pct((100 * buys) / clicks) : "no clicks", "conversion rate")];
    if (back >= 0 && m > 0) rows.push(line("Each 1 spent brought", show(back / m), "return on ad spend, ROAS"), line("Left after the advert", back < m ? `-${cash(m - back)}` : cash(back - m), "before the cost of the goods"));
    return { big: { label: "1,000 views cost", value: cash((m / seen) * 1000), note: "CPM, the price for a thousand views" }, picture: funnel(m, seen, clicks, buys, back), rows, note: buys > clicks ? "There are more sales than clicks. Some people came back later, or a number is wrong." : null };
  },
};
