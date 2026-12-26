const mongoose = require('mongoose');

// Append-only audit trail for sensitive admin/employee actions.
const auditLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    actorRole: { type: String, maxlength: 20 },
    action: { type: String, required: true, trim: true, maxlength: 120 }, // e.g. employee.approve, document.reject
    targetType: { type: String, trim: true, maxlength: 60 }, // employee | document | media | verification
    targetId: { type: mongoose.Schema.Types.ObjectId },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
    ip: { type: String, maxlength: 60 },
  },
  { timestamps: true },
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ targetType: 1, targetId: 1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
