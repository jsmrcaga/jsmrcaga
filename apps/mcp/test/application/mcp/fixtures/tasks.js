const { Task } = require('../../../../src/mcp/tools/task-list');

/**
 * Creates a Task object with defaults
 * @returns Task
 */
const create_task = (partial_task) => {
	const task = new Task({
		status: 'in-progress',
		name: 'task 1',
		description: 'a description',
		tags: ['project:project-1', 'tag1'],
		due_date: '2026-01-01T00:00:00.000Z',
		deadline: '2026-01-07T00:00:00.000Z',
		links: ['https://google.com'],
		data: {},
		...partial_task
	});

	return task;
};

module.exports = {
	create_task
};
