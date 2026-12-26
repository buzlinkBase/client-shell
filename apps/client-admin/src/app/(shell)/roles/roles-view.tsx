"use client";

import { DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import {
  Alert,
  App,
  Button,
  Checkbox,
  Form,
  Input,
  Modal,
  Tag,
  Tooltip,
} from "antd";
import { useMemo, useState } from "react";
import { errorText } from "@onepunch/client-core/browser/shell-client";
import { FitTable } from "@onepunch/client-ui/components/fit-table";
import { PageHeader } from "@onepunch/client-ui/components/page-header";
import { RowAction } from "@onepunch/client-ui/components/row-action";
import {
  useDeleteRole,
  usePermissions,
  useRoles,
  useSaveRole,
  type RoleInput,
} from "@/lib/queries";
import {
  appKeyOf,
  groupPermissions,
  idsToSave,
  wordsOf,
} from "@/lib/role-permissions";
import type { Permission, Role } from "@/lib/types";

interface RolesViewProps {
  canEdit: boolean;
  /** The permission codes the person holds: they can't hand out others. */
  held: string[];
  /** The apps open to them at this client. */
  apps: string[];
}

/** The features a role covers, by app. What it may do in each shows on hover. */
function RoleSummary({ permissions }: { permissions: Permission[] }) {
  const groups = groupPermissions(permissions);
  if (groups.length === 0)
    return <span className="text-sm text-gray-500">None</span>;
  return (
    <div className="flex max-w-2xl flex-col gap-2 whitespace-normal">
      {groups.map((group) => (
        <div key={group.key} className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-gray-500 uppercase">
            {group.app}
          </span>
          <div className="flex flex-wrap gap-1">
            {group.features.map((feature) => (
              <Tooltip
                key={feature.name}
                title={feature.permissions
                  .map((p) => wordsOf(p.action))
                  .join(", ")}
              >
                <Tag className="m-0">{feature.name}</Tag>
              </Tooltip>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function RolesView({ canEdit, held, apps }: RolesViewProps) {
  const { message, modal } = App.useApp();
  const roles = useRoles();
  const permissions = usePermissions();
  const save = useSaveRole();
  const remove = useDeleteRole();
  const [editing, setEditing] = useState<Role | "new" | null>(null);
  const [form] = Form.useForm<RoleInput>();

  const shown = useMemo(
    () => (permissions.data ?? []).filter((p) => apps.includes(appKeyOf(p))),
    [permissions.data, apps],
  );
  const groups = useMemo(() => groupPermissions(shown), [shown]);

  function open(role: Role | "new") {
    setEditing(role);
    form.setFieldsValue(
      role === "new"
        ? { name: "", description: "", permissionIds: [] }
        : {
            name: role.name,
            description: role.description,
            permissionIds: role.permissions.map((p) => p.id),
          },
    );
  }

  async function submit(values: RoleInput) {
    const role = editing === "new" || !editing ? undefined : editing;
    try {
      await save.mutateAsync({
        id: role?.id,
        name: values.name.trim(),
        description: values.description?.trim() ?? "",
        permissionIds: idsToSave(
          values.permissionIds ?? [],
          role?.permissions ?? [],
          shown,
        ),
      });
      message.success("Role saved.");
      setEditing(null);
    } catch (error) {
      message.error(errorText(error));
    }
  }

  function confirmDelete(role: Role) {
    modal.confirm({
      title: `Delete "${role.name}"?`,
      content: "A role still assigned to someone can't be deleted.",
      okText: "Delete",
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await remove.mutateAsync(role.id);
          message.success("Role deleted.");
        } catch (error) {
          message.error(errorText(error));
        }
      },
    });
  }

  const failure = roles.error ?? permissions.error;

  return (
    <div className="cp-card p-4 sm:p-6">
      <PageHeader
        title="Roles"
        description="What each role may see and do in every app of this client."
        actions={
          canEdit ? (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              disabled={!permissions.data}
              onClick={() => open("new")}
            >
              New role
            </Button>
          ) : null
        }
      />
      {failure ? (
        <Alert
          type="error"
          showIcon
          className="mb-4"
          title={errorText(failure, "The roles could not be loaded.")}
        />
      ) : null}

      <FitTable<Role>
        rowKey="id"
        loading={roles.isLoading}
        dataSource={roles.data ?? []}
        pagination={false}
        columns={[
          {
            title: "Role",
            render: (_, role) => (
              <div className="max-w-xs whitespace-normal">
                <span className="font-medium">{role.name}</span>{" "}
                {role.isSystemRole ? <Tag>Built-in</Tag> : null}
                {role.description ? (
                  <div className="text-xs text-gray-500">
                    {role.description}
                  </div>
                ) : null}
              </div>
            ),
          },
          {
            title: "Permissions",
            render: (_, role) => (
              // Only the apps open to this client: a role may hold more.
              <RoleSummary
                permissions={role.permissions.filter((p) =>
                  apps.includes(appKeyOf(p)),
                )}
              />
            ),
          },
          {
            title: "Actions",
            align: "right",
            render: (_, role) =>
              canEdit && !role.isSystemRole ? (
                <div className="flex justify-end gap-2">
                  <RowAction
                    title="Edit"
                    icon={<EditOutlined />}
                    disabled={!permissions.data}
                    onClick={() => open(role)}
                  />
                  <RowAction
                    title="Delete"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={() => confirmDelete(role)}
                  />
                </div>
              ) : null,
          },
        ]}
      />

      <Modal
        title={editing === "new" ? "New role" : "Edit role"}
        open={editing !== null}
        onCancel={() => setEditing(null)}
        onOk={() => form.submit()}
        okText="Save role"
        confirmLoading={save.isPending}
        width={680}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={submit}
          requiredMark={false}
        >
          <Form.Item
            label="Name"
            name="name"
            rules={[
              {
                required: true,
                whitespace: true,
                min: 2,
                max: 80,
                message: "Enter a name (2 to 80 characters).",
              },
            ]}
          >
            <Input />
          </Form.Item>
          <Form.Item label="Description" name="description">
            <Input />
          </Form.Item>
          <Form.Item
            label="Permissions"
            name="permissionIds"
            extra="You can only give permissions that you have yourself."
          >
            <Checkbox.Group className="w-full">
              <div className="flex w-full flex-col gap-5">
                {groups.map((group) => (
                  <section key={group.key} aria-label={group.app}>
                    <h3 className="mt-0 mb-2 text-sm font-semibold text-gray-900">
                      {group.app}
                    </h3>
                    <div className="flex flex-col gap-2">
                      {group.features.map((feature) => (
                        <div
                          key={feature.name}
                          className="grid gap-x-3 gap-y-1 sm:grid-cols-[10rem_1fr]"
                        >
                          <span className="text-sm text-gray-500">
                            {feature.name}
                          </span>
                          <div className="flex flex-wrap gap-x-3 gap-y-1">
                            {feature.permissions.map((p) => (
                              <Checkbox
                                key={p.id}
                                value={p.id}
                                disabled={!held.includes(p.code)}
                              >
                                {wordsOf(p.action)}
                              </Checkbox>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </Checkbox.Group>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
