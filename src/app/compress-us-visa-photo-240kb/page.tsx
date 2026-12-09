import LocalToolPage from "@/components/local-tools/page";
import { toolMetadata } from "@/components/tool-layout";

const slug = "compress-us-visa-photo-240kb";
export const metadata = toolMetadata(slug);

export default function Page() {
  return <LocalToolPage slug={slug} />;
}
