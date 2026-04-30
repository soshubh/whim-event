import { LeadsSection } from "@/app/components/dashboard-sections";
import { getLeadsPageData } from "@/lib/dashboard-data";

export const dynamic = "force-dynamic";

type LeadsPageProps = {
  params: Promise<{
    eventSlug: string;
  }>;
};

export default async function EventLeadsPage({ params }: LeadsPageProps) {
  const { eventSlug } = await params;
  const { leads } = await getLeadsPageData(eventSlug);

  return <LeadsSection leads={leads} />;
}
