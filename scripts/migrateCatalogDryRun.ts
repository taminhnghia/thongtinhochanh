/**
 * Safe DRY-RUN migration planner for legacy course records -> V5.0 hierarchy.
 * NEVER writes to production Firestore automatically.
 *
 * Usage:
 *   npx tsx scripts/migrateCatalogDryRun.ts
 */
import type { CourseProgram } from '../src/types/education';
import { INITIAL_COURSES } from '../src/data/educationData';
import { parseToUtcMs } from '../src/utils/catalogCounting';

export interface MigrationPlanEntry {
  legacyCourseId: string;
  proposedProgramId: string;
  proposedCohortId: string;
  proposedBranchId: string;
  proposedApprovalStatus: CourseProgram['approvalStatus'];
  proposedWindowConfirmed: boolean;
  openAtMs: number | null;
  closeAtMs: number | null;
  warnings: string[];
  action: 'keep_pending' | 'needs_window_verification' | 'ready_mapped';
}

export interface MigrationDryRunReport {
  generatedAtIso: string;
  dryRun: true;
  totalScanned: number;
  duplicateIds: string[];
  missingApprovalCount: number;
  missingOrUnconfirmedWindowCount: number;
  entries: MigrationPlanEntry[];
  rollbackInstructions: string[];
}

export function buildCatalogMigrationDryRun(
  courses: CourseProgram[],
  nowIso: string = new Date().toISOString()
): MigrationDryRunReport {
  const seen = new Set<string>();
  const duplicateIds: string[] = [];
  const entries: MigrationPlanEntry[] = [];
  let missingApprovalCount = 0;
  let missingOrUnconfirmedWindowCount = 0;

  for (const c of courses) {
    if (seen.has(c.id)) {
      duplicateIds.push(c.id);
      continue;
    }
    seen.add(c.id);

    const warnings: string[] = [];
    const proposedProgramId = c.programId || c.id;
    const proposedCohortId = c.cohortId || `${c.id}-c1`;
    const proposedBranchId = c.branchId || `br-${c.institutionId}`;

    // Never auto-approve missing approvalStatus
    const proposedApprovalStatus = c.approvalStatus || 'pending';
    if (!c.approvalStatus) {
      missingApprovalCount += 1;
      warnings.push('missing_approval_status_defaulted_to_pending');
    }

    const openAtMs = parseToUtcMs(c.openAt, 'start');
    const closeAtMs = parseToUtcMs(c.closeAt, 'end');
    const hasValidWindow =
      (c.isContinuous === true && c.windowConfirmed === true) ||
      (c.windowConfirmed !== false && openAtMs !== null && closeAtMs !== null && closeAtMs > openAtMs);

    if (!hasValidWindow) {
      missingOrUnconfirmedWindowCount += 1;
      warnings.push('window_unconfirmed_or_invalid');
    }

    const action: MigrationPlanEntry['action'] = !c.approvalStatus
      ? 'keep_pending'
      : !hasValidWindow
      ? 'needs_window_verification'
      : 'ready_mapped';

    entries.push({
      legacyCourseId: c.id,
      proposedProgramId,
      proposedCohortId,
      proposedBranchId,
      proposedApprovalStatus,
      proposedWindowConfirmed: Boolean(hasValidWindow),
      openAtMs,
      closeAtMs,
      warnings,
      action,
    });
  }

  return {
    generatedAtIso: nowIso,
    dryRun: true,
    totalScanned: courses.length,
    duplicateIds,
    missingApprovalCount,
    missingOrUnconfirmedWindowCount,
    entries,
    rollbackInstructions: [
      '1. Lưu bản backup JSON đầy đủ của collection courses trước khi chạy backfill thực tế.',
      '2. Backfill chỉ ghi bổ sung (additive) các trường programId/cohortId/branchId/openAtMs/closeAtMs, KHÔNG xóa id cũ.',
      '3. Để hoàn tác, dùng FieldValue.delete() trên các trường mới hoặc khôi phục từ bản backup JSON theo đúng documentId.',
    ],
  };
}

// Run as CLI only when invoked directly
if (
  typeof process !== 'undefined' &&
  process.argv[1] &&
  process.argv[1].includes('migrateCatalogDryRun')
) {
  const report = buildCatalogMigrationDryRun(INITIAL_COURSES);
  console.log(
    JSON.stringify(
      {
        dryRun: report.dryRun,
        totalScanned: report.totalScanned,
        duplicateIds: report.duplicateIds,
        missingApprovalCount: report.missingApprovalCount,
        missingOrUnconfirmedWindowCount: report.missingOrUnconfirmedWindowCount,
        sample: report.entries.slice(0, 3),
        rollbackInstructions: report.rollbackInstructions,
      },
      null,
      2
    )
  );
}
