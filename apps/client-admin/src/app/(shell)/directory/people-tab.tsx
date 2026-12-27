"use client";

import { Form, Input, Select } from "antd";
import { useMembers, type ContactInput } from "@/lib/queries";
import type { Directory, DirectoryContact } from "@/lib/types";
import { DirectorySection } from "./directory-section";

interface Props {
  directory: Directory;
  loading: boolean;
}

export function PeopleTab({ directory, loading }: Props) {
  // Only those who may see the users get this list; without it the person is typed in.
  const members = useMembers();
  const positionLabel = (id: string | null) => {
    const position = directory.positions.find((p) => p.id === id);
    if (!position) return null;
    const department = directory.departments.find(
      (d) => d.id === position.departmentId,
    );
    return `${position.name} · ${department?.name ?? ""}`;
  };

  return (
    <DirectorySection<DirectoryContact, ContactInput>
      kind="people"
      noun="person"
      rows={directory.people}
      loading={loading}
      nameOf={(p) => p.fullName}
      columns={[
        {
          title: "Name",
          render: (p) => <span className="font-medium">{p.fullName}</span>,
        },
        { title: "Position", render: (p) => positionLabel(p.positionId) },
        { title: "Email", render: (p) => p.email },
        { title: "Mobile", render: (p) => p.mobile },
        {
          title: "Signs in",
          render: (p) => (p.membershipId ? "Yes" : "Email only"),
        },
      ]}
      valuesOf={(p) => ({
        fullName: p?.fullName ?? "",
        email: p?.email ?? "",
        mobile: p?.mobile ?? null,
        positionId: p?.positionId ?? null,
        membershipId: p?.membershipId ?? null,
      })}
    >
      {(form) => (
        <>
          {members.data ? (
            <Form.Item
              label="User"
              name="membershipId"
              extra="Link their user account so they are also alerted in the apps and can acknowledge there."
              normalize={(value) => value ?? null}
            >
              <Select
                allowClear
                showSearch={{ optionFilterProp: "label" }}
                placeholder="Not a user (email only)"
                options={members.data.map((m) => ({
                  value: m.membershipId,
                  label: m.fullName || m.email || "Unnamed user",
                }))}
                onChange={(id?: string) => {
                  const member = members.data.find(
                    (m) => m.membershipId === id,
                  );
                  if (!member) return;
                  form.setFieldsValue({
                    fullName: member.fullName ?? "",
                    email: member.email ?? "",
                  });
                }}
              />
            </Form.Item>
          ) : (
            <Form.Item name="membershipId" hidden>
              <Input />
            </Form.Item>
          )}
          <Form.Item
            label="Name"
            name="fullName"
            rules={[
              { required: true, whitespace: true, message: "Enter a name." },
            ]}
          >
            <Input maxLength={200} />
          </Form.Item>
          <Form.Item
            label="Email"
            name="email"
            rules={[
              { required: true, type: "email", message: "Enter an email." },
            ]}
          >
            <Input maxLength={254} />
          </Form.Item>
          <Form.Item label="Mobile (optional)" name="mobile">
            <Input maxLength={40} />
          </Form.Item>
          <Form.Item
            label="Position (optional)"
            name="positionId"
            normalize={(value) => value ?? null}
          >
            <Select
              allowClear
              showSearch={{ optionFilterProp: "label" }}
              placeholder="No position"
              options={directory.positions
                .filter((p) => !p.retired)
                .map((p) => ({ value: p.id, label: positionLabel(p.id) }))}
            />
          </Form.Item>
        </>
      )}
    </DirectorySection>
  );
}
