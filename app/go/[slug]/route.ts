import { go } from '@/lib/server/public'

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  return go(req, (await params).slug)
}
