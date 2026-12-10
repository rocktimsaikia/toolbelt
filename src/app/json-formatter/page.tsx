import JsonTool from "@/components/json-tool";
import ToolWorkbenchHeader from "@/components/tool-workbench";
import { TOOLS } from "@/constants/tools";

export default function Page() {
  const tool = TOOLS["json-formatter"];
  return (
    <>
      <ToolWorkbenchHeader tool={tool} />
      <JsonTool tool={tool} mode="format" workbenchLayout />
    </>
  );
}
