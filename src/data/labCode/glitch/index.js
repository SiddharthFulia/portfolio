export { default as demo } from './demo.js'
export const texts = import.meta.glob('./*/*', { as: 'raw', eager: true })
