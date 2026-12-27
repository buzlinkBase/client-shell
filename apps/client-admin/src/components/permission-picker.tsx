"use client";

import { RightOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Checkbox, Empty, Input } from "antd";
import { useState } from "react";
import { useStored } from "@onepunch/client-ui/hooks/use-stored";
import {
  searchGroups,
  withIds,
  wordsOf,
  type PermissionGroup,
} from "@/lib/role-permissions";
import type { Permission } from "@/lib/types";

interface PermissionPickerProps {
  groups: PermissionGroup[];
  /** The permission codes the person holds: only these can be changed. */
  held: string[];
  /** Given by the form item around it. */
  value?: string[];
  onChange?: (ids: string[]) => void;
}

/** The apps folded away, remembered in this browser. */
const CLOSED_KEY = "client-admin.closed-permission-apps";
const NONE_CLOSED: string[] = [];

/** Permissions by app and feature, with a search and choosing a whole feature or app at once. */
export function PermissionPicker({
  groups,
  held,
  value = [],
  onChange,
}: PermissionPickerProps) {
  const [query, setQuery] = useState("");
  const [closed, setClosed] = useStored(CLOSED_KEY, NONE_CLOSED);
  // What a search finds is always shown.
  const searching = query.trim() !== "";
  const chosen = new Set(value);
  const shown = searchGroups(groups, query);

  const allOf = (group: PermissionGroup) =>
    group.features.flatMap((feature) => feature.permissions);
  const chosenIn = (list: Permission[]) =>
    list.filter((p) => chosen.has(p.id)).length;
  /** Where a bulk choice stands, counting only what the person may change. */
  const stateOf = (list: Permission[]) => {
    const ids = list.filter((p) => held.includes(p.code)).map((p) => p.id);
    const all = ids.length > 0 && ids.every((id) => chosen.has(id));
    return { ids, all };
  };
  const set = (ids: string[], on: boolean) =>
    onChange?.(withIds(value, ids, on));

  const everything = groups.flatMap(allOf);

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="sticky top-0 z-10 flex items-center gap-3 bg-white py-1">
        <Input
          allowClear
          aria-label="Search permissions"
          placeholder="Search permissions"
          prefix={<SearchOutlined />}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          // Enter would otherwise save the role.
          onPressEnter={(event) => event.preventDefault()}
        />
        <span className="shrink-0 text-sm text-gray-500">
          {chosenIn(everything)} of {everything.length} selected
        </span>
      </div>

      {shown.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="No permissions match your search."
        />
      ) : null}

      {shown.map((group) => {
        const whole = allOf(groups.find((g) => g.key === group.key) ?? group);
        const bulk = stateOf(allOf(group));
        const open = searching || !closed.includes(group.key);
        return (
          <section
            key={group.key}
            aria-label={group.app}
            className="overflow-hidden rounded-lg border border-solid border-gray-200"
          >
            <header className="flex items-center gap-2 bg-gray-50 px-3 py-2">
              <h3 className="m-0 flex-1 text-sm font-semibold text-gray-900">
                <button
                  type="button"
                  aria-expanded={open}
                  disabled={searching}
                  onClick={() => setClosed(withIds(closed, [group.key], open))}
                  className="flex w-full cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-left text-inherit disabled:cursor-default"
                >
                  <RightOutlined
                    aria-hidden
                    className={`text-xs transition-transform ${open ? "rotate-90" : ""}`}
                  />
                  {group.app}
                  <span className="text-xs font-normal text-gray-500">
                    {chosenIn(whole)} of {whole.length}
                  </span>
                </button>
              </h3>
              <Button
                type="link"
                size="small"
                disabled={bulk.ids.length === 0}
                onClick={() => set(bulk.ids, !bulk.all)}
              >
                {bulk.all ? "Clear" : "Select all"}
              </Button>
            </header>
            {(open ? group.features : []).map((feature) => {
              const row = stateOf(feature.permissions);
              return (
                <div
                  key={feature.name}
                  className="grid gap-x-4 gap-y-1 border-0 border-t border-solid border-gray-100 px-3 py-2 hover:bg-gray-50 sm:grid-cols-[12rem_1fr]"
                >
                  {feature.permissions.length > 1 ? (
                    <Checkbox
                      className="self-start font-medium"
                      checked={row.all}
                      indeterminate={
                        !row.all && chosenIn(feature.permissions) > 0
                      }
                      disabled={row.ids.length === 0}
                      onChange={(event) => set(row.ids, event.target.checked)}
                    >
                      {feature.name}
                    </Checkbox>
                  ) : (
                    // Lines up with the names that have a checkbox.
                    <span className="pl-6 text-sm font-medium">
                      {feature.name}
                    </span>
                  )}
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    {feature.permissions.map((p) => (
                      <Checkbox
                        key={p.id}
                        checked={chosen.has(p.id)}
                        disabled={!held.includes(p.code)}
                        onChange={(event) => set([p.id], event.target.checked)}
                      >
                        {wordsOf(p.action)}
                      </Checkbox>
                    ))}
                  </div>
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
