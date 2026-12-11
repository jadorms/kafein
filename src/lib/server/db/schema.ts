import { sqliteTable, text, real, blob, integer } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	username: text('username').notNull().unique(),
	password: text('password').notNull(),
	securityQuestion: text('securityQuestion'),
	securityAnswerHash: text('securityAnswerHash'),
	totpSecret: text('totpSecret').notNull(),
	role: text('role').notNull().default('user'),
	sessionExpiresAt: integer('sessionExpiresAt', { mode: 'timestamp' }),
	sessionToken: text('sessionToken'),
	createdAt: text('createdAt')
		.notNull()
		.$defaultFn(() => new Date().toISOString())
});

// Uploaded SCG photos are kept as data URLs so the image database works
// without an external object store.
export const images = sqliteTable('images', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	userId: text('userId')
		.notNull()
		.references(() => users.id, { onDelete: 'cascade' }),
	mimeType: text('mimeType').notNull(),
	data: text('data').notNull(),
	// Admin-managed dataset metadata for CV training samples.
	datasetLabel: text('datasetLabel'),
	datasetSplit: text('datasetSplit'),
	createdAt: text('createdAt')
		.notNull()
		.$defaultFn(() => new Date().toISOString())
});

export const recommendations = sqliteTable('recommendations', {
	id: text('id').primaryKey(),
	userId: text('userId')
		.notNull()
		.references(() => users.id, { onDelete: 'cascade' }),
	imageId: text('imageId').references(() => images.id, { onDelete: 'set null' }),
	batch: text('batch').notNull(),
	note: text('note'),
	topTitle: text('topTitle'),
	topScore: integer('topScore'),
	topLevel: text('topLevel'),
	formJson: text('formJson').notNull(),
	resultsJson: text('resultsJson').notNull(),
	topRuleId: text('topRuleId'),
	matchedRulesJson: text('matchedRulesJson'),
	classification: text('classification'),
	classificationConfidence: real('classificationConfidence'),
	classificationSource: text('classificationSource'),
	createdAt: text('createdAt')
		.notNull()
		.$defaultFn(() => new Date().toISOString())
});

export const sensorData = sqliteTable('sensor_data', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  session_id: text('session_id'),
  timestamp_unix: blob('timestamp_unix', {
    mode: 'bigint'
  }).notNull(),
  temperature_c: real('temperature_c').notNull(),
  rel_humidity: real('rel_humidity').notNull(),
  abs_humidity: real('abs_humidity').notNull(),
  abs_humidity_rate_min: real('abs_humidity_rate_min').notNull(),
  weight: real('weight').notNull(),
  weight_rate_min: real('weight_rate_min').notNull(),
})
