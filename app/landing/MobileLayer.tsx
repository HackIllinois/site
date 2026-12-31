import type { CSSProperties, ReactNode } from "react";
import { EMPTY_IMAGE_SRC, MOBILE_LAYOUT_QUERY } from "./constants";
import { mobileLayers, type MobileLayerName } from "./mobileLayers";

const base = "/landing/mobile/";

/** A length on the 402px-wide mobile Figma frame, scaled with the page. */
export const cq = (px: number) => `${(px / 402) * 100}cqw`;

type Props = {
    name: MobileLayerName;
    /** Figma y of the containing box's top, so tops are relative to it. */
    originY?: number;
    className?: string;
    style?: CSSProperties;
    alt?: string;
    priority?: boolean;
    /** Fill the parent instead of sitting at the layer's own box. */
    fill?: boolean;
    children?: ReactNode;
};

/** The style that puts an element at a layer's box (see MobileLayer). */
export function layerBox(name: MobileLayerName, originY = 0): CSSProperties {
    const layer = mobileLayers[name];
    return {
        position: "absolute",
        left: cq(layer.x),
        top: cq(layer.y - originY),
        width: cq(layer.w),
        height: cq(layer.h)
    };
}

/**
 * One exported layer of the mobile scene (see mobileLayers.ts), absolutely
 * placed where it sits in Figma. Tall layers come as bands, each its own
 * image so it loads only when needed.
 */
export default function MobileLayer({
    name,
    originY = 0,
    className,
    style,
    alt = "",
    priority = false,
    fill = false,
    children
}: Props) {
    const layer = mobileLayers[name];
    return (
        <div
            className={className}
            style={{
                ...(fill
                    ? { position: "absolute", inset: 0 }
                    : layerBox(name, originY)),
                // Art only: let taps and text selection through to whatever
                // is lettered underneath (a layer with children may hold
                // links, so it keeps the pointer).
                ...(children ? {} : { pointerEvents: "none" }),
                ...style
            }}
            role={alt ? "img" : undefined}
            aria-label={alt || undefined}
            aria-hidden={alt ? undefined : true}
        >
            {layer.files.map(file => {
                const src = `${base}${file.src}`;
                const image = (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        key={file.src}
                        src={priority ? EMPTY_IMAGE_SRC : src}
                        width={file.px[0]}
                        height={file.px[1]}
                        alt=""
                        style={{
                            position: "absolute",
                            left: 0,
                            top: `${((file.top - layer.y) / layer.h) * 100}%`,
                            width: "100%",
                            height: `${(file.h / layer.h) * 100}%`,
                            display: "block",
                            userSelect: "none",
                            pointerEvents: "none"
                        }}
                        loading={priority ? "eager" : "lazy"}
                        fetchPriority={priority ? "high" : undefined}
                        decoding="async"
                        draggable={false}
                    />
                );
                return priority ? (
                    <picture key={file.src} style={{ display: "contents" }}>
                        <source media={MOBILE_LAYOUT_QUERY} srcSet={src} />
                        {image}
                    </picture>
                ) : (
                    image
                );
            })}
            {children}
        </div>
    );
}
