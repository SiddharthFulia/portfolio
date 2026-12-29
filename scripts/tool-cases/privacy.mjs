const PLAIN = { length: 64, upper: false, digits: false, signs: false };
export default {
  "password-generator": [
    { with: PLAIN, want: /^[a-z]{64}$/ },
    { with: { length: 8 }, want: (r) => r.big.value.length === 8 && /[a-z]/.test(r.big.value) && /[A-Z]/.test(r.big.value) && /\d/.test(r.big.value) && /[^a-zA-Z\d]/.test(r.big.value) },
    { with: PLAIN, want: (r) => !/[lo]/.test(r.big.value) || !r.big.value.includes("l") },
  ],
};
