import LocalToolPage from "@/components/local-tools/page";
import PdfUnlocker from "@/components/local-tools/pdf-unlocker";
import { toolMetadata } from "@/components/tool-layout";

const slug = "unlock-bank-statement-pdf";
export const metadata = toolMetadata(slug);

export default function Page() {
  return (
    <LocalToolPage slug={slug}>
      <PdfUnlocker />
    </LocalToolPage>
  );
}
