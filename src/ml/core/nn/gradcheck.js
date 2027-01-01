// Compares the gradients of a net with finite differences: (L(θ + e) − L(θ − e)) / 2e for one number after the other.
// make() builds the loss on the net, without chance (no dropout), or with the same chance in every call.
// Needs Float64Array. Returns the largest distance, as a share of the size of the gradient, and where it was.
export function checkGradients(net, make, { most = 200, step = 1e-5 } = {}) {
  net.start()
  net.backward(make())
  const exact = Float64Array.from(net.grad)
  let size = 0
  for (const g of exact) size = Math.max(size, Math.abs(g))
  const every = Math.max(1, Math.floor(net.size / most))
  let worst = 0, where = null
  const loss = () => { net.start(); return make().item() }
  for (let i = 0; i < net.size; i += every) {
    const old = net.theta[i]
    const e = step * Math.max(1, Math.abs(old))
    net.theta[i] = old + e
    const up = loss()
    net.theta[i] = old - e
    const down = loss()
    net.theta[i] = old
    const off = Math.abs((up - down) / (2 * e) - exact[i]) / Math.max(size, 1e-8)
    if (off > worst || off !== off) { worst = off; where = net.parts.find((p) => i < p.to).name }
  }
  return { worst, where }
}

// The entry for `grads` in a model.js: the net as a function of its parameters. make() builds the loss, without chance.
export function asFunction(name, net, make) {
  return {
    name,
    start: Float64Array.from(net.theta),
    f(theta, grad) {
      net.theta.set(theta)
      net.start()
      const loss = make()
      net.backward(loss)
      grad.set(net.grad)
      return loss.item()
    },
  }
}
