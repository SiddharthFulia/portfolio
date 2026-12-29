export default {
  "split-bill": [
    { with: { bill: "100", people: 4, tip: 0 }, want: "25.00" },
    { with: { bill: "86.40", people: 4, tip: 10 }, want: "23.76" },
    { with: { bill: "100", people: 3, tip: 0 }, want: "33.34" },
    { with: { bill: "100", people: 3, tip: 0, round: true }, want: "34.00" },
    { with: { bill: "1.234,50", people: 1, tip: 0 }, want: "1,234.50" },
    { with: { bill: "nothing" }, error: /amount/ },
  ],
};
