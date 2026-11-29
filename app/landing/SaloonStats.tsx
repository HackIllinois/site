import styles from "../page.module.scss";

export default function SaloonStats({ headingId }: { headingId?: string }) {
    return (
        <>
            <h2 id={headingId} className={styles.galleryHeading}>
                Last year we had…
            </h2>
            <ul className={styles.saloonStats} role="list">
                <li>
                    <strong>800+</strong> hackers
                </li>
                <li>
                    <strong>80</strong> unique schools
                </li>
                <li>
                    <strong>226</strong> projects
                </li>
            </ul>
        </>
    );
}
