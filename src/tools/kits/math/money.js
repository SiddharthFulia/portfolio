// Everyday sums with money.
import { num } from "../../parts/numbers.js";
import { problem } from "../../problem.js";

const cash = (n) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const splitBill = {
  kind: "form",
  fields: [
    { id: "bill", label: "Bill", type: "number", default: "86.40" },
    { id: "people", label: "People", type: "slider", min: 1, max: 20, default: 4 },
    { id: "tip", label: "Tip", type: "slider", min: 0, max: 30, default: 10, unit: "%" },
    { id: "round", label: "Round each share up to a whole number", type: "switch" },
  ],
  compute({ bill, people, tip, round }) {
    const sum = num(bill);
    if (!(sum > 0)) problem("Write the amount on the bill, for example 86.40.");
    const extra = (sum * tip) / 100, exact = (sum + extra) / people, each = round ? Math.ceil(exact) : Math.ceil(exact * 100 - 1e-6) / 100;
    return {
      big: { label: people > 1 ? "Each person pays" : "You pay", value: cash(each), note: `${cash(each * people)} together` },
      chart: { kind: "parts", data: [["Bill", sum], ["Tip", extra], ["Rounding", Math.max(0, each * people - sum - extra)]].filter(([, v]) => v > 0.004), format: cash },
    };
  },
};
