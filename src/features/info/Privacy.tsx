import { whatsappLink } from '@shared/order';
import { useMeta } from '@/lib/hooks';
import { PAGE_META } from '@/lib/seo';
import { useShop } from '@/lib/shop';
import { Shell } from '@/components/chrome';

/** Describes what this software really does with personal data. The owner must have it reviewed before launch. */
export default function Privacy() {
  const { snap } = useShop(); const s = snap.settings; const m = PAGE_META['/privacy'](snap); useMeta(m.title, m.description);
  return <Shell><div className="wrap page-pad prose"><h1 className="h-l">معطياتك الشخصية</h1><p className="lead">ناخذو كان اللي يلزم باش الكتب توصلك.</p><h2>شنوّة ناخذو</h2><p>كي تكوموندي: الاسم، رقم التليفون، العنوان، الملاحظة إذا كتبتها، والكتب اللي طلبتهم. ما نطلبوش كلمة سرّ ولا معلومات بطاقة بنكية.</p><h2>علاش</h2><p>باش نأكّدوا معاك الكوموند، نحضّروها، ونبعثوهالك.</p><h2>في المتصفّح متاعك</h2><p>السلّة تتحفظ في المتصفّح متاعك باش ما تضيعش كي تحدّث الصفحة. الموقع ما فيه حتّى أداة تتبّع ولا إشهار شغّالة توّا.</p><h2>تحبّ تشوف معطياتك، تصلّحهم ولّا تفسخهم؟</h2><p>ابعثلنا على <a href={whatsappLink(s.whatsapp, 'عسلامة، نحب نسأل على المعطيات الشخصية متاعي.')} target="_blank" rel="noopener">واتساب</a>{s.email && <> ولّا على <a href={`mailto:${s.email}`} className="ltr">{s.email}</a></>}، بنفس الرقم اللي كوموندت بيه.</p></div></Shell>;
}
