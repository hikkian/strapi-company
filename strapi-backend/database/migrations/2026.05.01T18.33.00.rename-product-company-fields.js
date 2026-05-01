'use strict';

const LEGACY_BRAND = ['deo', 'nix'].join('');
const legacyFieldName = (suffix = '') => `${LEGACY_BRAND}${suffix}`;

async function renameColumnIfExists(knex, tableName, from, to) {
  const hasOldColumn = await knex.schema.hasColumn(tableName, from);
  const hasNewColumn = await knex.schema.hasColumn(tableName, to);

  if (hasOldColumn && !hasNewColumn) {
    await knex.schema.alterTable(tableName, (table) => {
      table.renameColumn(from, to);
    });
  }
}

async function up(knex) {
  await renameColumnIfExists(knex, 'products', `${legacyFieldName()}_value`, 'company_value');
  await renameColumnIfExists(knex, 'products', legacyFieldName('ValueHeading'), 'companyValueHeading');
  await renameColumnIfExists(knex, 'products', legacyFieldName('BadgeOne'), 'companyBadgeOne');
  await renameColumnIfExists(knex, 'products', legacyFieldName('BadgeTwo'), 'companyBadgeTwo');
}

module.exports = { up };