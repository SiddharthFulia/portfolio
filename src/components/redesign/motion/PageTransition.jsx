// Route transitions: a gradient curtain wipes up, the next page fades in under it.
//
// In App.jsx replace <Routes> with:
//
//   import { AnimatePresence } from "framer-motion";
//   import { useLocation, Routes, Route } from "react-router-dom";
//   import PageTransition from "./components/motion/PageTransition";
//
//   function AnimatedRoutes() {
//     const location = useLocation();
//     return (
//       <AnimatePresence mode="wait">
//         <Routes location={location} key={location.pathname}>
//           <Route path="/" element={<PageTransition><Home /></PageTransition>} />
//           <Route path="/about" element={<PageTransition><About /></PageTransition>} />
//           ...
//         </Routes>
//       </AnimatePresence>
//     );
//   }
//
// Keep heavy pages lazy:  const Chess = lazy(() => import("./pages/Chess"));
import { motion, useReducedMotion } from "framer-motion";

const EASE = [0.76, 0, 0.24, 1];

export default function PageTransition({ children }) {
  const reduce = useReducedMotion();
  if (reduce) return children;

  return (
    <>
      <motion.main
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0, transition: { duration: 0.7, delay: 0.35, ease: [0.16, 1, 0.3, 1] } }}
        exit={{ opacity: 0, y: -12, transition: { duration: 0.3 } }}
      >
        {children}
      </motion.main>

      {/* curtain that leaves upward on enter */}
      <motion.div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[80] origin-top"
        style={{ background: "var(--grad)" }}
        initial={{ scaleY: 1 }}
        animate={{ scaleY: 0, transition: { duration: 0.7, ease: EASE } }}
        exit={{ scaleY: 0 }}
      />
      {/* curtain that rises from the bottom on exit */}
      <motion.div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[80] origin-bottom bg-[#0a0a0e]"
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 0 }}
        exit={{ scaleY: 1, transition: { duration: 0.5, ease: EASE } }}
      />
    </>
  );
}
