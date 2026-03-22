import styles from './Placeholder.module.css';

export default function PlaceholderPage({ title, description, icon = '🚧' }) {
  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.icon}>{icon}</div>
        <h2 className={styles.title}>{title}</h2>
        <p className={styles.desc}>{description || 'This module is coming soon.'}</p>
        <div className={styles.badge}>Under Construction</div>
      </div>
    </div>
  );
}
