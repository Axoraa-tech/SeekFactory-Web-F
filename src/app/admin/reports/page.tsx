"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Ban, Check, Clock, ExternalLink, Loader2, Trash2 } from "lucide-react";
import {
  adminData, type AdminReportDecision, type AdminReportRow, type ReportReason, type ReportStatus, type ReportTargetType,
} from "@/shared/api/admin-api";
import {
  DataTable, FilterChips, Modal, PageHeader, Pagination, Pill, SearchInput,
  formatDate, useAdminList, useDebounced, useToast, type Column,
} from "@/features/admin/ui";

const PAGE_SIZE = 20;

const STATUS_META: Record<ReportStatus, { label: string; tone: "amber" | "green" | "slate" }> = {
  OPEN: { label: "Open", tone: "amber" },
  RESOLVED: { label: "Resolved", tone: "green" },
  DISMISSED: { label: "Dismissed", tone: "slate" },
};

const TYPE_LABEL: Record<ReportTargetType, string> = {
  SEEK: "Seek",
  PRODUCT: "Product",
  COMMENT: "Comment",
  MESSAGE: "Message",
  MANUFACTURER: "Manufacturer",
  USER: "User",
};

const REASON_LABEL: Record<ReportReason, string> = {
  SPAM: "Spam",
  SCAM: "Scam or fraud",
  OFFENSIVE: "Offensive or abusive",
  INAPPROPRIATE: "Inappropriate",
  IP: "Intellectual property",
  OTHER: "Other",
};

/** Accounts are suspended on their own admin screens; reports about them remove no content. */
const ACCOUNT_TARGETS: ReportTargetType[] = ["USER", "MANUFACTURER"];

type TypeFilter = "" | ReportTargetType;

/**
 * Reports of objectionable content and accounts from buyers and manufacturers. Apple and Google
 * expect the platform to act on them, so open reports should be reviewed within 24 hours.
 */
export default function AdminReportsPage() {
  const toast = useToast();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<ReportStatus | "ALL">("OPEN");
  const [type, setType] = useState<TypeFilter>("");
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<AdminReportRow | null>(null);
  const query = useDebounced(q);

  const { data, error, loading, reload } = useAdminList(adminData.reports, {
    q: query, status, type, page, size: PAGE_SIZE,
  }, { refreshMs: 30_000 });

  const columns: Column<AdminReportRow>[] = [
    { key: "type", header: "Type", cell: (r) => <Pill tone="blue">{TYPE_LABEL[r.targetType] ?? r.targetType}</Pill> },
    {
      key: "preview",
      header: "Reported content",
      cell: (r) => (
        <div className="min-w-[220px] max-w-[320px]">
          <p className={`truncate ${r.targetAvailable ? "text-slate-900" : "text-slate-400 line-through"}`}>
            {r.targetPreview || "—"}
          </p>
          {!r.targetAvailable && <p className="text-xs text-slate-400">No longer available</p>}
        </div>
      ),
    },
    {
      key: "reason",
      header: "Reason",
      cell: (r) => (
        <div className="min-w-[140px] max-w-[240px]">
          <p className="font-medium text-slate-900">{REASON_LABEL[r.reason] ?? r.reason}</p>
          {r.details && <p className="truncate text-xs text-slate-500" title={r.details}>{r.details}</p>}
        </div>
      ),
    },
    {
      key: "reporter",
      header: "Reporter",
      cell: (r) => (
        <div className="min-w-[140px]">
          <p className="truncate text-slate-900">{r.reporterName || "—"}</p>
          {r.reporterEmail && <p className="truncate text-xs text-slate-500">{r.reporterEmail}</p>}
        </div>
      ),
    },
    { key: "reported", header: "Reported user", cell: (r) => <span className="text-slate-900">{r.reportedUserName || "—"}</span> },
    { key: "created", header: "Reported", cell: (r) => <span className="whitespace-nowrap text-slate-500">{formatDate(r.createdAt)}</span> },
    { key: "status", header: "Status", cell: (r) => <StatusPill report={r} /> },
  ];

  const reset = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setPage(0); };
  const counts = data?.counts;
  // The backend may send the total under ALL or all_count; fall back to the sum of the statuses
  const chipCounts = counts && {
    ...counts,
    ALL: counts.ALL ?? counts.all_count ?? (counts.OPEN ?? 0) + (counts.RESOLVED ?? 0) + (counts.DISMISSED ?? 0),
  };
  const openCount = counts?.OPEN ?? 0;

  return (
    <div>
      <PageHeader
        title="Reports"
        subtitle="Content and accounts that users reported. Remove what breaks the rules, or dismiss reports that don't."
        actions={openCount > 0 ? <Pill tone="amber">{openCount} open</Pill> : undefined}
      />
      <p className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
        <Clock className="mt-0.5 h-4 w-4 shrink-0" />
        The App Store and Google Play require us to act on reports of objectionable content within 24 hours. Review open reports at least once a day.
      </p>
      <div className="mb-4 flex flex-col gap-3">
        <SearchInput value={q} onChange={reset(setQ)} placeholder="Search content, reporter or reported user" />
        <FilterChips
          value={status}
          onChange={reset(setStatus)}
          counts={chipCounts}
          options={[
            { value: "OPEN", label: "Open", countKey: "OPEN" },
            { value: "RESOLVED", label: "Resolved", countKey: "RESOLVED" },
            { value: "DISMISSED", label: "Dismissed", countKey: "DISMISSED" },
            { value: "ALL", label: "All", countKey: "ALL" },
          ]}
        />
        <FilterChips
          value={type}
          onChange={reset(setType)}
          options={[
            { value: "", label: "All types" },
            ...(Object.keys(TYPE_LABEL) as ReportTargetType[]).map((t) => ({ value: t, label: TYPE_LABEL[t] })),
          ]}
        />
      </div>
      <DataTable
        columns={columns}
        rows={data?.items}
        rowKey={(r) => r.id}
        loading={loading}
        error={error}
        onRetry={reload}
        empty="No reports match these filters"
        onRowClick={setOpen}
      />
      {data && <Pagination page={page} size={PAGE_SIZE} total={data.total} onPage={setPage} />}

      <ReportDrawer
        report={open}
        onClose={() => setOpen(null)}
        onDecided={(message) => { toast("success", message); setOpen(null); reload(); }}
      />
    </div>
  );
}

function StatusPill({ report }: { report: AdminReportRow }) {
  const meta = STATUS_META[report.status] ?? STATUS_META.OPEN;
  return (
    <span className="flex flex-wrap items-center gap-1">
      <Pill tone={meta.tone}>{meta.label}</Pill>
      {report.action === "CONTENT_REMOVED" && <Pill tone="red">Removed</Pill>}
    </span>
  );
}

function ReportDrawer({ report, onClose, onDecided }: {
  report: AdminReportRow | null;
  onClose: () => void;
  onDecided: (message: string) => void;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [confirmingRemoval, setConfirmingRemoval] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    setConfirmingRemoval(false);
    setNote("");
  }, [report]);

  const decide = async (decision: AdminReportDecision, message: string) => {
    if (!report) return;
    setBusy(true);
    try {
      await adminData.decideReport(report.id, { ...decision, note: note.trim() || undefined });
      onDecided(message);
    } catch (err) {
      toast("error", (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const isAccount = report ? ACCOUNT_TARGETS.includes(report.targetType) : false;
  const canRemove = report ? !isAccount && report.targetAvailable : false;

  return (
    <Modal open={!!report} onClose={() => !busy && onClose()} title="Report" wide>
      {report && (
        <div className="space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm text-slate-500">{TYPE_LABEL[report.targetType] ?? report.targetType}</p>
              <p className="text-lg font-semibold text-slate-900 break-words">{report.targetPreview || "—"}</p>
              {!report.targetAvailable && <p className="text-xs text-slate-400">This content is no longer available</p>}
            </div>
            <StatusPill report={report} />
          </div>

          <dl className="grid grid-cols-2 gap-4 text-sm">
            <Detail label="Reason" value={REASON_LABEL[report.reason] ?? report.reason} />
            <Detail label="Reported" value={formatDate(report.createdAt)} />
            <div className="col-span-2"><Detail label="Details" value={report.details} /></div>
            <Detail label="Reporter" value={[report.reporterName, report.reporterEmail].filter(Boolean).join(" · ")} />
            <Detail label="Reported user" value={report.reportedUserName} />
            <Detail label="Target ID" value={report.targetId} />
            <Detail label="Reported user ID" value={report.reportedUserId} />
          </dl>

          {isAccount && report.status === "OPEN" && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
              Reports about an account don&apos;t remove content. To suspend this account, find{" "}
              <strong>{report.reportedUserName || report.targetPreview || "it"}</strong> on the{" "}
              <Link href="/admin/users" target="_blank" className="inline-flex items-center gap-0.5 font-medium text-brand-blue hover:underline">
                Users <ExternalLink className="h-3 w-3" />
              </Link>
              {report.targetType === "MANUFACTURER" && (
                <>
                  {" "}or{" "}
                  <Link href="/admin/manufacturers" target="_blank" className="inline-flex items-center gap-0.5 font-medium text-brand-blue hover:underline">
                    Manufacturers <ExternalLink className="h-3 w-3" />
                  </Link>
                </>
              )}{" "}
              page, then resolve this report.
            </div>
          )}

          {report.status !== "OPEN" ? (
            <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
              {STATUS_META[report.status]?.label ?? report.status} {formatDate(report.reviewedAt)}
              {report.reviewedBy && <> by {report.reviewedBy}</>}
              {report.action === "CONTENT_REMOVED" && <> · content removed</>}
              {report.adminNote && <> — “{report.adminNote}”</>}
            </div>
          ) : confirmingRemoval ? (
            <div className="space-y-3 border-t border-slate-100 pt-4">
              <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {removalWarning(report.targetType)} Other open reports on the same content are resolved too. This can&apos;t be undone here.
              </p>
              <div className="flex justify-end gap-2">
                <button onClick={() => setConfirmingRemoval(false)} disabled={busy} className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100">Back</button>
                <button
                  onClick={() => decide({ status: "RESOLVED", removeContent: true }, "Content removed and report resolved")}
                  disabled={busy}
                  className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}Yes, remove content
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3 border-t border-slate-100 pt-4">
              <label className="block">
                <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">Note (optional, for admins)</span>
                <input
                  value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
                  placeholder="e.g. Spam link removed, seller warned"
                />
              </label>
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  onClick={() => decide({ status: "DISMISSED" }, "Report dismissed")}
                  disabled={busy}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <Ban className="h-4 w-4" /> Dismiss
                </button>
                <button
                  onClick={() => decide({ status: "RESOLVED", removeContent: false }, "Report resolved")}
                  disabled={busy}
                  className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Resolve
                </button>
                {canRemove && (
                  <button
                    onClick={() => setConfirmingRemoval(true)}
                    disabled={busy}
                    className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" /> Remove content &amp; resolve
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

function removalWarning(type: ReportTargetType) {
  switch (type) {
    case "COMMENT": return "The comment and its replies will be deleted.";
    case "MESSAGE": return "The message will be deleted for everyone in the conversation.";
    case "SEEK": return "The seek will be unlisted and hidden from buyers.";
    case "PRODUCT": return "The product will be unlisted and hidden from buyers.";
    default: return "The content will be taken down.";
  }
}

function Detail({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5 break-words text-slate-900">{value || "—"}</dd>
    </div>
  );
}
