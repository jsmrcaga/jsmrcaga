const Crypto = require('node:crypto');

/**
 * @category Tools/Tasks/Models
 * @class
 * Represents a Task to be handled
 */
class Task {
	static DB = null;

	constructor({
		id,
		due_date,
		deadline,
		deleted_at,
		completed_at,
		parent_task_id,
		status,
		tags=[],
		description,
		name,
		links,
		data
	}) {
		// generating UUID by hand because sqlite does not do it
		this.id = id || Crypto.randomUUID();
		this.status = status;

		this.name = name;
		this.description = description;
		this.parent_task_id = parent_task_id;
		this.tags = tags;

		this.deleted_at = deleted_at ? new Date(deleted_at) : null;
		this.completed_at = completed_at ? new Date(completed_at) : null;

		this.due_date = due_date ? new Date(due_date) : null;
		this.deadline = deadline ? new Date(deadline) : null;

		this.links = links ?? [];
		this.data = data ?? {};
	}

	/**
	 * Initializes this model
	 */
	static init(db) {
		this.DB = db;
	}

	/**
	 * Serializes a partial task into values for the DB
	 * @param {Partial<Task>} task
	 * @returns {Object}
	 */
	static serialize(task) {
		const record = Object.entries({
			id: task.id,
			status: task.status,
			name: task.name ?? null,
			description: task.description ?? null,
			due_date: task.due_date?.toISOString() ?? null,
			deadline: task.deadline?.toISOString() ?? null,
			deleted_at: task.deleted_at?.toISOString() ?? null,
			completed_at: task.completed_at?.toISOString() ?? null,
			parent_task_id: task.parent_task_id ?? null,
			links: JSON.stringify(task.links || []),
			data: JSON.stringify(task.data || {}),
			tags: JSON.stringify(task.tags || [])
		}).filter(([key]) => {
			return Object.hasOwnProperty.call(task, key);
		});

		return Object.fromEntries(record);
	}

	/**
	 * Takes a Task object and serializes if for database insertion
	 * @param {Task} task
	 */
	static to_db(task) {
		return this.serialize(task);
	}

	/**
	 * Returns the values _in order_ without ID (for insert)
	 * @param {Task} task
	 * @returns {unknown[]}
	 */
	static to_value_list(task) {
		const {
			id,
			name,
			description,
			parent_task_id,
			status,
			due_date,
			deadline,
			deleted_at,
			completed_at,
			links,
			data,
			tags
		} = this.to_db(task);

		return [
			id,
			parent_task_id,
			due_date,
			deadline,
			deleted_at,
			completed_at,
			status,
			name,
			description,
			links,
			data,
			tags
		];
	}

	/**
	 * Inserts multiple Task objects
	 * @param {Task|Task[]} tasks
	 */
	static insert(tasks=[]) {
		if(tasks instanceof Task) {
			tasks = [tasks];
		}

		if(!tasks.length) {
			throw new Error('1 or more tasks required to insert');
		}

		const placeholder = `(?,?,?,?,?,?,?,?,?,?,?,?)`;

		const placeholders = tasks.map(() => placeholder).join(', ');
		const query = `
			INSERT INTO Tasks (
				id,
				parent_task_id,
				due_date,
				deadline,
				deleted_at,
				completed_at,
				status,
				name,
				description,
				links,
				data,
				tags
			) VALUES ${placeholders};
		`;

		const statement = this.DB.prepare(query);

		const values = tasks.map(t => this.to_value_list(t)).flat();
		return statement.run(...values);
	}

	/**
	 * Generates a Task object from the database
	 * @returns {Task}
	 */
	static from_db({ tags, links, data, ...rest }) {
		return new Task({
			tags: JSON.parse(tags),
			links: JSON.parse(links),
			data: JSON.parse(data),
			...rest
		});
	}

	/**
	 * Performs a filtered SELECT from the database.
	 * Defaults to selecting non deleted tasks
	 * @returns {Task[]}
	 */
	static filter({
		task_ids,
		include_deleted=false,
		include_if_has_parent=false,
		due_date_before,
		due_date_after,
		deadline_before,
		deadline_after,
		tags_in,
		status_in
	} = {}) {
		const status_in_placeholders = status_in?.map(() => '?').join(',') || '';
		const task_id_placeholders = task_ids?.map(() => '?').join(',') || '';
		const tags_in_placeholders = tags_in?.map(() => '?').join(',') || '';

		const statement = this.DB.prepare(`
			SELECT
				*
			FROM
				Tasks
			WHERE
				1=1
				${due_date_before ? 'AND (due_date <= $due_date_before OR due_date IS NULL)' : ''}
				${due_date_after ? 'AND (due_date >= $due_date_after OR due_date IS NULL)' : ''}
				${deadline_before ? 'AND (deadline <= $deadline_before OR deadline IS NULL)' : ''}
				${deadline_after ? 'AND (deadline >= $deadline_after OR deadline IS NULL)' : ''}
				${include_deleted ? '' : 'AND deleted_at IS NULL'}
				${include_if_has_parent ? '' : 'AND parent_task_id IS NULL'}
				${status_in ? `AND status IN (${status_in_placeholders})` : ''}
				${task_ids ? `AND id IN (${task_id_placeholders})` : ''}
				${tags_in ? `AND EXISTS (SELECT 1 FROM json_each(tags) WHERE value IN (${tags_in_placeholders}))` : ''}
			ORDER BY
				due_date ASC
		`);

		const positional_args = [];
		if(status_in) {
			positional_args.push(...status_in);
		}

		if(task_ids) {
			positional_args.push(...task_ids);
		}

		if(tags_in) {
			positional_args.push(...tags_in);
		}

		const named_args = Object.entries({
			$due_date_before: due_date_before,
			$due_date_after: due_date_after,
			$deadline_before: deadline_before,
			$deadline_after: deadline_after,
			// These are not named args because they simply change the query
			// include_deleted
			// include_if_has_parent
		}).reduce((agg, [key, value]) => {
			if(value === undefined) {
				return agg;
			}

			return {
				...agg,
				[key]: value
			};
		}, {});

		const tasks = statement.all(named_args, ...positional_args).map(row => {
			return this.from_db(row);
		});

		return tasks;
	}

	/**
	 * Gets all tasks
	 */
	static all() {
		return this.filter({
			include_if_has_parent: true
		});
	}

	/**
	 * Updates a single task in the database
	 * @param {string} id - The task id
	 * @param {Partial<Task>} partial_task
	 * @returns {{ changes: number }} - The number of rows updated
	 */
	static update(id, partial_task={}) {
		if(!id) {
			throw new Error('Cannot update task without id');
		}

		const fields = Object.entries(partial_task).reduce((agg, [key, value]) => {
			agg.placeholders.push(`${key} = $${key}`);
			agg.value_map[`$${key}`] = value;
			return agg;
		}, { placeholders: [], value_map: {} });

		const { placeholders, value_map } = fields;

		const statement = this.DB.prepare(`
			UPDATE
				Tasks
			SET
				${placeholders.join(', ')}
			WHERE
				id = $id
		`);

		return statement.run({
			id,
			...value_map
		});
	}

	/**
	 * Finds a task by id
	 */
	static get(id) {
		const [task=null] = this.filter({
			task_ids: [id],
			include_if_has_parent: true,
			include_deleted: true
		});
		return task;
	}

	/**
	 * Clears the table
	 */
	static truncate(){
		return this.DB.exec('DELETE FROM Tasks');
	}
}

module.exports = {
	Task
};
