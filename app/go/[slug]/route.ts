import { go } from '@/backend/services/public'

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  return go(req, (await params).slug)
}
