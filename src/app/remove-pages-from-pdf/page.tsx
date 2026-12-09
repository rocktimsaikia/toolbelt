import LocalToolPage from "@/components/local-tools/page";
import PdfPageRemover from "@/components/local-tools/pdf-page-remover";
import { toolMetadata } from "@/components/tool-layout";

const slug = "remove-pages-from-pdf";
export const metadata = toolMetadata(slug);

export default function Page() {
  return (
    <LocalToolPage slug={slug}>
      <PdfPageRemover />
    </LocalToolPage>
  );
}
