// Number that rolls to its value the first time it is reached. Until then, and
// without motion, it simply shows the value.
// <CountUp to={10000} suffix="+" format="compact" />  ->  10K+
import Roll from "../motion/Roll";

const fmt = (n, format) => {
  if (format === "compact") return new Intl.NumberFormat("en", { notation: "compact" }).format(Math.round(n));
  return Math.round(n).toLocaleString("en-IN");
};

export default function CountUp({ to, prefix = "", suffix = "", format, className = "" }) {
  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}<Roll value={fmt(to, format)} />{suffix}
    </span>
  );
}
