import { Rye, Special_Elite } from "next/font/google";

// Saloon Rush signage and wanted-poster type. Imported only by the /challenge
// layout so the rest of the Frontier routes do not pay for these faces.
export const rye = Rye({
    weight: ["400"],
    subsets: ["latin"],
    display: "swap",
    variable: "--font-rye"
});

export const specialElite = Special_Elite({
    weight: ["400"],
    subsets: ["latin"],
    display: "swap",
    variable: "--font-special-elite"
});
