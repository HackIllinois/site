import RegistrationBackground from "@/components/RegistrationBackground/RegistrationBackground";
import { registrationBackgrounds } from "@/modules/RegistrationBackgrounds";
import { trackClick } from "@/util/analytics";
import Link from "next/link";
import NotFoundViewed from "./NotFoundViewed";
import styles from "./not-found.module.scss";

const NotFound: React.FC = () => {
    return (
        <main className={styles.page}>
            <NotFoundViewed />
            <RegistrationBackground
                background={registrationBackgrounds.personal_info}
                blurPx={10}
            />
            <div className={styles.card}>
                <p className={styles.code}>404</p>
                <h1 className={styles.heading}>Page not found</h1>
                <p className={styles.message}>
                    We couldn&apos;t find the page you&apos;re looking for.
                </p>
                <Link
                    prefetch={false}
                    href="/"
                    className={styles.homeLink}
                    {...trackClick("home_from_not_found")}
                >
                    Return to the home page
                </Link>
            </div>
        </main>
    );
};

export default NotFound;
