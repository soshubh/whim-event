import { ScannerSection } from "@/app/components/dashboard-sections";
import { getScannerPageData } from "@/lib/dashboard-data";

export const dynamic = "force-dynamic";

export default async function EventScannerPage() {
  const { scanRules } = await getScannerPageData();

  return <ScannerSection scanRules={scanRules} />;
}
