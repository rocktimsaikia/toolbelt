import ToolLayout, { toolMetadata } from "@/components/tool-layout";

const slug = "password-generator";

export const metadata = toolMetadata(slug);

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <ToolLayout slug={slug} variant="workbench">
      {children}
    </ToolLayout>
  );
}
