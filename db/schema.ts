import { sqliteTable, integer, text, primaryKey, uniqueIndex } from "drizzle-orm/sqlite-core";

export const households = sqliteTable('households', {
 id: text('id').primaryKey(),
 version: integer('version').notNull(),
 changeId: text('change_id').notNull(),
 data: text('data').notNull()
});
export const members = sqliteTable('members', {
 account: text('account').notNull(),
 home: text('home').notNull().references(()=>households.id,{onDelete:"cascade"}),
 slot: text('slot').notNull()
}, m=>[primaryKey({columns:[m.account,m.home]}), uniqueIndex('unique_slot').on(m.home,m.slot)]);
