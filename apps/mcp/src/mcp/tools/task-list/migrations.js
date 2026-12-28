/**
 * @param {sqlite.Database} db
 */
const migrate = (db) => {
	db.exec('PRAGMA foreign_keys=ON;');

	db.exec(`
		CREATE TABLE IF NOT EXISTS Tasks (
			id TEXT NOT NULL PRIMARY KEY,
			due_date TEXT DEFAULT NULL,
			deadline TEXT DEFAULT NULL,
			deleted_at TEXT DEFAULT NULL,
			completed_at TEXT DEFAULT NULL,
			parent_task_id TEXT DEFAULT NULL,
			status TEXT NOT NULL
				CHECK (status IN (
					'backlogged',
					'to-do',
					'in-progress',
					'done'
				))
				DEFAULT 'backlogged'
			,
			name TEXT,
			description TEXT DEFAULT NULL,
			links TEXT DEFAULT '[]',
			data BLOB DEFAULT '{}',
			tags TEXT DEFAULT '[]',

			FOREIGN KEY (parent_task_id) REFERENCES Tasks(id) ON DELETE CASCADE
		);
	`);

	db.exec(`
		CREATE TRIGGER IF NOT EXISTS
			tasks_update_completed_at_on_done
		AFTER UPDATE OF status ON Tasks
		FOR EACH ROW WHEN
			NEW.status='done' AND (OLD.status IS NULL OR OLD.status <> 'done')
		BEGIN
			UPDATE
				Tasks
			SET
				completed_at=strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			WHERE
				id = NEW.id;
		END;
	`)
};


module.exports = {
	migrate
};
