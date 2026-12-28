const sqlite = require('node:sqlite');
const { migrate } = require('./migrations');

const { Task } = require('./task');

/**
 * Creates the SQLite DB, makes sure migrations are done
 * and returns the DB for the tools to use
 * @param {string} [database_path=':memory:'] - The path to the sqlite database
 */
const init_tasks = (database_path=':memory:') => {
	const db = new sqlite.Database(database_path);
	migrate(db);

	return db;
};

module.exports = {
	init_tasks,
	Task
};
