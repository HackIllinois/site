/** A square photo, or a patterned tile with initials for hackers who skipped the upload. */
export function Headshot({
    src,
    name,
    className
}: {
    src: string | null;
    name: string;
    className?: string;
}) {
    if (src) {
        // eslint-disable-next-line @next/next/no-img-element
        return (
            <img
                src={src}
                alt=""
                className={className}
                style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    display: "block"
                }}
            />
        );
    }
    const initials = name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(w => w[0])
        .join("")
        .toUpperCase();
    return (
        <div
            className={`tile-pattern ${className ?? ""}`}
            style={{
                width: "100%",
                height: "100%",
                display: "grid",
                placeItems: "center",
                fontSize: "clamp(20px, 22cqw, 72px)",
                fontWeight: 600,
                color: "var(--accent-ink)",
                containerType: "size"
            }}
            aria-hidden
        >
            {initials}
        </div>
    );
}
