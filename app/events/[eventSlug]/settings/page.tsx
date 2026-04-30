import { SettingsSections } from "@/app/components/dashboard-sections";
import { getWorkspaceContext } from "@/lib/workspace";

export const dynamic = "force-dynamic";

type SettingsPageProps = {
  params: Promise<{
    eventSlug: string;
  }>;
};

export default async function EventSettingsPage({ params }: SettingsPageProps) {
  const { eventSlug } = await params;
  const { activeEvent } = await getWorkspaceContext(`/events/${eventSlug}`, eventSlug);

  if (!activeEvent) {
    return null;
  }

  return <SettingsSections activeEvent={activeEvent} />;
}
