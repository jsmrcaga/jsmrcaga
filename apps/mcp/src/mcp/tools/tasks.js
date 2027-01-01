const { init_tasks, Task } = require('./task-list');
const { Tool, MCPMessageContent } = require('../../lib/mcp');

const MINIMAL_TASK_SCHEMA = {
	due_date: { type: 'string', format: 'UTCISODate' },
	deadline: { type: 'string', format: 'UTCISODate' },
	deleted_at: { type: 'string', format: 'UTCISODate' },
	completed_at: { type: 'string', format: 'UTCISODate' },
	parent_task_id: { type: 'string' },
	name: { type: 'string' },
	description: { type: 'string' },
	tags: { type: 'array', items: { type: 'string' } },
	data: { type: 'object' },
	links: { type: 'array', items: { type: 'string' } },
	status: {
		type: 'string',
		enum: ['backlogged', 'to-do', 'in-progress', 'done']
	}
};

/**
 * Adds tasks to the database in bulk.
 * @category Tools/Tasks
 * @class
 */
class AddTasks extends Tool {
	static NAME = 'jo/add-tasks';
	static DESCRIPTION = 'Allows adding tasks to Jo\'s task manager';

	static SCHEMA = {
		type: 'object',
		required: ['tasks'],
		properties: {
			tasks: {
				type: 'array',
				items: {
					type: 'object',
					required: ['name', 'status'],
					properties: {
						...MINIMAL_TASK_SCHEMA
					}
				}
			}
		}
	};

	/**
	 * @param {Logger} logger
	 */
	constructor(logger) {
		super();
		this.logger = logger;
	}

	run(params) {
		const { tasks: raw_tasks } = params;
		if(!raw_tasks.length) {
			return this.reply({
				content: [
					MCPMessageContent.text(
						`No tasks sent to insert. Nothing added`,
						{
							annotations: {
								audience: ['assistant']
							}
						}
					),
				]
			});
		}

		const tasks = raw_tasks.map(raw => {
			// prevent id poisoning :)
			const { id, ...rest } = raw;
			return new Task(rest);
		});

		const { changes } = Task.insert(tasks);

		const structured_content = {
			nb_inserted_tasks: changes
		};

		return this.reply({
			content: [
				MCPMessageContent.text(
					JSON.stringify(structured_content),
					{
						annotations: {
							audience: ['assistant']
						}
					}
				),
			],
			structured_content
		});
	}
}

/**
 * Allows updating multiple tasks in bulk
 * @category Tools/Tasks
 * @class
 */
class UpdateTasks extends Tool {
	static NAME = 'jo/update-tasks';
	static DESCRIPTION = 'Allows updating tasks to Jo\'s task manager';

	static SCHEMA = {
		type: 'object',
		required: ['tasks'],
		properties: {
			tasks: {
				type: 'array',
				items: {
					type: 'object',
					required: ['id'],
					properties: {
						id: { type: 'string' },
						...MINIMAL_TASK_SCHEMA
					}
				}
			}
		}
	};

	/**
	 * @param {Logger} logger
	 */
	constructor(logger) {
		super();
		this.logger = logger;
	}

	run(params) {
		const { tasks: raw_tasks } = params;

		let updates = 0;
		const not_updated = [];
		for(const task of raw_tasks) {
			// id is for update only, not for SET
			const { id, ...rest } = task;
			try {
				const { changes } = Task.update(id, Task.serialize(rest));
				updates += changes;

				if(changes === 0) {
					not_updated.push({ id, error_code: 'NO_CHANGES' });
				}
			} catch(e) {
				this.logger.log.error(e);
				not_updated.push({ id, error_code: 'ERROR', detail: e.message });
			}
		}

		const structured_content = {
			nb_updated_tasks: updates,
			failed_to_update: not_updated
		};

		return this.reply({
			content: [
				MCPMessageContent.text(
					JSON.stringify(structured_content),
					{
						annotations: { audience: ['assistant'] }
					}
				)
			],
			structured_content
		});
	}
}

/**
 * Lists tasks
 * @category Tools/Tasks
 * @class
 */
class ListTasks extends Tool {
	static NAME = 'jo/list-tasks';
	static DESCRIPTION = 'Lists tasks on Jo\'s task manager. Can filter tasks. No arguments returns all non-deleted tasks';

	static SCHEMA = {
		type: 'object',
		required: [],
		properties: {
			filters: {
				type: 'object',
				properties: {
					task_ids: { type: 'array', items: { type: 'string' } },
					include_deleted: { type: 'boolean' },
					include_if_has_parent: { type: 'boolean' },
					due_date_before: { type: 'string', format: 'UTCISODate' },
					due_date_after: { type: 'string', format: 'UTCISODate' },
					deadline_before: { type: 'string', format: 'UTCISODate' },
					deadline_after: { type: 'string', format: 'UTCISODate' },
					status_in: { type: 'array', items: MINIMAL_TASK_SCHEMA['status'] },
					tags_in: { type: 'array', items: { type: 'string' } }
				}
			}
		}
	};

	/**
	 * @param {Logger} logger
	 */
	constructor(logger) {
		super();
		this.logger = logger;
	}

	run(params) {
		const { filters } = params;
		const tasks = Task.filter(filters);

		const structured_content = { tasks };

		return this.reply({
			content: [
				MCPMessageContent.text(
					JSON.stringify(structured_content),
					{
						annotations: { audience: ['assistant'] }
					}
				)
			],
			structured_content
		});
	}
}

module.exports = {
	AddTasks,
	UpdateTasks,
	ListTasks,
	Task,
	init_tasks
};
