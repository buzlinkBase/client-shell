"use client";

import { Alert, Empty } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { errorText } from "@onepunch/client-core/browser/shell-client";
import { FitTable } from "@onepunch/client-ui/components/fit-table";
import { useActivity } from "@/lib/queries";
import type { ActivityPage } from "@/lib/types";

const PAGE_SIZE = 25;

/** Who invited, changed or removed whom, and what changed in the roles. */
export function AccessActivity() {
  const [page, setPage] = useState(1);
  const activity = useActivity(page, PAGE_SIZE);

  return (
    <>
      {activity.isError ? (
        <Alert
          type="error"
          showIcon
          title={errorText(
            activity.error,
            "The activity log could not be loaded.",
          )}
        />
      ) : (
        <FitTable<ActivityPage["items"][number]>
          rowKey="id"
          size="small"
          loading={activity.isFetching}
          dataSource={activity.data?.items ?? []}
          pagination={{
            current: page,
            pageSize: PAGE_SIZE,
            total: activity.data?.total ?? 0,
            showSizeChanger: false,
            hideOnSinglePage: true,
            onChange: setPage,
          }}
          locale={{ emptyText: <Empty description="No changes yet." /> }}
          columns={[
            {
              title: "When",
              render: (_, entry) => (
                <div className="whitespace-nowrap">
                  <div>{dayjs(entry.occurredAtUtc).format("MMM D, YYYY")}</div>
                  <div className="text-xs text-gray-500">
                    {dayjs(entry.occurredAtUtc).format("h:mm A")}
                  </div>
                </div>
              ),
            },
            {
              title: "Who",
              render: (_, entry) =>
                entry.actorName ?? (
                  <span className="text-gray-400">System</span>
                ),
            },
            {
              title: "What",
              render: (_, entry) => (
                <div className="whitespace-normal">{entry.description}</div>
              ),
            },
          ]}
        />
      )}
    </>
  );
}
