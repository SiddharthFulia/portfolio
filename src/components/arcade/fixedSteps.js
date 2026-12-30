// How many 1/60 s physics steps are due this frame. Games that ran one step
// per animation frame played twice as fast on a 120 Hz screen; counting steps
// by the clock keeps them at the same speed everywhere.
//   const steps = fixedSteps()
//   const loop = (now) => { for (let n = steps(now); n > 0; n--) step(); draw() }
// For games that want to be smooth on a screen faster than 60 Hz too, both 0 to 1:
//   steps.rest   the part of the next step that has already passed: draw that far ahead
//   steps.part   how far the picture is between the step before the last and the last
const STEP = 1000 / 60

export const fixedSteps = () => {
  let last = 0
  let due = 0
  const steps = (now) => {
    const gap = last ? now - last : STEP
    last = now
    // A normal 60 Hz frame is exactly one step, so rounding never drops one.
    due += Math.abs(gap - STEP) < 2 ? STEP : Math.max(0, Math.min(gap, STEP * 3))
    const n = Math.floor(due / STEP + 0.001)
    due -= n * STEP
    steps.rest = due / STEP
    steps.part = Math.abs(gap - STEP) < 2 ? 1 : due / STEP
    return n
  }
  steps.rest = 0
  steps.part = 1
  return steps
}
