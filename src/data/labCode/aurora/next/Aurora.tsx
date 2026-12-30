// Northern lights over a dark ridge, painted with CSS alone. No packages needed.
// It needs no JavaScript in the browser, so it can stay a server component.
import type { CSSProperties, ReactNode } from 'react'
import styles from './Aurora.module.css'

type Props = {
  brightness?: number // 0.5 is faint, 1.5 is a storm
  pace?: number       // 2 is twice as fast
  children?: ReactNode // stands in front of the sky
}

export default function Aurora({ brightness = 1, pace = 1, children }: Props) {
  return (
    <div className={styles.sky} style={{ '--brightness': brightness, '--pace': pace } as CSSProperties}>
      <div className={styles.stars} />
      <div className={styles.lights}><i /><i /><i /><i /><i /></div>
      <div className={styles.ridge} />
      <div className={styles.content}>{children}</div>
    </div>
  )
}
