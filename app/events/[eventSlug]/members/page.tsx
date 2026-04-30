import { MembersSection } from "@/app/components/dashboard-sections";
import { getMembersPageData } from "@/lib/dashboard-data";

export const dynamic = "force-dynamic";

export default async function EventMembersPage() {
  const { members } = await getMembersPageData();

  return <MembersSection members={members} />;
}
