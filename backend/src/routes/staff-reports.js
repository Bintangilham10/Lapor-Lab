import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../config/database.js';
import { requireStaff, staffRoles } from '../middleware/staff-session.js';
import { downloadReportFile } from '../services/report-files.js';
import { conversationColumns } from '../services/report-conversation.js';

const router = Router();
const uuid = z.uuid();
const statuses = ['received', 'under_review', 'needs_information', 'in_progress', 'resolved', 'closed_without_action'];
const pageSize = 25;
const queueQuery = z.object({
  status: z.enum(statuses).optional(),
  page: z.coerce.number().int().min(1).max(100000).default(1),
});
const reason = z.string().trim().min(1).max(1600).refine(value => !value.includes('\0'));
const actionInput = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('verify') }),
  z.strictObject({ action: z.literal('assign'), assigneeId: uuid }),
  z.strictObject({ action: z.literal('escalate'), assigneeId: uuid, reason }),
  z.strictObject({ action: z.literal('close'), reason }),
  z.strictObject({ action: z.literal('resolve'), reason }),
  z.strictObject({ action: z.literal('request-info'), text: reason }),
  z.strictObject({ action: z.literal('note'), text: reason }),
]);

const visibleReport = `route.role = $2
AND EXISTS (SELECT 1 FROM staff_accounts viewer WHERE viewer.id = $1 AND viewer.active AND viewer.role = route.role)
AND NOT EXISTS (
  SELECT 1 FROM report_staff_conflicts conflict WHERE conflict.report_id = r.id AND conflict.staff_id = $1
)`;
const reportColumns = `r.id, r.category, r.status, to_char(r.incident_date, 'YYYY-MM-DD') AS date,
  r.created_at AS "createdAt", assignee.id AS "assigneeId", assignee.username AS assignee`;
const reportScope = `FROM reports r
  JOIN report_staff_routes route ON route.report_id = r.id
  LEFT JOIN staff_accounts assignee ON assignee.id = r.assigned_staff_id AND assignee.role = route.role
    AND assignee.active AND NOT EXISTS (SELECT 1 FROM report_staff_conflicts conflict
      WHERE conflict.report_id = r.id AND conflict.staff_id = assignee.id)`;

function notFound(res) {
  return res.status(404).json({ message: 'Laporan atau lampiran tidak tersedia untuk akun ini.' });
}

async function accessibleReport(db, staff, id) {
  const { rows: [report] } = await db.query(`SELECT ${reportColumns}, r.reporter_kind AS "reporterKind",
    r.reporter_name AS "reporterName", r.reporter_class AS "reporterClass",
    r.reporter_assistant_code AS "reporterAssistantCode", r.incident_date_is_estimate AS approximate,
    r.incident_context AS location, r.chronology AS story, r.evidence_description AS explanation,
    r.closure_summary AS outcome
    ${reportScope} WHERE ${visibleReport} AND r.id = $3`,
  [staff.id, staff.role, id]);
  return report;
}

function allowedActions(report, staff) {
  if (report.status === 'received') return staff.role === 'inti' ? [] : ['verify'];
  if (report.status === 'under_review' && staff.role === 'admin') return ['request-info', 'note', 'assign', 'escalate', 'close'];
  if (report.status === 'under_review' && staff.role === 'pembina') return ['request-info', 'note', 'assign'];
  if (report.status === 'in_progress' && staff.role !== 'admin') {
    if (report.assigneeId === staff.id) return ['request-info', 'note', 'assign', 'resolve'];
    if (!report.assigneeId) return ['assign'];
  }
  if (report.status === 'needs_information' && (report.assigneeId === staff.id || (!report.assigneeId && staff.role !== 'inti'))) {
    return ['note'];
  }
  return [];
}

function assignmentRole(staff, action) {
  if (action === 'escalate') return 'pembina';
  return staff.role === 'admin' ? 'inti' : staff.role;
}

async function eligibleStaff(db, reportId, role) {
  const { rows } = await db.query(`SELECT a.id, a.username FROM staff_accounts a
    WHERE a.active AND a.role = $2 AND NOT EXISTS (SELECT 1 FROM report_staff_conflicts c
      WHERE c.report_id = $1 AND c.staff_id = a.id) ORDER BY a.username`, [reportId, role]);
  return rows;
}

router.use(requireStaff(...staffRoles));

router.get('/', async (req, res) => {
  const query = queueQuery.safeParse(req.query);
  if (!query.success) return res.status(400).json({ message: 'Filter atau halaman antrean tidak valid.' });
  const { page, status } = query.data;
  const { id, role } = req.staff;
  const { rows } = await pool.query(`SELECT ${reportColumns} ${reportScope}
    WHERE ${visibleReport} AND ($3::report_status IS NULL OR r.status = $3)
    ORDER BY r.created_at DESC, r.id DESC LIMIT $4 OFFSET $5`,
  [id, role, status || null, pageSize + 1, (page - 1) * pageSize]);
  res.json({ reports: rows.slice(0, pageSize), page, hasNext: rows.length > pageSize });
});

router.get('/:reportId', async (req, res) => {
  const result = uuid.safeParse(req.params.reportId);
  if (!result.success) return notFound(res);
  const report = await accessibleReport(pool, req.staff, result.data);
  if (!report) return notFound(res);
  const actions = allowedActions(report, req.staff);
  const [parties, files, history, activity, assignees, escalationAssignees, conversation, notes] = await Promise.all([
    pool.query('SELECT kind, identification, identity_unknown AS unknown FROM report_parties WHERE report_id = $1 ORDER BY position', [report.id]),
    pool.query('SELECT id, original_filename AS filename, message_id AS "messageId" FROM report_attachments WHERE report_id = $1 ORDER BY created_at, id', [report.id]),
    pool.query('SELECT status, changed_at AS "changedAt" FROM report_status_history WHERE report_id = $1 ORDER BY id', [report.id]),
    pool.query(`SELECT a.action, a.reason, actor.username AS actor, assignee.username AS assignee, a.created_at AS "createdAt"
      FROM report_staff_actions a JOIN staff_accounts actor ON actor.id = a.actor_id
      LEFT JOIN staff_accounts assignee ON assignee.id = a.assignee_id WHERE a.report_id = $1 ORDER BY a.id`, [report.id]),
    actions.includes('assign') ? eligibleStaff(pool, report.id, assignmentRole(req.staff, 'assign')) : [],
    actions.includes('escalate') ? eligibleStaff(pool, report.id, 'pembina') : [],
    pool.query(`SELECT ${conversationColumns} FROM reports r WHERE r.id = $1`, [report.id]),
    pool.query(`SELECT n.body AS text, n.created_at AS "createdAt", a.username AS author
      FROM report_internal_notes n JOIN staff_accounts a ON a.id = n.staff_id
      WHERE n.report_id = $1 ORDER BY n.created_at, n.id`, [report.id]),
  ]);
  // A case routed to another role during the reads must not return its details.
  if (!await accessibleReport(pool, req.staff, report.id)) return notFound(res);
  res.json({ ...report, parties: parties.rows, files: files.rows, history: history.rows, activity: activity.rows,
    messages: conversation.rows[0]?.messages ?? [], pendingRequestId: conversation.rows[0]?.pendingRequestId ?? null,
    notes: notes.rows, actions, assignees, escalationAssignees });
});

router.get('/:reportId/attachments/:attachmentId', async (req, res, next) => {
  const reportId = uuid.safeParse(req.params.reportId);
  const attachmentId = uuid.safeParse(req.params.attachmentId);
  if (!reportId.success || !attachmentId.success) return notFound(res);
  const { rows: [file] } = await pool.query(`SELECT a.storage_key, a.original_filename, a.media_type ${reportScope}
    JOIN report_attachments a ON a.report_id = r.id WHERE ${visibleReport} AND r.id = $3 AND a.id = $4`,
  [req.staff.id, req.staff.role, reportId.data, attachmentId.data]);
  if (!file) return notFound(res);
  downloadReportFile(res, file, error => {
    if (!res.headersSent && error.status === 404) return notFound(res);
    next(error);
  });
});

async function applyAction(client, report, staff, input) {
  if (input.action === 'note') {
    await client.query('INSERT INTO report_internal_notes (report_id, staff_id, body) VALUES ($1, $2, $3)',
      [report.id, staff.id, input.text]);
    return true;
  }
  if (input.action === 'request-info') {
    await client.query(`INSERT INTO report_messages (report_id, staff_id, body, resume_status)
      VALUES ($1, $2, $3, $4)`, [report.id, staff.id, input.text, report.status]);
    await client.query("UPDATE reports SET status = 'needs_information' WHERE id = $1", [report.id]);
    return true;
  }
  if (input.action === 'verify') {
    await client.query("UPDATE reports SET status = 'under_review' WHERE id = $1", [report.id]);
  } else if (input.action === 'assign' || input.action === 'escalate') {
    const role = assignmentRole(staff, input.action);
    const candidates = await eligibleStaff(client, report.id, role);
    if (!candidates.some(person => person.id === input.assigneeId)) return false;
    await client.query(`UPDATE reports SET status = 'in_progress', handling_role = $2, assigned_staff_id = $3
      WHERE id = $1`, [report.id, role, input.assigneeId]);
  } else {
    const status = input.action === 'close' ? 'closed_without_action' : 'resolved';
    await client.query('UPDATE reports SET status = $2, closure_summary = $3 WHERE id = $1', [report.id, status, input.reason]);
  }
  await client.query(`INSERT INTO report_staff_actions (report_id, actor_id, action, assignee_id, reason)
    VALUES ($1, $2, $3, $4, $5)`, [report.id, staff.id, input.action, input.assigneeId || null, input.reason || null]);
  return true;
}

router.post('/:reportId/actions', async (req, res) => {
  if (!req.is('application/json')) return res.status(415).json({ message: 'Gunakan format JSON untuk permintaan ini.' });
  const reportId = uuid.safeParse(req.params.reportId);
  if (!reportId.success) return notFound(res);
  const input = actionInput.safeParse(req.body);
  if (!input.success) return res.status(400).json({ message: 'Periksa tindakan dan isi formulir.' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Lock the report before deciding access and status so concurrent actions see the new state.
    const { rowCount } = await client.query('SELECT id FROM reports WHERE id = $1 FOR UPDATE', [reportId.data]);
    const report = rowCount ? await accessibleReport(client, req.staff, reportId.data) : null;
    if (!report) {
      await client.query('ROLLBACK');
      return notFound(res);
    }
    if (!allowedActions(report, req.staff).includes(input.data.action) || !await applyAction(client, report, req.staff, input.data)) {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'Tindakan atau penanggung jawab tidak tersedia untuk laporan ini. Muat ulang detailnya.' });
    }
    await client.query('COMMIT');
    return res.status(204).end();
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
});

export { router as staffReportsRouter };
