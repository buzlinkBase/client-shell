"use client";

import { Form, Input, Select } from "antd";
import type { DepartmentInput } from "@/lib/queries";
import type { Directory, DirectoryDepartment } from "@/lib/types";
import { DirectorySection } from "./directory-section";

interface Props {
  directory: Directory;
  loading: boolean;
}

export function DepartmentsTab({ directory, loading }: Props) {
  const nameOf = (id: string | null) =>
    directory.people.find((p) => p.id === id)?.fullName;

  return (
    <DirectorySection<DirectoryDepartment, DepartmentInput>
      kind="departments"
      noun="department"
      rows={directory.departments}
      loading={loading}
      nameOf={(d) => d.name}
      columns={[
        {
          title: "Name",
          render: (d) => <span className="font-medium">{d.name}</span>,
        },
        {
          title: "Head",
          render: (d) => nameOf(d.headContactId) ?? "Everyone in it",
        },
      ]}
      valuesOf={(d) => ({
        name: d?.name ?? "",
        headContactId: d?.headContactId ?? null,
      })}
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
            label="Head"
            name="headContactId"
            extra="Who is told when something is addressed to the department. Without a head, everyone in it is."
            normalize={(value) => value ?? null}
          >
            <Select
              allowClear
              showSearch={{ optionFilterProp: "label" }}
              placeholder="Everyone in it"
              options={directory.people
                .filter((p) => !p.retired)
                .map((p) => ({ value: p.id, label: p.fullName }))}
            />
          </Form.Item>
        </>
      )}
    </DirectorySection>
  );
}
