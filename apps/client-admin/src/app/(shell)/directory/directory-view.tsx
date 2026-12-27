"use client";

import {
  ApartmentOutlined,
  IdcardOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { Alert, Tabs } from "antd";
import { errorText } from "@onepunch/client-core/browser/shell-client";
import { PageHeader } from "@onepunch/client-ui/components/page-header";
import { useDirectory } from "@/lib/queries";
import { DepartmentsTab } from "./departments-tab";
import { PeopleTab } from "./people-tab";
import { PositionsTab } from "./positions-tab";

export function DirectoryView() {
  const { data, error, isLoading } = useDirectory();
  const directory = data ?? { departments: [], positions: [], people: [] };
  const props = { directory, loading: isLoading };

  return (
    <div className="cp-card p-4 sm:p-6">
      <PageHeader
        title="Directory"
        description="Your departments, positions and people. Apps address things to them, such as incident escalations in OnePatrol."
      />
      {error ? (
        <Alert
          type="error"
          showIcon
          className="mb-4"
          title={errorText(error, "The directory could not be loaded.")}
        />
      ) : null}
      <Tabs
        items={[
          {
            key: "people",
            label: "People",
            icon: <TeamOutlined />,
            children: <PeopleTab {...props} />,
          },
          {
            key: "departments",
            label: "Departments",
            icon: <ApartmentOutlined />,
            children: <DepartmentsTab {...props} />,
          },
          {
            key: "positions",
            label: "Positions",
            icon: <IdcardOutlined />,
            children: <PositionsTab {...props} />,
          },
        ]}
      />
    </div>
  );
}
