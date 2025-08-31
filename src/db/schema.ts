import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';
import { relations, sql } from 'drizzle-orm';

// 模型表 - 声音模型管理
export const modelsTable = sqliteTable('models', {
  id: text().primaryKey().$default(() => crypto.randomUUID()),
  name: text().notNull(),
  description: text(),
  fishAudioId: text().notNull().unique(),
  status: text().default('pending').notNull(), // pending, processing, completed, failed
  type: text().default('tts').notNull(), // tts, asr
  visibility: text().default('private').notNull(), // private, public
  trainMode: text().default('fast').notNull(), // fast, standard
  enhanceAudioQuality: integer({ mode: 'boolean' }).default(true).notNull(),
  language: text(),
  tags: text(), // JSON array of tags as string
  authorId: text(),
  coverImagePath: text(), // Local path to cover image
  voiceFilesCount: integer().default(0).notNull(),
  createdAt: text().default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: text().default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// 语音文件表
export const voiceFilesTable = sqliteTable('voice_files', {
  id: text().primaryKey().$default(() => crypto.randomUUID()),
  modelId: text().notNull(),
  fileName: text().notNull(),
  filePath: text().notNull(), // Local file path
  text: text(), // Transcription text for the voice
  duration: real(), // Audio duration in seconds
  size: integer(), // File size in bytes
  mimeType: text(), // MIME type of the file
  createdAt: text().default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// TTS 请求表
export const ttsRequestsTable = sqliteTable('tts_requests', {
  id: text().primaryKey().$default(() => crypto.randomUUID()),
  modelId: text(),
  text: text().notNull(),
  format: text().default('mp3').notNull(), // mp3, wav, opus
  mp3Bitrate: integer().default(128).notNull(),
  status: text().default('pending').notNull(), // pending, processing, completed, failed
  outputPath: text(), // Path to generated audio file
  duration: real(), // Duration of generated audio
  normalize: integer({ mode: 'boolean' }).default(true).notNull(),
  latency: text().default('normal').notNull(), // normal, balanced
  temperature: real().default(0.7).notNull(),
  topP: real().default(0.7).notNull(),
  chunkLength: integer().default(200).notNull(),
  errorMessage: text(),
  createdAt: text().default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: text().default(sql`CURRENT_TIMESTAMP`).notNull(),
  completedAt: text(),
});

// 设置表
export const settingsTable = sqliteTable('settings', {
  id: text().primaryKey().$default(() => crypto.randomUUID()),
  apiKey: text().notNull(),
  isValid: integer({ mode: 'boolean' }).default(false).notNull(),
  lastValidatedAt: text(),
  createdAt: text().default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: text().default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// 文件上传表
export const fileUploadsTable = sqliteTable('file_uploads', {
  id: text().primaryKey().$default(() => crypto.randomUUID()),
  fileName: text().notNull(),
  originalName: text().notNull(),
  filePath: text().notNull(),
  size: integer().notNull(),
  mimeType: text().notNull(),
  purpose: text().default('voice').notNull(), // voice, cover, audio
  status: text().default('uploaded').notNull(), // uploaded, processing, completed, failed
  createdAt: text().default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: text().default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// 定义关系
export const modelsRelations = relations(modelsTable, ({ many }) => ({
  voiceFiles: many(voiceFilesTable),
  ttsRequests: many(ttsRequestsTable),
}));

export const voiceFilesRelations = relations(voiceFilesTable, ({ one }) => ({
  model: one(modelsTable, {
    fields: [voiceFilesTable.modelId],
    references: [modelsTable.id],
  }),
}));

export const ttsRequestsRelations = relations(ttsRequestsTable, ({ one }) => ({
  model: one(modelsTable, {
    fields: [ttsRequestsTable.modelId],
    references: [modelsTable.id],
  }),
}));

// 导出类型推断
export type Model = typeof modelsTable.$inferSelect;
export type NewModel = typeof modelsTable.$inferInsert;

export type VoiceFile = typeof voiceFilesTable.$inferSelect;
export type NewVoiceFile = typeof voiceFilesTable.$inferInsert;

export type TTSRequest = typeof ttsRequestsTable.$inferSelect;
export type NewTTSRequest = typeof ttsRequestsTable.$inferInsert;

export type Settings = typeof settingsTable.$inferSelect;
export type NewSettings = typeof settingsTable.$inferInsert;

export type FileUpload = typeof fileUploadsTable.$inferSelect;
export type NewFileUpload = typeof fileUploadsTable.$inferInsert;