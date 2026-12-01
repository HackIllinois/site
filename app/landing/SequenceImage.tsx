"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { DESKTOP_LAYOUT_QUERY, EMPTY_IMAGE_SRC } from "./constants";
import { sequenceAssets, type SequenceAssetName } from "./sequenceAssets";

const base = "/landing/frontier/sequence/";

type Props = {
    name: SequenceAssetName;
    alt?: string;
    className?: string;
    style?: CSSProperties;
    /** Rendered width, for picking between the file and its -small variant. */
    sizes?: string;
    /** Above the fold: load eagerly, at high priority. */
    priority?: boolean;
    /**
     * Needed early in the scroll: load eagerly and decode in idle time
     * after it arrives, so the first frame that draws it does not wait for
     * the decode. These layers load at low priority so the hero goes first.
     */
    decodeEarly?: boolean;
};

/**
 * One of the landing page's pre-built WebP images (see sequenceAssets.ts).
 * Files with a half-width `-small` variant get a srcset so phones download
 * only what they can show. Art with baked-in text also has a `-2x` variant,
 * so retina screens draw it sharply. The files are already optimized, so
 * like SceneArt this is served directly from the static asset cache.
 */
export default function SequenceImage({
    name,
    alt = "",
    className,
    style,
    sizes = "100vw",
    priority = false,
    decodeEarly = false
}: Props) {
    const ref = useRef<HTMLImageElement>(null);
    useEffect(() => {
        const image = ref.current;
        if (!decodeEarly || !image) return;
        const decode = () => void image.decode().catch(() => {});
        // Safari has no requestIdleCallback.
        if (typeof window.requestIdleCallback !== "function") {
            const timer = window.setTimeout(decode, 500);
            return () => window.clearTimeout(timer);
        }
        const idle = window.requestIdleCallback(decode, { timeout: 3000 });
        return () => window.cancelIdleCallback(idle);
    }, [decodeEarly]);
    const asset = sequenceAssets[name];
    const src = `${base}${name}.webp`;
    const srcSet =
        "small" in asset
            ? [
                  `${base}${name}-small.webp ${asset.small}w`,
                  `${src} ${asset.width}w`,
                  "large" in asset && `${base}${name}-2x.webp ${asset.large}w`
              ]
                  .filter(Boolean)
                  .join(", ")
            : undefined;
    // These eager layers belong to the desktop scene. The server also renders
    // the phone layout. A media-qualified picture keeps the early requests
    // scoped to desktop, even before CSS hides the inactive layout.
    const eager = priority || decodeEarly;
    const image = (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            ref={ref}
            src={eager ? EMPTY_IMAGE_SRC : src}
            srcSet={eager ? undefined : srcSet}
            sizes={!eager && srcSet ? sizes : undefined}
            width={asset.width}
            height={asset.height}
            alt={alt}
            aria-hidden={alt ? undefined : true}
            className={className}
            style={style}
            loading={eager ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : decodeEarly ? "low" : undefined}
            decoding="async"
            draggable={false}
        />
    );
    return eager ? (
        <picture style={{ display: "contents" }}>
            <source
                media={DESKTOP_LAYOUT_QUERY}
                srcSet={srcSet ?? src}
                sizes={srcSet ? sizes : undefined}
            />
            {image}
        </picture>
    ) : (
        image
    );
}
