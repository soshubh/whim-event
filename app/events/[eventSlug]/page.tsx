import { OverviewSections } from "@/app/components/dashboard-sections";
import { getOverviewData } from "@/lib/dashboard-data";

export const dynamic = "force-dynamic";

type OverviewPageProps = {
  params: Promise<{
    eventSlug: string;
  }>;
};

export default async function EventOverviewPage({ params }: OverviewPageProps) {
  const { eventSlug } = await params;
  const { eventOverview, webhookSources } = await getOverviewData(eventSlug);
  const webhookUrl = `${eventOverview.webhookBase}${webhookSources[0]?.endpoint ?? "evt_fm26_primary"}`;

  return <OverviewSections stats={eventOverview.stats} webhookUrl={webhookUrl} />;
}
