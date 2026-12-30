"use client";

import type { Dispatch, SetStateAction } from "react";
import { ComposableMap, Geographies, Geography } from "react-simple-maps";
import { MAP_HEIGHT, MAP_WIDTH, STATE_REIMBURSEMENT } from "../constants";
import styles from "./Reimbursement.module.scss";

/**
 * The interactive US map. Split out of Reimbursement so react-simple-maps,
 * its d3 code and the 115 KB /us-atlas.json load only when the map is about
 * to scroll into view, not during the first paint of the travel page.
 */
export default function StatesMap({
    activeState,
    hoveredState,
    pinnedState,
    setHoveredState,
    setPinnedState,
    colorFor,
    anchorAtPoint,
    anchorAtElement
}: {
    activeState: string | null;
    hoveredState: string | null;
    pinnedState: string | null;
    setHoveredState: Dispatch<SetStateAction<string | null>>;
    setPinnedState: Dispatch<SetStateAction<string | null>>;
    colorFor: (amount: number) => string;
    anchorAtPoint: (clientX: number, clientY: number) => void;
    anchorAtElement: (element: Element) => void;
}) {
    return (
        <ComposableMap
            projection="geoAlbersUsa"
            width={MAP_WIDTH}
            height={MAP_HEIGHT}
            projectionConfig={{ scale: 1000 }}
            className={styles.map}
            aria-label="United States reimbursement map"
        >
            <Geographies geography="/us-atlas.json">
                {({ geographies }) =>
                    geographies
                        .filter(
                            geo => geo.properties.name in STATE_REIMBURSEMENT
                        )
                        .map(geo => {
                            const name = geo.properties.name;
                            const amount = STATE_REIMBURSEMENT[name];
                            const isActive = activeState === name;
                            const isDimmed = Boolean(activeState && !isActive);
                            return (
                                <Geography
                                    key={geo.rsmKey}
                                    geography={geo}
                                    tabIndex={0}
                                    role="img"
                                    aria-label={`${name}: $${amount} reimbursement cap`}
                                    fill={colorFor(amount)}
                                    className={
                                        isActive
                                            ? `${styles.state} ${styles.stateActive}`
                                            : isDimmed
                                              ? `${styles.state} ${styles.stateDimmed}`
                                              : styles.state
                                    }
                                    onMouseEnter={event => {
                                        setHoveredState(name);
                                        anchorAtPoint(
                                            event.clientX,
                                            event.clientY
                                        );
                                    }}
                                    onMouseMove={event => {
                                        if (
                                            pinnedState &&
                                            (event.movementX !== 0 ||
                                                event.movementY !== 0)
                                        ) {
                                            setPinnedState(null);
                                        }
                                        if (hoveredState !== name) {
                                            setHoveredState(name);
                                        }
                                        anchorAtPoint(
                                            event.clientX,
                                            event.clientY
                                        );
                                    }}
                                    onMouseLeave={() => {
                                        setHoveredState(prev =>
                                            prev === name ? null : prev
                                        );
                                    }}
                                    onFocus={event => {
                                        setHoveredState(name);
                                        anchorAtElement(event.currentTarget);
                                    }}
                                    onBlur={() => {
                                        setHoveredState(prev =>
                                            prev === name ? null : prev
                                        );
                                    }}
                                    onClick={event => {
                                        event.stopPropagation();
                                        setHoveredState(null);
                                        setPinnedState(prev =>
                                            prev === name ? null : name
                                        );
                                        anchorAtElement(event.currentTarget);
                                    }}
                                />
                            );
                        })
                }
            </Geographies>
        </ComposableMap>
    );
}
