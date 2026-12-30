import { DEFAULT_LEGAL_TAB, isLegalTabId, type LegalTabId } from "./content";
import LegalTabs from "./LegalTabs";

type LegalPageProps = {
    searchParams: Promise<{ tab?: string | string[] }>;
};

export default async function LegalPage({ searchParams }: LegalPageProps) {
    const { tab } = await searchParams;
    const candidate = (Array.isArray(tab) ? tab[0] : tab) ?? null;
    const initialTab: LegalTabId = isLegalTabId(candidate)
        ? candidate
        : DEFAULT_LEGAL_TAB;

    return <LegalTabs initialTab={initialTab} />;
}
