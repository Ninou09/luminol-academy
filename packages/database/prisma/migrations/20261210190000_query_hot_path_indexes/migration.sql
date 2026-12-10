CREATE INDEX "Organization_name_id_idx" ON "Organization" ("name", "id");
CREATE INDEX "Organization_name_trgm_idx" ON "Organization" USING GIN ("name" gin_trgm_ops);
CREATE INDEX "OrgMembership_active_joined_idx" ON "OrganizationMembership" ("organizationId", "active", "joinedAt", "id");
CREATE INDEX "Course_published_title_id_idx" ON "Course" ("published", "title", "id");
CREATE INDEX "LearningRecord_courseId_lastActivityAt_idx" ON "LearningRecord" ("courseId", "lastActivityAt");
CREATE INDEX "Certificate_courseId_status_idx" ON "Certificate" ("courseId", "status");
CREATE INDEX "Notification_recipientId_channel_createdAt_idx" ON "Notification" ("recipientId", "channel", "createdAt");
CREATE INDEX "Enquiry_createdAt_idx" ON "Enquiry" ("createdAt");
CREATE INDEX "Enquiry_school_createdAt_idx" ON "Enquiry" ("school", "createdAt");
