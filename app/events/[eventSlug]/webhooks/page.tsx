import { WebhooksSections } from "@/app/components/dashboard-sections";
import { getWebhooksPageData } from "@/lib/dashboard-data";

export const dynamic = "force-dynamic";

type WebhooksPageProps = {
  params: Promise<{
    eventSlug: string;
  }>;
};

export default async function EventWebhooksPage({ params }: WebhooksPageProps) {
  const { eventSlug } = await params;
  const { dynamicFields, webhookSources } = await getWebhooksPageData(eventSlug);

  return <WebhooksSections dynamicFields={dynamicFields} webhookSources={webhookSources} />;
}
