"use client";

import {
  EditOutlined,
  PlusOutlined,
  StopOutlined,
  UndoOutlined,
} from "@ant-design/icons";
import { Alert, App, Button, Form, Input, Modal, Tag } from "antd";
import { useState } from "react";
import { errorText } from "@onepunch/client-core/browser/shell-client";
import { FitTable } from "@onepunch/client-ui/components/fit-table";
import { PageHeader } from "@onepunch/client-ui/components/page-header";
import { RowAction } from "@onepunch/client-ui/components/row-action";
import {
  useProperties,
  useRetireProperty,
  useSaveProperty,
  type PropertyInput,
} from "@/lib/queries";
import type { Property } from "@/lib/types";

export function PropertiesView() {
  const { message, modal } = App.useApp();
  const properties = useProperties();
  const save = useSaveProperty();
  const retire = useRetireProperty();
  const [editing, setEditing] = useState<Property | "new" | null>(null);
  const [form] = Form.useForm<PropertyInput>();

  function open(property: Property | "new") {
    setEditing(property);
    form.setFieldsValue(
      property === "new"
        ? { code: "", name: "" }
        : { code: property.code, name: property.name },
    );
  }

  async function submit(values: PropertyInput) {
    const id = editing === "new" ? undefined : editing?.id;
    try {
      await save.mutateAsync({ id, ...values });
      message.success("Property saved.");
      setEditing(null);
    } catch (error) {
      message.error(errorText(error));
    }
  }

  async function setRetired(property: Property, retired: boolean) {
    try {
      await retire.mutateAsync({ id: property.id, retired });
      message.success(retired ? "Property retired." : "Property restored.");
    } catch (error) {
      message.error(errorText(error));
    }
  }

  function confirmRetire(property: Property) {
    modal.confirm({
      title: `Retire "${property.name}"?`,
      content:
        "Its history stays, but nothing new can be added to it. You can restore it later.",
      okText: "Retire",
      okButtonProps: { danger: true },
      onOk: () => setRetired(property, true),
    });
  }

  return (
    <div className="cp-card p-4 sm:p-6">
      <PageHeader
        title="Properties"
        description="Your buildings and premises. Every app you use shares this list."
        actions={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => open("new")}
          >
            Add property
          </Button>
        }
      />
      {properties.error ? (
        <Alert
          type="error"
          showIcon
          className="mb-4"
          title={errorText(
            properties.error,
            "The properties could not be loaded.",
          )}
        />
      ) : null}

      <FitTable<Property>
        rowKey="id"
        loading={properties.isLoading}
        dataSource={properties.data ?? []}
        pagination={false}
        columns={[
          { title: "Code", dataIndex: "code" },
          {
            title: "Name",
            render: (_, property) => (
              <>
                <span className="font-medium">{property.name}</span>{" "}
                {property.retired ? <Tag>Retired</Tag> : null}
              </>
            ),
          },
          {
            title: "Actions",
            align: "right",
            render: (_, property) => (
              <div className="flex justify-end gap-2">
                <RowAction
                  title="Edit"
                  icon={<EditOutlined />}
                  onClick={() => open(property)}
                />
                {property.retired ? (
                  <RowAction
                    title="Restore"
                    icon={<UndoOutlined />}
                    onClick={() => setRetired(property, false)}
                  />
                ) : (
                  <RowAction
                    title="Retire"
                    danger
                    icon={<StopOutlined />}
                    onClick={() => confirmRetire(property)}
                  />
                )}
              </div>
            ),
          },
        ]}
      />

      <Modal
        title={editing === "new" ? "Add property" : "Edit property"}
        open={editing !== null}
        onCancel={() => setEditing(null)}
        onOk={() => form.submit()}
        okText="Save"
        confirmLoading={save.isPending}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={submit}
          requiredMark={false}
        >
          <Form.Item
            label="Code"
            name="code"
            rules={[
              { required: true, whitespace: true, message: "Enter a code." },
            ]}
          >
            <Input maxLength={40} />
          </Form.Item>
          <Form.Item
            label="Name"
            name="name"
            rules={[
              { required: true, whitespace: true, message: "Enter a name." },
            ]}
          >
            <Input maxLength={200} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
