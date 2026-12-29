import { boolean, index, pgTable, text, timestamp } from "drizzle-orm/pg-core"

// The four tables and the columns that Better Auth expects (ADR 0005). After a change here,
// "pnpm database:generate" writes the migration.

const moment = (name: string) => timestamp(name, { withTimezone: true })
const createdAt = moment("created_at").notNull().defaultNow()
const updatedAt = moment("updated_at").notNull().defaultNow()

export const users = pgTable("users", {
	id: text("id").primaryKey(),
	name: text("name").notNull(),
	email: text("email").notNull().unique(),
	emailVerified: boolean("email_verified").notNull().default(false),
	image: text("image"),
	createdAt,
	updatedAt,
})

const userId = text("user_id")
	.notNull()
	.references(() => users.id, { onDelete: "cascade" })

export const sessions = pgTable(
	"sessions",
	{
		id: text("id").primaryKey(),
		userId,
		token: text("token").notNull().unique(),
		expiresAt: moment("expires_at").notNull(),
		// Better Auth needs both columns, and they stay empty: they are personal data (SEC7).
		ipAddress: text("ip_address"),
		userAgent: text("user_agent"),
		createdAt,
		updatedAt,
	},
	(table) => [index().on(table.userId)],
)

// For Better Auth, an account is one way to sign in, linked to a User (glossary).
export const accounts = pgTable(
	"accounts",
	{
		id: text("id").primaryKey(),
		userId,
		accountId: text("account_id").notNull(),
		providerId: text("provider_id").notNull(),
		// The hash of the password, never the password (SEC4).
		password: text("password"),
		accessToken: text("access_token"),
		refreshToken: text("refresh_token"),
		idToken: text("id_token"),
		accessTokenExpiresAt: moment("access_token_expires_at"),
		refreshTokenExpiresAt: moment("refresh_token_expires_at"),
		scope: text("scope"),
		createdAt,
		updatedAt,
	},
	(table) => [index().on(table.userId)],
)

export const verifications = pgTable(
	"verifications",
	{
		id: text("id").primaryKey(),
		identifier: text("identifier").notNull(),
		value: text("value").notNull(),
		expiresAt: moment("expires_at").notNull(),
		createdAt,
		updatedAt,
	},
	(table) => [index().on(table.identifier)],
)
