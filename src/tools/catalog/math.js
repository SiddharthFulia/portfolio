export default [
  { slug: "split-bill", name: "Split a bill", about: "What everybody pays, with the tip and a round number if you like.", kit: "math/money", words: "tip restaurant share friends divide", star: true },

  // Percentages and proportions
  { slug: "percentage-calculator", name: "Percentage calculator", short: "Percentages", about: "Six questions about percent, each answered with a picture of the part and the whole.", kit: "math/percent", words: "percent of increase decrease change difference share", star: true },
  { slug: "discount-calculator", name: "Discount calculator", about: "The price after one or two discounts, and what they really come to together.", kit: "math/percent", words: "sale percent off price reduced bargain", also: ["business"] },
  { slug: "add-or-remove-tax", name: "Add or take away tax", about: "From the price without tax to the price with it, and back, at the rate you write.", kit: "math/percent", words: "vat gst sales tax net gross inclusive exclusive", also: ["business"] },
  { slug: "rule-of-three", name: "Rule of three", about: "If 4 cost 10, what do 7 cost? Also for things that shrink when others grow.", kit: "math/percent", words: "proportion proportional cross multiply inverse" },
  { slug: "ratio-calculator", name: "Ratio calculator", about: "Make a ratio simple, scale it to a size, or share out an amount by it.", kit: "math/percent", words: "aspect ratio simplify scale share divide proportion 16:9" },

  // Fractions and whole numbers
  { slug: "fraction-calculator", name: "Fraction calculator", about: "Add, subtract, multiply and divide fractions, with every step and bars to see it.", kit: "math/fractions", words: "fractions add subtract multiply divide mixed number simplify", star: true, short: "Fractions" },
  { slug: "decimal-to-fraction", name: "Decimal to fraction", about: "0.375 is 3/8. Works for repeating decimals like 0.(3) too, and is exact.", kit: "math/fractions", words: "convert decimals reduce simplify fraction repeating" },
  { slug: "prime-factors", name: "Prime numbers and factors", about: "Is it a prime number? If not, a tree shows what it is made of, with all divisors.", kit: "math/fractions", words: "prime check factorization factor tree divisors divisible" },
  { slug: "gcd-and-lcm", name: "GCD and LCM", about: "Greatest common divisor and least common multiple, with steps and the shared primes drawn.", kit: "math/fractions", words: "greatest common divisor least common multiple hcf gcf highest factor smallest" },
];
