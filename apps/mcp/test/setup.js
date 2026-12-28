const { init_tasks, Task } = require('../src/mcp/tools/tasks');

before(() => {
	const db = init_tasks(':memory:');
	Task.init(db);
});

beforeEach(() => {
	Task.truncate();
});
