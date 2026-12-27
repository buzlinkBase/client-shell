"use client";

import {
  EnvironmentOutlined,
  MailOutlined,
  MoreOutlined,
  PlusOutlined,
  SearchOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import {
  Alert,
  App,
  Button,
  Dropdown,
  Form,
  Input,
  Modal,
  Segmented,
  Select,
  Tag,
  type MenuProps,
} from "antd";
import { useMemo, useState } from "react";
import { errorText } from "@onepunch/client-core/browser/shell-client";
import {
  CLIENT_ADMIN_ROLE,
  SETUP_PERMISSIONS,
} from "@onepunch/client-core/permissions";
import { FitTable } from "@onepunch/client-ui/components/fit-table";
import { PageHeader } from "@onepunch/client-ui/components/page-header";
import { RowAction } from "@onepunch/client-ui/components/row-action";
import { peopleOf, type Person, type PersonStatus } from "@/lib/people";
import {
  useInvitations,
  useInvite,
  useMembers,
  useProperties,
  useRemoveMember,
  useResendInvitation,
  useResetPassword,
  useRevokeInvitation,
  useRoles,
  useSetProperties,
  useSetRoles,
  useSetStatus,
  type InviteInput,
} from "@/lib/queries";

type StatusFilter = "all" | PersonStatus;

const STATUS: Record<PersonStatus, { label: string; tag: React.ReactNode }> = {
  active: { label: "Active", tag: <Tag color="green">Active</Tag> },
  invited: {
    label: "Invited",
    tag: <Tag icon={<MailOutlined />}>Invited</Tag>,
  },
  inactive: { label: "Inactive", tag: <Tag>Inactive</Tag> },
};

export function UsersView({
  accountId,
  permissions,
}: {
  accountId: string;
  permissions: string[];
}) {
  const { message, modal } = App.useApp();
  const canInvite = permissions.includes(SETUP_PERMISSIONS.usersInvite);
  const canAssign = permissions.includes(SETUP_PERMISSIONS.usersAssignRoles);
  const canManage = permissions.includes(SETUP_PERMISSIONS.usersManage);

  const members = useMembers();
  const invitations = useInvitations();
  const roles = useRoles();
  const invite = useInvite();
  const setRoles = useSetRoles();
  const properties = useProperties();
  const setProperties = useSetProperties();
  const setStatus = useSetStatus();
  const resend = useResendInvitation();
  const revoke = useRevokeInvitation();
  const resetPassword = useResetPassword();
  const remove = useRemoveMember();

  const [search, setSearch] = useState("");
  const [status, setStatusFilter] = useState<StatusFilter>("all");
  const [inviting, setInviting] = useState(false);
  const [editing, setEditing] = useState<Person | null>(null);
  const [placing, setPlacing] = useState<Person | null>(null);
  const [inviteForm] = Form.useForm<InviteInput>();
  const [propertiesForm] = Form.useForm<{ propertyIds: string[] }>();
  const [rolesForm] = Form.useForm<{ roleIds: string[] }>();

  const people = useMemo(
    () =>
      peopleOf(
        members.data ?? [],
        invitations.data ?? [],
        new Map((roles.data ?? []).map((role) => [role.id, role.name])),
      ),
    [members.data, invitations.data, roles.data],
  );
  const count = (wanted: PersonStatus) =>
    people.filter((person) => person.status === wanted).length;
  const term = search.trim().toLowerCase();
  const shown = people.filter(
    (person) =>
      (status === "all" || person.status === status) &&
      `${person.name} ${person.email}`.toLowerCase().includes(term),
  );
  const roleOptions = (roles.data ?? []).map((role) => ({
    value: role.id,
    label: role.name,
  }));
  const failure =
    members.error ?? invitations.error ?? roles.error ?? properties.error;
  const propertyName = new Map(
    (properties.data ?? []).map((property) => [property.id, property.name]),
  );
  // A retired property can't be newly assigned, but one already held stays listed.
  const propertyOptions = (properties.data ?? [])
    .filter(
      (property) =>
        !property.retired || placing?.propertyIds.includes(property.id),
    )
    .map((property) => ({
      value: property.id,
      label: property.retired ? `${property.name} (retired)` : property.name,
    }));
  const hasAllProperties = (person: Person) =>
    person.roles.some((role) => role.name === CLIENT_ADMIN_ROLE);

  /** True when it worked, so a dialog only closes then and keeps what was typed otherwise. */
  async function run(
    action: Promise<unknown>,
    success: string,
  ): Promise<boolean> {
    try {
      await action;
      message.success(success);
      return true;
    } catch (error) {
      message.error(errorText(error));
      return false;
    }
  }

  const confirm = (
    title: string,
    content: string,
    okText: string,
    action: () => Promise<unknown>,
    success: string,
  ) =>
    modal.confirm({
      title,
      content,
      okText,
      onOk: () => run(action(), success),
    });

  async function submitInvite(values: InviteInput) {
    if (!(await run(invite.mutateAsync(values), "Invitation sent."))) return;
    setInviting(false);
    inviteForm.resetFields();
  }

  async function submitRoles({ roleIds }: { roleIds: string[] }) {
    if (
      editing &&
      (await run(
        setRoles.mutateAsync({ id: editing.id, roleIds }),
        "Roles updated.",
      ))
    )
      setEditing(null);
  }

  async function submitProperties({ propertyIds }: { propertyIds: string[] }) {
    if (
      placing &&
      (await run(
        setProperties.mutateAsync({ id: placing.id, propertyIds }),
        "Properties updated.",
      ))
    )
      setPlacing(null);
  }

  function menuFor(person: Person): NonNullable<MenuProps["items"]> {
    const { id, email, name } = person;
    if (person.status === "invited")
      return canInvite
        ? [
            {
              key: "resend",
              label: "Resend invitation",
              onClick: () =>
                void run(resend.mutateAsync(id), "Invitation sent again."),
            },
            {
              key: "revoke",
              label: "Revoke invitation",
              danger: true,
              onClick: () =>
                confirm(
                  "Revoke invitation?",
                  `${email} will no longer be able to join.`,
                  "Revoke",
                  () => revoke.mutateAsync(id),
                  "Invitation revoked.",
                ),
            },
          ]
        : [];
    if (!canManage || person.userId === accountId) return [];
    const active = person.status === "active";
    return [
      {
        key: "status",
        label: active ? "Deactivate" : "Reactivate",
        danger: active,
        onClick: () =>
          void run(
            setStatus.mutateAsync({ id, active: !active }),
            active ? "User deactivated." : "User reactivated.",
          ),
      },
      {
        key: "reset",
        label: "Reset password",
        onClick: () =>
          confirm(
            "Reset password?",
            `${email} will get an email with a link to choose a new password.`,
            "Send link",
            () => resetPassword.mutateAsync(id),
            "Reset link sent.",
          ),
      },
      { key: "line", type: "divider" },
      {
        key: "remove",
        label: "Remove from client",
        danger: true,
        onClick: () =>
          confirm(
            "Remove this user?",
            `${name} will lose access to every app of this client straight away. Their past activity stays on record. You can invite them again later.`,
            "Remove",
            () => remove.mutateAsync(id),
            "User removed.",
          ),
      },
    ];
  }

  return (
    <div className="cp-card p-4 sm:p-6">
      <PageHeader
        title="Users"
        description="The people who can sign in for this client. Their roles decide which apps they can open."
        actions={
          canInvite ? (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setInviting(true)}
            >
              Invite user
            </Button>
          ) : null
        }
      />
      {failure ? (
        <Alert
          type="error"
          showIcon
          className="mb-4"
          title={errorText(failure, "The users could not be loaded.")}
        />
      ) : null}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Input
          allowClear
          className="w-full sm:w-72"
          prefix={<SearchOutlined />}
          placeholder="Search name or email"
          aria-label="Search name or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="max-w-full overflow-x-auto">
          <Segmented<StatusFilter>
            value={status}
            onChange={setStatusFilter}
            options={[
              { value: "all", label: `All ${people.length}` },
              ...(["active", "invited", "inactive"] as const).map((value) => ({
                value,
                label: `${STATUS[value].label} ${count(value)}`,
              })),
            ]}
          />
        </div>
      </div>

      <FitTable<Person>
        rowKey="id"
        loading={members.isLoading || invitations.isLoading}
        dataSource={shown}
        locale={{
          emptyText:
            people.length === 0
              ? "No users yet."
              : "No users match your search.",
        }}
        pagination={{ pageSize: 20, hideOnSinglePage: true }}
        columns={[
          {
            title: "Name",
            render: (_, person) => (
              <div>
                <div className="font-medium">{person.name}</div>
                <div className="text-xs text-gray-500">{person.email}</div>
              </div>
            ),
          },
          { title: "Status", render: (_, person) => STATUS[person.status].tag },
          {
            title: "Roles",
            render: (_, person) =>
              person.roles.map((role) => (
                <Tag
                  key={role.id}
                  color={role.name === CLIENT_ADMIN_ROLE ? "gold" : undefined}
                >
                  {role.name}
                </Tag>
              )),
          },
          {
            title: "Properties",
            render: (_, person) =>
              hasAllProperties(person) ? (
                <span className="text-gray-500">All</span>
              ) : (
                person.propertyIds.map((id) => (
                  <Tag key={id}>{propertyName.get(id) ?? "Unknown"}</Tag>
                ))
              ),
          },
          {
            title: "Actions",
            align: "right",
            render: (_, person) => {
              const items = menuFor(person);
              return (
                <div className="flex justify-end gap-2">
                  {canAssign && person.userId && person.userId !== accountId ? (
                    <RowAction
                      title="Roles"
                      icon={<TeamOutlined />}
                      onClick={() => {
                        setEditing(person);
                        rolesForm.setFieldsValue({
                          roleIds: person.roles.map((role) => role.id),
                        });
                      }}
                    />
                  ) : null}
                  {canAssign &&
                  person.userId &&
                  person.userId !== accountId &&
                  !hasAllProperties(person) ? (
                    <RowAction
                      title="Properties"
                      icon={<EnvironmentOutlined />}
                      onClick={() => {
                        setPlacing(person);
                        propertiesForm.setFieldsValue({
                          propertyIds: person.propertyIds,
                        });
                      }}
                    />
                  ) : null}
                  {items.length > 0 ? (
                    <Dropdown menu={{ items }} trigger={["click"]}>
                      <Button
                        type="text"
                        size="small"
                        aria-label={`More actions for ${person.name}`}
                        icon={<MoreOutlined />}
                      />
                    </Dropdown>
                  ) : null}
                </div>
              );
            },
          },
        ]}
      />

      <Modal
        title="Invite user"
        open={inviting}
        onCancel={() => setInviting(false)}
        onOk={() => inviteForm.submit()}
        okText="Send invitation"
        confirmLoading={invite.isPending}
      >
        <Form
          name="invite"
          form={inviteForm}
          layout="vertical"
          onFinish={submitInvite}
          requiredMark={false}
          initialValues={{ roleIds: [] }}
        >
          <Form.Item
            label="Full name"
            name="fullName"
            rules={[
              { required: true, whitespace: true, message: "Enter a name." },
            ]}
          >
            <Input />
          </Form.Item>
          <Form.Item
            label="Email"
            name="email"
            rules={[
              {
                required: true,
                type: "email",
                message: "Enter a valid email.",
              },
            ]}
          >
            <Input />
          </Form.Item>
          <Form.Item
            label="Roles"
            name="roleIds"
            rules={[
              {
                required: true,
                type: "array",
                min: 1,
                message: "Choose at least one role.",
              },
            ]}
          >
            <Select
              mode="multiple"
              optionFilterProp="label"
              options={roleOptions}
              placeholder="Choose roles"
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={editing ? `Roles of ${editing.name}` : ""}
        open={!!editing}
        onCancel={() => setEditing(null)}
        onOk={() => rolesForm.submit()}
        okText="Save roles"
        confirmLoading={setRoles.isPending}
      >
        <Form
          name="member-roles"
          form={rolesForm}
          layout="vertical"
          onFinish={submitRoles}
          requiredMark={false}
        >
          <Form.Item
            label="Roles"
            name="roleIds"
            rules={[
              {
                required: true,
                type: "array",
                min: 1,
                message: "Choose at least one role.",
              },
            ]}
          >
            <Select
              mode="multiple"
              optionFilterProp="label"
              options={roleOptions}
              placeholder="Choose roles"
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={placing ? `Properties of ${placing.name}` : ""}
        open={!!placing}
        onCancel={() => setPlacing(null)}
        onOk={() => propertiesForm.submit()}
        okText="Save properties"
        confirmLoading={setProperties.isPending}
      >
        <Form
          name="member-properties"
          form={propertiesForm}
          layout="vertical"
          onFinish={submitProperties}
        >
          <Form.Item
            label="Properties"
            name="propertyIds"
            extra="They schedule the guards posted on these properties, if their role allows scheduling."
          >
            <Select
              mode="multiple"
              optionFilterProp="label"
              options={propertyOptions}
              placeholder="Choose properties"
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
