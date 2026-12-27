import { previewService } from '@/lib/services/preview-service';
import { Preview } from '@/components/preview';

export default async function Home() {
  const data = await previewService.getOverview();
  return <Preview data={data} />;
}
