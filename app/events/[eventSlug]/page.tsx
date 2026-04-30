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
  const webhookUrl = webhookSources[0]?.endpoint
    ? `${eventOverview.webhookBase}${webhookSources[0].endpoint}`
    : "";

  return <OverviewSections stats={eventOverview.stats} webhookUrl={webhookUrl} />;
}
