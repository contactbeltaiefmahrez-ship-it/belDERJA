import { useMeta } from '@/lib/hooks';
import { useShop } from '@/lib/shop';
import { PAGE_META } from '@/lib/seo';
import { Shell } from '@/components/chrome';
import { Journey } from './Journey';
import { Collections } from './Collections';
import { Why } from './Why';
import { Offers } from './Offers';
import { Readers } from './Readers';
import { OrderGuide, Contact } from './OrderGuide';

export default function Home() {
  const m = PAGE_META['/'](useShop().snap); useMeta(m.title, m.description);
  return <Shell><Journey /><Collections /><Why /><Offers /><Readers /><OrderGuide /><Contact /></Shell>;
}
