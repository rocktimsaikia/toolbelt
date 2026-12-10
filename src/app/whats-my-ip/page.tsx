import Clipboard from "@/components/clipboard";
import PanelHeader from "@/components/panel-header";
import { workbench, workbenchBody } from "@/components/tool-workbench";
import ToolsHeader from "@/components/tools-header";
import { TOOLS } from "@/constants/tools";
import { getPreferredIpAddress } from "@/libs/common";
import { headers } from "next/headers";

export default async function WhatsMyIp() {
  const headersList = await headers();
  const ipAddress = headersList.get("x-forwarded-for") || headersList.get("x-real-ip");
  const ipv4 = getPreferredIpAddress(ipAddress);

  return (
    <div className="flex flex-col">
      <ToolsHeader tool={TOOLS["whats-my-ip"]} />
      <div className={`${workbench} ${workbenchBody} mx-auto w-full max-w-xl`}>
        <PanelHeader label="Your IP">
          <Clipboard text={ipv4} />
        </PanelHeader>
        <div className="rounded-xl border border-brand/20 bg-brand/5 p-4 text-center font-mono text-2xl font-semibold text-brand [overflow-wrap:anywhere] sm:text-3xl">
          {ipv4}
        </div>
      </div>
    </div>
  );
}
