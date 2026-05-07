"use client"

import type { ColumnDef } from "@tanstack/react-table"

import type { OrgPolicy, RuleKey, RulePolicy } from "@workspace/types"

import { DataTable } from "../components/data-table"
import { SeverityBadge } from "../components/ui-blocks"

type PolicyRow = {
  ruleKey: RuleKey
  policy: RulePolicy
}

const columns: ColumnDef<PolicyRow>[] = [
  {
    accessorKey: "ruleKey",
    header: "Rule",
    cell: ({ row }) => (
      <span className="font-medium">{row.original.ruleKey}</span>
    ),
  },
  {
    accessorKey: "policy.severity",
    header: "Severity",
    cell: ({ row }) => (
      <SeverityBadge severity={row.original.policy.severity} />
    ),
  },
  {
    accessorKey: "policy.mode",
    header: "Mode",
    cell: ({ row }) => row.original.policy.mode,
  },
  {
    accessorKey: "policy.autofixEnabled",
    header: "Fix",
    cell: ({ row }) =>
      row.original.policy.autofixEnabled ? "auto-fix" : "manual",
  },
]

export function PoliciesTable({ policy }: { policy: OrgPolicy }) {
  const data = Object.entries(policy.rules).map(([ruleKey, rulePolicy]) => ({
    ruleKey: ruleKey as RuleKey,
    policy: rulePolicy,
  }))

  return (
    <DataTable
      columns={columns}
      data={data}
      emptyMessage="No policy rules found."
    />
  )
}
