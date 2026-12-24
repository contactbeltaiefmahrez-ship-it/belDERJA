import { useMeta } from '@/lib/hooks';
import { Shell } from '@/components/chrome';
import { Link } from '@/lib/router';
import { Nq } from '@/components/bits';
export default function NotFound() { useMeta('الصفحة ما لقيناهاش | belDERJA', undefined, true); return <Shell><div className="wrap page-pad stack"><h1 className="h-l">الصفحة هاذي ما لقيناهاش</h1><p className="lead">يمكن الرابط قديم ولّا ناقص حرف. الكتب الكل موجودين هوني:</p><p><Link href="/books" className="btn"><Nq />شوف الكتب</Link></p></div></Shell>; }
