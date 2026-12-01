import { CareersBoard } from "@/components/careers/careers-board"

export default async function CompanyCareersPage({ params }: { params: Promise<{ companySlug: string }> }) {
  const { companySlug } = await params
  return <CareersBoard companySlug={companySlug} />
}
