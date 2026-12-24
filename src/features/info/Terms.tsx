import { useMeta } from '@/lib/hooks';
import { PAGE_META } from '@/lib/seo';
import { useShop } from '@/lib/shop';
import { Shell } from '@/components/chrome';
import NotFound from './NotFound';
export default function Terms() { const { snap } = useShop(); const m = PAGE_META['/terms'](snap); useMeta(m.title, m.description, !snap.content.terms); if (!snap.content.terms) return <NotFound />; return <Shell><div className="wrap page-pad prose"><h1 className="h-l">شروط البيع</h1>{snap.content.terms.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</div></Shell>; }
