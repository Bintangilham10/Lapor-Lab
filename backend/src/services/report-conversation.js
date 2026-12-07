// Public conversation projections are reused by both views. Staff-only notes are queried separately.
export const conversationColumns = `
  (SELECT json_agg(json_build_object('id', m.id, 'author', CASE WHEN m.staff_id IS NULL THEN 'reporter' ELSE 'staff' END,
      'text', m.body, 'createdAt', m.created_at, 'replyTo', m.reply_to_id) ORDER BY m.created_at, m.id)
    FROM report_messages m WHERE m.report_id = r.id) AS messages,
  (SELECT m.id FROM report_messages m WHERE m.report_id = r.id AND m.staff_id IS NOT NULL
    AND r.status = 'needs_information'
    AND NOT EXISTS (SELECT 1 FROM report_messages reply WHERE reply.reply_to_id = m.id)
    ORDER BY m.created_at DESC, m.id DESC LIMIT 1) AS "pendingRequestId"`;
