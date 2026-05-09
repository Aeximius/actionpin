"use client"

import { useEffect, useState, type ReactNode } from "react"

import {
  defaultOrgPolicy,
  type OrgPolicy,
  type PolicyMode,
  type RuleKey,
  type RulePolicy,
  type Severity,
} from "@workspace/types"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Switch } from "@workspace/ui/components/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

import { SeverityBadge } from "../components/ui-blocks"

type PolicyRow = {
  ruleKey: RuleKey
  policy: RulePolicy
  autofixSupported: boolean
}

const severityOptions: Severity[] = ["low", "medium", "high", "critical"]
const modeOptions: PolicyMode[] = ["advisory", "warning", "blocking"]

function buildPolicyRows(policy: OrgPolicy): PolicyRow[] {
  return Object.entries(policy.rules).map(([ruleKey, rulePolicy]) => ({
    ruleKey: ruleKey as RuleKey,
    policy: rulePolicy,
    autofixSupported: defaultOrgPolicy.rules[ruleKey as RuleKey].autofixEnabled,
  }))
}

function PolicyField({
  label,
  children,
  detail,
}: {
  label: string
  children: ReactNode
  detail?: string
}) {
  return (
    <div className="grid gap-2">
      <Label>{label}</Label>
      {children}
      {detail ? <p className="text-xs text-muted-foreground">{detail}</p> : null}
    </div>
  )
}

export function PoliciesTable({ policy }: { policy: OrgPolicy }) {
  const [policyState, setPolicyState] = useState(policy)
  const [selectedRow, setSelectedRow] = useState<PolicyRow | null>(null)
  const [draftPolicy, setDraftPolicy] = useState<RulePolicy | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [pageIndex, setPageIndex] = useState(0)
  const [pageSize, setPageSize] = useState(10)
  const rows = buildPolicyRows(policyState)
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize))
  const startIndex = pageIndex * pageSize
  const paginatedRows = rows.slice(startIndex, startIndex + pageSize)

  useEffect(() => {
    setPageIndex((currentPageIndex) => Math.min(currentPageIndex, pageCount - 1))
  }, [pageCount])

  function openPolicyEditor(row: PolicyRow) {
    setSelectedRow(row)
    setDraftPolicy(row.policy)
    setErrorMessage(null)
  }

  function closePolicyEditor() {
    setSelectedRow(null)
    setDraftPolicy(null)
    setErrorMessage(null)
  }

  function updateDraftPolicy(nextPolicy: Partial<RulePolicy>) {
    setDraftPolicy((currentPolicy) => {
      if (!currentPolicy) {
        return currentPolicy
      }

      return {
        ...currentPolicy,
        ...nextPolicy,
      }
    })
  }

  async function savePolicyRule() {
    if (!selectedRow || !draftPolicy) {
      return
    }

    setIsSaving(true)
    setErrorMessage(null)

    const nextRulePolicy = {
      ...draftPolicy,
      autofixEnabled: selectedRow.autofixSupported
        ? draftPolicy.autofixEnabled
        : false,
    }

    try {
      const response = await fetch(`/api/policies/rules/${selectedRow.ruleKey}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(nextRulePolicy),
      })

      if (!response.ok) {
        throw new Error("Policy update failed")
      }

      const payload = (await response.json()) as { policy: OrgPolicy }
      setPolicyState(payload.policy)
      closePolicyEditor()
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Policy update could not be saved."
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <>
      <div className="overflow-hidden rounded-md border bg-card text-card-foreground">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="h-12 px-4 text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                Configured rule
              </TableHead>
              <TableHead className="h-12 px-4 text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                Severity
              </TableHead>
              <TableHead className="h-12 px-4 text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                Mode
              </TableHead>
              <TableHead className="h-12 px-4 text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                Fix
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedRows.length > 0 ? (
              paginatedRows.map((row) => (
                <TableRow
                  key={row.ruleKey}
                  role="button"
                  tabIndex={0}
                  className="cursor-pointer text-sm hover:bg-muted/50"
                  onClick={() => openPolicyEditor(row)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault()
                      openPolicyEditor(row)
                    }
                  }}
                >
                  <TableCell className="px-4 py-3 font-medium">
                    {row.ruleKey}
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <SeverityBadge severity={row.policy.severity} />
                  </TableCell>
                  <TableCell className="px-4 py-3">{row.policy.mode}</TableCell>
                  <TableCell className="px-4 py-3">
                    {row.policy.autofixEnabled ? "auto-fix" : "manual"}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="h-24 text-center text-muted-foreground"
                >
                  No configured policy rules found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <div className="flex flex-col gap-3 border-t px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-muted-foreground">
            <span>Show</span>
            <Select
              onValueChange={(value) => {
                setPageSize(Number(value))
                setPageIndex(0)
              }}
              value={String(pageSize)}
            >
              <SelectTrigger className="h-8 w-[88px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {[10, 25, 50].map((option) => (
                    <SelectItem key={option} value={String(option)}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <span>of {rows.length}</span>
          </div>
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span className="text-muted-foreground">
              Page {pageIndex + 1} of {pageCount}
            </span>
            <div className="flex items-center gap-2">
              <Button
                disabled={pageIndex === 0}
                onClick={() => setPageIndex((currentPageIndex) => currentPageIndex - 1)}
                size="sm"
                type="button"
                variant="outline"
              >
                Previous
              </Button>
              <Button
                disabled={pageIndex >= pageCount - 1}
                onClick={() => setPageIndex((currentPageIndex) => currentPageIndex + 1)}
                size="sm"
                type="button"
                variant="outline"
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Dialog
        open={selectedRow !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            closePolicyEditor()
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedRow?.ruleKey}</DialogTitle>
            <DialogDescription>
              Configure how this rule is applied to future scans and pull
              request checks.
            </DialogDescription>
          </DialogHeader>

          {selectedRow && draftPolicy ? (
            <div className="grid gap-5">
              <div className="flex items-center justify-between rounded-md border p-3">
                <div>
                  <Label>Rule enabled</Label>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Disabled rules are ignored by policy enforcement.
                  </p>
                </div>
                <Switch
                  checked={draftPolicy.enabled}
                  onCheckedChange={(enabled) =>
                    updateDraftPolicy({ enabled })
                  }
                />
              </div>

              <PolicyField label="Severity">
                <Select
                  value={draftPolicy.severity}
                  onValueChange={(severity) =>
                    updateDraftPolicy({ severity: severity as Severity })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {severityOptions.map((severity) => (
                        <SelectItem key={severity} value={severity}>
                          {severity}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </PolicyField>

              <PolicyField
                label="Mode"
                detail="Blocking mode fails pull request checks when this rule is violated."
              >
                <Select
                  value={draftPolicy.mode}
                  onValueChange={(mode) =>
                    updateDraftPolicy({ mode: mode as PolicyMode })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {modeOptions.map((mode) => (
                        <SelectItem key={mode} value={mode}>
                          {mode}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </PolicyField>

              <div className="flex items-center justify-between rounded-md border p-3">
                <div>
                  <Label>Auto-fix enabled</Label>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {selectedRow.autofixSupported
                      ? "Allow action pin to include this rule in deterministic fix PRs."
                      : "This rule does not support deterministic auto-fix."}
                  </p>
                </div>
                <Switch
                  checked={
                    selectedRow.autofixSupported && draftPolicy.autofixEnabled
                  }
                  disabled={!selectedRow.autofixSupported}
                  onCheckedChange={(autofixEnabled) =>
                    updateDraftPolicy({ autofixEnabled })
                  }
                />
              </div>

              {errorMessage ? (
                <p className="text-sm text-destructive">{errorMessage}</p>
              ) : null}
            </div>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={closePolicyEditor}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isSaving}
              onClick={() => {
                void savePolicyRule()
              }}
            >
              {isSaving ? "Saving..." : "Save policy"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
