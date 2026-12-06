import {notFound} from 'next/navigation'
import {ProgramStage} from '@/components/builder/programs/ProgramStage'
import {idSchema} from '@/lib/builder/spec'
import {publicProgram} from '@/lib/builder/store'
import '@/components/builder/builder-studio.css'

export const dynamic = 'force-dynamic'
export const metadata = {robots: {index: false, follow: false}}

export default async function WatchProgram({params}: {params: Promise<{programId: string}>}) {
  const id = idSchema.safeParse((await params).programId)
  if (!id.success) notFound()
  const published = await publicProgram(id.data)
  if (!published) notFound()
  const {program, assetMime} = published
  return <main className="builder-watch">
    <p className="t-m2">Portals channel</p>
    <h1 className="t-h3-sans">{program.spec.title}</h1>
    <ProgramStage program={{config: program.config, spec: program.spec}} assetMime={assetMime} />
  </main>
}
