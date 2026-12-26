"use client";

import { Tabs } from "antd";
import { appName } from "@onepunch/client-core/apps/apps";
import { PageHeader } from "@onepunch/client-ui/components/page-header";
import { AccessActivity } from "./access-activity";
import { PortalActivity } from "./portal-activity";

/** What happened at this client. Users and roles are recorded here; what people did in the Client Portal comes from the portal. */
export function ActivityView({ hasPortal }: { hasPortal: boolean }) {
  return (
    <div className="cp-card p-4 sm:p-6">
      <PageHeader
        title="Activity log"
        description="Who did what at this client, newest first."
      />
      {hasPortal ? (
        <Tabs
          destroyOnHidden
          items={[
            {
              key: "access",
              label: "Users & roles",
              children: <AccessActivity />,
            },
            {
              key: "portal",
              label: appName("clientportal"),
              children: <PortalActivity />,
            },
          ]}
        />
      ) : (
        <AccessActivity />
      )}
    </div>
  );
}
