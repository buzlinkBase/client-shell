"use client";

import { Form, Input, Select } from "antd";
import type { PositionInput } from "@/lib/queries";
import type { Directory, DirectoryPosition } from "@/lib/types";
import { DirectorySection } from "./directory-section";

interface Props {
  directory: Directory;
  loading: boolean;
}

export function PositionsTab({ directory, loading }: Props) {
  return (
    <DirectorySection<DirectoryPosition, PositionInput>
      kind="positions"
      noun="position"
      rows={directory.positions}
      loading={loading}
      nameOf={(p) => p.name}
      columns={[
        {
          title: "Name",
          render: (p) => <span className="font-medium">{p.name}</span>,
        },
        {
          title: "Department",
          render: (p) =>
            directory.departments.find((d) => d.id === p.departmentId)?.name,
        },
        {
          title: "People",
          render: (p) =>
            directory.people
              .filter((c) => !c.retired && c.positionId === p.id)
              .map((c) => c.fullName)
              .join(", ") || "Nobody yet",
        },
      ]}
      valuesOf={(p) =>
        ({
          name: p?.name ?? "",
          departmentId: p?.departmentId,
        }) as PositionInput
      }
    >
      {() => (
        <>
          <Form.Item
            label="Name"
            name="name"
            rules={[
              { required: true, whitespace: true, message: "Enter a name." },
            ]}
          >
            <Input maxLength={200} />
          </Form.Item>
          <Form.Item
            label="Department"
            name="departmentId"
            rules={[{ required: true, message: "Choose a department." }]}
          >
            <Select
              showSearch={{ optionFilterProp: "label" }}
              placeholder="Choose a department"
              notFoundContent="Add a department first"
              options={directory.departments
                .filter((d) => !d.retired)
                .map((d) => ({ value: d.id, label: d.name }))}
            />
          </Form.Item>
        </>
      )}
    </DirectorySection>
  );
}
