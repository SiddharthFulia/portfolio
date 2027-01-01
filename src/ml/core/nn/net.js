// A net: a tape plus parameters. All parameters lie in one array, net.theta, and their gradients in net.grad,
// so an optimiser steps over one list and saving is one list.
import { Tape, Tensor } from './tape.js'
import { activations } from './activations.js'
import { losses } from './losses.js'
import { pictures } from './pictures.js'
import { norms } from './norms.js'
import { sequences } from './sequences.js'
import { layers } from './layers.js'

Object.assign(Tape.prototype, activations, losses, pictures, norms, sequences)

export class Net extends Tape {
  constructor({ rng, type = Float64Array } = {}) {
    super(type)
    this.rng = rng
    this.theta = new type(0)
    this.grad = new type(0)
    this.parts = []  // { name, shape, from, to, tensor }, in the order of theta
    this.stats = []  // { name, data }: numbers that are kept but not trained, like the running means of batch norm
  }

  get size() { return this.theta.length }

  // Rewinds the tape and sets the gradients to zero. keep: add to the old gradients instead.
  start({ train = true, keep = false } = {}) {
    super.start({ train })
    if (train && !keep) this.grad.fill(0)
    return this
  }

  // A new parameter tensor. fill(data, rng) writes its first numbers; without it they are zero.
  param(name, shape, fill = null) {
    let size = 1
    for (const s of shape) size *= s
    const from = this.theta.length
    const theta = new this.type(from + size)
    theta.set(this.theta)
    this.theta = theta
    this.grad = new this.type(from + size)
    const tensor = new Tensor()
    tensor.shape = [...shape]
    tensor.size = size
    tensor.need = true
    tensor.name = name
    this.parts.push({ name, shape: tensor.shape, from, to: from + size, tensor })
    for (const p of this.parts) {
      p.tensor.data = this.theta.subarray(p.from, p.to)
      p.tensor.grad = this.grad.subarray(p.from, p.to)
    }
    if (fill !== null) fill(tensor.data, this.rng)
    return tensor
  }

  // Numbers that belong to the net without being trained.
  keep(name, size, value = 0) {
    const data = new Float64Array(size).fill(value)
    this.stats.push({ name, data })
    return data
  }

  // Makes the gradient shorter if it is longer than max. Returns the length it had.
  clip(max) { return clipNorm(this.grad, max) }

  // The length of the numbers and of the gradient of each part: shows gradients that vanish or explode.
  lengths() {
    return this.parts.map(({ name, tensor }) => ({ name, weight: norm(tensor.data), grad: norm(tensor.grad) }))
  }

  // Values for many rows without recording: calls work(from, to) for piece after piece of at most `chunk` rows.
  inChunks(n, chunk, work) {
    for (let from = 0; from < n; from += chunk) {
      this.start({ train: false })
      work(from, Math.min(n, from + chunk))
    }
  }

  // Plain JSON, and back into a net that was built in the same way.
  save() {
    const list = (x) => Array.from(x, x instanceof Float32Array ? (v) => Number(v.toPrecision(9)) : (v) => v)
    return { theta: list(this.theta), stats: this.stats.map((s) => list(s.data)) }
  }

  load({ theta, stats = [] }) {
    if (theta.length !== this.size) throw new Error(`this net has ${this.size} parameters, the saved one ${theta.length}`)
    this.theta.set(theta)
    this.stats.forEach((s, i) => s.data.set(stats[i]))
    return this
  }
}

Object.assign(Net.prototype, layers)

export const makeNet = (options) => new Net(options)

export function norm(x) {
  let s = 0
  for (let i = 0; i < x.length; i++) s += x[i] * x[i]
  return Math.sqrt(s)
}

// Shortens the whole gradient to the length max and keeps its direction. Returns the length before.
export function clipNorm(grad, max) {
  const length = norm(grad)
  if (length > max) { const f = max / length; for (let i = 0; i < grad.length; i++) grad[i] *= f }
  return length
}

// Cuts every single number of the gradient to −max … max.
export function clipValue(grad, max) {
  for (let i = 0; i < grad.length; i++) grad[i] = grad[i] > max ? max : grad[i] < -max ? -max : grad[i]
}
