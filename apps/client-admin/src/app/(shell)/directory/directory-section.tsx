"use client";

import {
  EditOutlined,
  PlusOutlined,
  StopOutlined,
  UndoOutlined,
} from "@ant-design/icons";
import { App, Button, Form, Modal, Tag, type FormInstance } from "antd";
import { useState, type ReactNode } from "react";
import { errorText } from "@onepunch/client-core/browser/shell-client";
import { FitTable } from "@onepunch/client-ui/components/fit-table";
import { RowAction } from "@onepunch/client-ui/components/row-action";
import {
  useRetireDirectoryEntry,
  useSaveDirectoryEntry,
  type DirectoryKind,
} from "@/lib/queries";

export interface Entry {
  id: string;
  retired: boolean;
}

interface Props<TRow extends Entry, TInput extends object> {
  kind: DirectoryKind;
  /** What one entry is called, e.g. "position". */
  noun: string;
  rows: TRow[];
  loading: boolean;
  nameOf: (row: TRow) => string;
  columns: { title: string; render: (row: TRow) => ReactNode }[];
  /** The form's starting values; null for a new entry. */
  valuesOf: (row: TRow | null) => TInput;
  children: (form: FormInstance<TInput>, editing: TRow | null) => ReactNode;
}

/** One list of the directory with its add, edit, retire and restore. */
export function DirectorySection<TRow extends Entry, TInput extends object>({
  kind,
  noun,
  rows,
  loading,
  nameOf,
  columns,
  valuesOf,
  children,
}: Props<TRow, TInput>) {
  const { message, modal } = App.useApp();
  const save = useSaveDirectoryEntry<TInput>(kind);
  const retire = useRetireDirectoryEntry(kind);
  const [editing, setEditing] = useState<{ row: TRow | null } | null>(null);
  const [form] = Form.useForm<TInput>();

  function open(row: TRow | null) {
    setEditing({ row });
    form.resetFields();
    form.setFieldsValue(
      valuesOf(row) as Parameters<typeof form.setFieldsValue>[0],
    );
  }

  async function submit(input: TInput) {
    try {
      await save.mutateAsync({ id: editing?.row?.id, input });
      message.success("Saved.");
      setEditing(null);
    } catch (error) {
      message.error(errorText(error));
    }
  }

  async function setRetired(row: TRow, retired: boolean) {
    try {
      await retire.mutateAsync({ id: row.id, retired });
      message.success(retired ? "Retired." : "Restored.");
    } catch (error) {
      message.error(errorText(error));
    }
  }

  return (
    <>
      <div className="mb-3 flex justify-end">
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => open(null)}
        >
          Add {noun}
        </Button>
      </div>
      <FitTable<TRow>
        rowKey="id"
        loading={loading}
        dataSource={rows}
        pagination={false}
        columns={[
          ...columns.map((column, index) => ({
            title: column.title,
            render: (_: unknown, row: TRow) => (
              <>
                {column.render(row)}{" "}
                {index === 0 && row.retired ? <Tag>Retired</Tag> : null}
              </>
            ),
          })),
          {
            title: "Actions",
            align: "right" as const,
            render: (_: unknown, row: TRow) => (
              <div className="flex justify-end gap-2">
                <RowAction
                  title="Edit"
                  icon={<EditOutlined />}
                  onClick={() => open(row)}
                />
                {row.retired ? (
                  <RowAction
                    title="Restore"
                    icon={<UndoOutlined />}
                    onClick={() => setRetired(row, false)}
                  />
                ) : (
                  <RowAction
                    title="Retire"
                    danger
                    icon={<StopOutlined />}
                    onClick={() =>
                      modal.confirm({
                        title: `Retire "${nameOf(row)}"?`,
                        content:
                          "Nothing new can be addressed to it. You can restore it later.",
                        okText: "Retire",
                        okButtonProps: { danger: true },
                        onOk: () => setRetired(row, true),
                      })
                    }
                  />
                )}
              </div>
            ),
          },
        ]}
      />
      <Modal
        title={editing?.row ? `Edit ${noun}` : `Add ${noun}`}
        open={editing !== null}
        onCancel={() => setEditing(null)}
        onOk={() => form.submit()}
        okText="Save"
        confirmLoading={save.isPending}
        forceRender
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={submit}
          requiredMark={false}
        >
          {children(form, editing?.row ?? null)}
        </Form>
      </Modal>
    </>
  );
}
