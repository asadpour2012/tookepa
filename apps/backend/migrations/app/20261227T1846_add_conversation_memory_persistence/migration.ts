#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/09f27b256d80d8e031bff3f00081c3462503b8b34cdaaf8af7fb977a61eb8fe4/contract';
import startContract from '../../snapshots/09f27b256d80d8e031bff3f00081c3462503b8b34cdaaf8af7fb977a61eb8fe4/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/289c0c09b6ea6cfcddc2b95d3c1ac1781b0cf890ed67dd12c5628b65fd4c1dbc/contract';
import endContract from '../../snapshots/289c0c09b6ea6cfcddc2b95d3c1ac1781b0cf890ed67dd12c5628b65fd4c1dbc/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'AiConsentEvent',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('dataClass', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('decision', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('locale', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('policyVersion', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('providerId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('scope', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('source', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('task', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('userId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'AiConsentEvent_decision_check_8be105eb',
            sql`"decision" IN ('GRANTED', 'REVOKED', 'DENIED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'Conversation',
        columns: [
          col('activeDiscoverySpecialistId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('archivedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('locale', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('ownerId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('specialistId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('ACTIVE'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('version', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'Conversation_status_check_04b9773a',
            sql`"status" IN ('ACTIVE', 'PAUSED', 'CLOSED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'ConversationMessage',
        columns: [
          col('attachmentsCiphertext', 'text', {
            notNull: true,
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('contentCiphertext', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('conversationId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('deletedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('encryptionKeyVersion', 'text', {
            notNull: true,
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('locale', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('role', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sequence', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'ConversationMessage_role_check_e8086ca8',
            sql`"role" IN ('USER', 'ASSISTANT')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'ConversationOutbox',
        columns: [
          col('attempts', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('availableAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('commandId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('conversationId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('eventType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('payload', 'json', {
            notNull: true,
            default: lit({}),
            codecRef: { codecId: 'pg/json@1' },
          }),
          col('processedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('PENDING'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'ConversationOutbox_status_check_48358bb5',
            sql`"status" IN ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'ConversationTurnReceipt',
        columns: [
          col('commandId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('conversationId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('encryptionKeyVersion', 'text', {
            notNull: true,
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('requestFingerprint', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('responseCiphertext', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'DiscoveryAnswer',
        columns: [
          col('actorId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('encryptionKeyVersion', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('questionId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('recordedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('respondentId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('revision', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('sessionId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sourceType', 'text', {
            notNull: true,
            default: lit('UNKNOWN'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('status', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('subjectId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('supersedesId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('validity', 'text', {
            notNull: true,
            default: lit('CURRENT'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('valueCiphertext', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'DiscoveryAnswer_sourceType_check_5b68fccf',
            sql`"sourceType" IN ('SELF_REPORTED', 'PROXY_REPORTED', 'OBSERVED', 'ASSESSED', 'AI_HYPOTHESIS', 'UNKNOWN')`,
          ),
          checkExpression(
            'DiscoveryAnswer_status_check_12e796b9',
            sql`"status" IN ('ANSWERED', 'SKIPPED', 'UNKNOWN', 'OMITTED', 'NEEDS_CLARIFICATION')`,
          ),
          checkExpression(
            'DiscoveryAnswer_validity_check_6e594f26',
            sql`"validity" IN ('CURRENT', 'SUPERSEDED', 'REVIEW_REQUIRED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'DiscoveryCommandReceipt',
        columns: [
          col('commandId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('encryptionKeyVersion', 'text', {
            notNull: true,
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('requestFingerprint', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('responseCiphertext', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sessionId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'DiscoverySession',
        columns: [
          col('aggregateCiphertext', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('clarificationCount', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('completedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('conversationId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('encryptionKeyVersion', 'text', {
            notNull: true,
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('locale', 'text', {
            notNull: true,
            default: lit('fa'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('respondentId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('stage', 'text', {
            notNull: true,
            default: lit('S0'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('ACTIVE'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('subjectId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('summaryReview', 'text', {
            notNull: true,
            default: lit('PENDING'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('version', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'DiscoverySession_stage_check_20dbd4ad',
            sql`"stage" IN ('S0', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8')`,
          ),
          checkExpression(
            'DiscoverySession_status_check_2c9872c2',
            sql`"status" IN ('ACTIVE', 'PAUSED', 'CANCELLED', 'COMPLETED')`,
          ),
          checkExpression(
            'DiscoverySession_summaryReview_check_75cf6d17',
            sql`"summaryReview" IN ('PENDING', 'CONFIRMED', 'REJECTED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'ExpertKnowledgeChunk',
        columns: [
          col('contentHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('documentId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('encryptedContent', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('encryptionKeyVersion', 'text', {
            notNull: true,
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('metadata', 'json', {
            notNull: true,
            default: lit({}),
            codecRef: { codecId: 'pg/json@1' },
          }),
          col('ordinal', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('sourceLocator', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('tokenCount', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'ExpertKnowledgeDocument',
        columns: [
          col('approvedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('approvedById', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('contentHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdById', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('language', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('license', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('minimumRole', 'text', {
            notNull: true,
            default: lit('STUDENT'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('revokedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('revokedById', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('sourceAccessedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('sourceKey', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sourceTitle', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sourceType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sourceUri', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('sourceVersion', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('specialistId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('DRAFT'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('summary', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('validFrom', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('validUntil', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('version', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'ExpertKnowledgeDocument_minimumRole_check_9f7d94b5',
            sql`"minimumRole" IN ('STUDENT', 'PARENT', 'SCHOOL', 'ADMIN')`,
          ),
          checkExpression(
            'ExpertKnowledgeDocument_sourceType_check_a123df82',
            sql`"sourceType" IN ('INTERNAL_CONTENT', 'LICENSED_DOCUMENT', 'OFFICIAL_WEB_SOURCE', 'CURATED_REFERENCE')`,
          ),
          checkExpression(
            'ExpertKnowledgeDocument_status_check_adffa127',
            sql`"status" IN ('DRAFT', 'ACTIVE', 'REVOKED', 'ARCHIVED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'MemoryEvidence',
        columns: [
          col('conversationMessageId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('memoryItemId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('provenance', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sourceTimestamp', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'UserMemoryItem',
        columns: [
          col('category', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('confidence', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('confirmedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('deletedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('encryptedContent', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('encryptionKeyVersion', 'text', {
            notNull: true,
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('expiresAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sensitivity', 'text', {
            notNull: true,
            default: lit('MEDIUM'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('CANDIDATE'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'UserMemoryItem_sensitivity_check_a4e8093b',
            sql`"sensitivity" IN ('LOW', 'MEDIUM', 'HIGH', 'RESTRICTED')`,
          ),
          checkExpression(
            'UserMemoryItem_status_check_b110eee4',
            sql`"status" IN ('CANDIDATE', 'CONFIRMED', 'REJECTED', 'DELETED', 'EXPIRED')`,
          ),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ConversationMessage',
        constraint: 'ConversationMessage_conversationId_sequence_key',
        columns: ['conversationId', 'sequence'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ConversationOutbox',
        constraint: 'ConversationOutbox_conversationId_commandId_eventType_key',
        columns: ['conversationId', 'commandId', 'eventType'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ConversationTurnReceipt',
        constraint: 'ConversationTurnReceipt_conversationId_commandId_key',
        columns: ['conversationId', 'commandId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'DiscoveryCommandReceipt',
        constraint: 'DiscoveryCommandReceipt_sessionId_commandId_key',
        columns: ['sessionId', 'commandId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'DiscoverySession',
        constraint: 'DiscoverySession_conversationId_key',
        columns: ['conversationId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ExpertKnowledgeChunk',
        constraint: 'ExpertKnowledgeChunk_documentId_ordinal_key',
        columns: ['documentId', 'ordinal'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ExpertKnowledgeDocument',
        constraint: 'ExpertKnowledgeDocument_sourceKey_version_key',
        columns: ['sourceKey', 'version'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AiConsentEvent',
        index: 'AiConsentEvent_userId_createdAt_idx_f726f04a',
        columns: ['userId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AiConsentEvent',
        index: 'AiConsentEvent_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AiConsentEvent',
        index: 'AiConsentEvent_userId_scope_task_createdAt_idx_f50b746a',
        columns: ['userId', 'scope', 'task', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Conversation',
        index: 'Conversation_ownerId_idx_e2d0c1ef',
        columns: ['ownerId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Conversation',
        index: 'Conversation_ownerId_status_updatedAt_idx_bfe8e990',
        columns: ['ownerId', 'status', 'updatedAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Conversation',
        index: 'Conversation_ownerId_updatedAt_idx_f0929af1',
        columns: ['ownerId', 'updatedAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ConversationMessage',
        index: 'ConversationMessage_conversationId_createdAt_idx_44d4ac61',
        columns: ['conversationId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ConversationMessage',
        index: 'ConversationMessage_conversationId_idx_669215a6',
        columns: ['conversationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ConversationOutbox',
        index: 'ConversationOutbox_conversationId_createdAt_idx_44d4ac61',
        columns: ['conversationId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ConversationOutbox',
        index: 'ConversationOutbox_conversationId_idx_669215a6',
        columns: ['conversationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ConversationOutbox',
        index: 'ConversationOutbox_status_availableAt_idx_98697328',
        columns: ['status', 'availableAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ConversationTurnReceipt',
        index: 'ConversationTurnReceipt_conversationId_createdAt_idx_44d4ac61',
        columns: ['conversationId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ConversationTurnReceipt',
        index: 'ConversationTurnReceipt_conversationId_idx_669215a6',
        columns: ['conversationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DiscoveryAnswer',
        index: 'DiscoveryAnswer_actorId_idx_a58f6b4b',
        columns: ['actorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DiscoveryAnswer',
        index: 'DiscoveryAnswer_respondentId_idx_fb43deb0',
        columns: ['respondentId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DiscoveryAnswer',
        index: 'DiscoveryAnswer_respondentId_recordedAt_idx_600df29f',
        columns: ['respondentId', 'recordedAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DiscoveryAnswer',
        index: 'DiscoveryAnswer_sessionId_idx_29f415d4',
        columns: ['sessionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DiscoveryAnswer',
        index: 'DiscoveryAnswer_sessionId_questionId_validity_idx_b946b4fb',
        columns: ['sessionId', 'questionId', 'validity'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DiscoveryAnswer',
        index: 'DiscoveryAnswer_subjectId_idx_84df2a1d',
        columns: ['subjectId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DiscoveryAnswer',
        index: 'DiscoveryAnswer_subjectId_recordedAt_idx_b5176ecd',
        columns: ['subjectId', 'recordedAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DiscoveryAnswer',
        index: 'DiscoveryAnswer_supersedesId_idx_f09844c5',
        columns: ['supersedesId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DiscoveryCommandReceipt',
        index: 'DiscoveryCommandReceipt_sessionId_createdAt_idx_9c04f880',
        columns: ['sessionId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DiscoveryCommandReceipt',
        index: 'DiscoveryCommandReceipt_sessionId_idx_29f415d4',
        columns: ['sessionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DiscoverySession',
        index: 'DiscoverySession_respondentId_idx_fb43deb0',
        columns: ['respondentId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DiscoverySession',
        index: 'DiscoverySession_respondentId_updatedAt_idx_6fa1516e',
        columns: ['respondentId', 'updatedAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DiscoverySession',
        index: 'DiscoverySession_status_updatedAt_idx_29f913bb',
        columns: ['status', 'updatedAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DiscoverySession',
        index: 'DiscoverySession_subjectId_idx_84df2a1d',
        columns: ['subjectId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DiscoverySession',
        index: 'DiscoverySession_subjectId_updatedAt_idx_bfaf71f7',
        columns: ['subjectId', 'updatedAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ExpertKnowledgeChunk',
        index: 'ExpertKnowledgeChunk_documentId_contentHash_idx_02dc377e',
        columns: ['documentId', 'contentHash'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ExpertKnowledgeChunk',
        index: 'ExpertKnowledgeChunk_documentId_idx_825ef746',
        columns: ['documentId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ExpertKnowledgeDocument',
        index: 'ExpertKnowledgeDocument_approvedById_idx_01ef8410',
        columns: ['approvedById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ExpertKnowledgeDocument',
        index: 'ExpertKnowledgeDocument_createdById_idx_8bf640ed',
        columns: ['createdById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ExpertKnowledgeDocument',
        index: 'ExpertKnowledgeDocument_createdById_status_idx_6f29b1b6',
        columns: ['createdById', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ExpertKnowledgeDocument',
        index: 'ExpertKnowledgeDocument_revokedById_idx_ab374353',
        columns: ['revokedById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ExpertKnowledgeDocument',
        index: 'ExpertKnowledgeDocument_status_specialistId_idx_13073b77',
        columns: ['status', 'specialistId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ExpertKnowledgeDocument',
        index: 'ExpertKnowledgeDocument_validFrom_validUntil_idx_377b4d1d',
        columns: ['validFrom', 'validUntil'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MemoryEvidence',
        index: 'MemoryEvidence_conversationMessageId_idx_2454d0cc',
        columns: ['conversationMessageId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MemoryEvidence',
        index: 'MemoryEvidence_memoryItemId_createdAt_idx_b0118bcf',
        columns: ['memoryItemId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MemoryEvidence',
        index: 'MemoryEvidence_memoryItemId_idx_e7d0d8bb',
        columns: ['memoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'UserMemoryItem',
        index: 'UserMemoryItem_expiresAt_idx_6b6b8c10',
        columns: ['expiresAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'UserMemoryItem',
        index: 'UserMemoryItem_userId_category_updatedAt_idx_82ff513e',
        columns: ['userId', 'category', 'updatedAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'UserMemoryItem',
        index: 'UserMemoryItem_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'UserMemoryItem',
        index: 'UserMemoryItem_userId_status_updatedAt_idx_ed357f79',
        columns: ['userId', 'status', 'updatedAt'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AiConsentEvent',
        foreignKey: {
          name: 'AiConsentEvent_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Conversation',
        foreignKey: {
          name: 'Conversation_ownerId_fkey',
          columns: ['ownerId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ConversationMessage',
        foreignKey: {
          name: 'ConversationMessage_conversationId_fkey',
          columns: ['conversationId'],
          references: { schema: 'public', table: 'Conversation', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ConversationOutbox',
        foreignKey: {
          name: 'ConversationOutbox_conversationId_fkey',
          columns: ['conversationId'],
          references: { schema: 'public', table: 'Conversation', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ConversationTurnReceipt',
        foreignKey: {
          name: 'ConversationTurnReceipt_conversationId_fkey',
          columns: ['conversationId'],
          references: { schema: 'public', table: 'Conversation', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'DiscoveryAnswer',
        foreignKey: {
          name: 'DiscoveryAnswer_actorId_fkey',
          columns: ['actorId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'DiscoveryAnswer',
        foreignKey: {
          name: 'DiscoveryAnswer_respondentId_fkey',
          columns: ['respondentId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'DiscoveryAnswer',
        foreignKey: {
          name: 'DiscoveryAnswer_sessionId_fkey',
          columns: ['sessionId'],
          references: { schema: 'public', table: 'DiscoverySession', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'DiscoveryAnswer',
        foreignKey: {
          name: 'DiscoveryAnswer_subjectId_fkey',
          columns: ['subjectId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'DiscoveryAnswer',
        foreignKey: {
          name: 'DiscoveryAnswer_supersedesId_fkey',
          columns: ['supersedesId'],
          references: { schema: 'public', table: 'DiscoveryAnswer', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'DiscoveryCommandReceipt',
        foreignKey: {
          name: 'DiscoveryCommandReceipt_sessionId_fkey',
          columns: ['sessionId'],
          references: { schema: 'public', table: 'DiscoverySession', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'DiscoverySession',
        foreignKey: {
          name: 'DiscoverySession_respondentId_fkey',
          columns: ['respondentId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'DiscoverySession',
        foreignKey: {
          name: 'DiscoverySession_subjectId_fkey',
          columns: ['subjectId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'DiscoverySession',
        foreignKey: {
          name: 'DiscoverySession_conversationId_fkey',
          columns: ['conversationId'],
          references: { schema: 'public', table: 'Conversation', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ExpertKnowledgeChunk',
        foreignKey: {
          name: 'ExpertKnowledgeChunk_documentId_fkey',
          columns: ['documentId'],
          references: { schema: 'public', table: 'ExpertKnowledgeDocument', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ExpertKnowledgeDocument',
        foreignKey: {
          name: 'ExpertKnowledgeDocument_approvedById_fkey',
          columns: ['approvedById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ExpertKnowledgeDocument',
        foreignKey: {
          name: 'ExpertKnowledgeDocument_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ExpertKnowledgeDocument',
        foreignKey: {
          name: 'ExpertKnowledgeDocument_revokedById_fkey',
          columns: ['revokedById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'MemoryEvidence',
        foreignKey: {
          name: 'MemoryEvidence_conversationMessageId_fkey',
          columns: ['conversationMessageId'],
          references: { schema: 'public', table: 'ConversationMessage', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'MemoryEvidence',
        foreignKey: {
          name: 'MemoryEvidence_memoryItemId_fkey',
          columns: ['memoryItemId'],
          references: { schema: 'public', table: 'UserMemoryItem', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'UserMemoryItem',
        foreignKey: {
          name: 'UserMemoryItem_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
