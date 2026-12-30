// stand-in until h-steer is there
const live = { seen: false, lane: 1, x: 0, act: null, actAt: 0 }
export default function useHandSteer() { return { live } }
