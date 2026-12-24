import { useMeta } from '@/lib/hooks';
import { IS_DEMO_BUILD } from '@/lib/env';
import { Shell } from '@/components/chrome';
import { Link } from '@/lib/router';
import { Nq } from '@/components/bits';
export default function DemoHub() {
  useMeta('نسخة العرض | belDERJA', undefined, true);
  return <Shell><div className="wrap page-pad"><h1 className="h-l">نسخة العرض</h1><p className="lead">جرّب الموقع من الجهتين: حريف يشري، وصاحب الدار يدير. الأسامي، الكوموندات والأرقام هوني خيالية، وكل شي تبدّلو يقعد في المتصفّح متاعك برك.</p>
    <ul className="hub"><li><h2 className="h-m">حساب الحريف</h2><p>كوموندات، حالة كل وحدة، كتب وعناوين، لحريفة خيالية.</p><Link href="/demo/account" className="btn"><Nq />ادخل للحساب</Link></li><li><h2 className="h-m">لوحة الإدارة</h2><p>الكتب، الكوموندات، الحملات، الباقات، الآراء، نصوص الموقع والإعدادات.</p><Link href="/demo/admin" className="btn"><Nq />ادخل للوحة</Link></li><li><h2 className="h-m">اشري كيما أي حريف</h2><p>{IS_DEMO_BUILD ? 'زيد كتاب، كمّل الكوموند، ومبعد شوفها وصلت في لوحة الإدارة.' : 'الموقع هذا حقيقي: الكوموند اللي تتأكّد هوني توصل للدار.'}</p><Link href="/books" className="btn btn-line"><Nq />شوف الكتب</Link></li></ul></div></Shell>;
}
