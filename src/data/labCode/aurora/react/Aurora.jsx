// Northern lights over a dark ridge, painted with CSS alone. No packages needed.
// What you put inside stands in front of the sky.
import styles from './Aurora.module.css'

export default function Aurora({
  brightness = 1, // 0.5 is faint, 1.5 is a storm
  pace = 1,       // 2 is twice as fast
  children,
}) {
  return (
    <div className={styles.sky} style={{ '--brightness': brightness, '--pace': pace }}>
      <div className={styles.stars} />
      <div className={styles.lights}><i /><i /><i /><i /><i /></div>
      <div className={styles.ridge} />
      <div className={styles.content}>{children}</div>
    </div>
  )
}
