const { expect } = require('chai');
const { init_tasks, Task } = require('../../../../src/mcp/tools/task-list');
const { create_task } = require('../fixtures/tasks');

describe('Tasks - Model', () => {
	it('should create a simple task', () => {
		const task = new Task({
			status: 'in-progress',
			name: 'task 1',
			description: 'a description',
			tags: ['project:project-1', 'tag1'],
			due_date: '2026-01-01T00:00:00.000Z',
			deadline: '2026-01-07T00:00:00.000Z',
			links: ['https://google.com'],
			data: {}
		});

		Task.insert(task);

		// node:sqlite is synchronous
		const tasks = Task.all();

		expect(tasks).to.have.length(1);
		expect(tasks[0].name).to.be.eql('task 1');
	});

	it('should not allow a task with an invalid status', () => {
		const task1 = create_task({
			id: 'task-1',
			status: 'chicken'
		});

		expect(() => Task.insert(task1)).to.throw(Error);
	});

	it('should return 0 tasks', () => {
		const tasks = Task.all();
		expect(tasks).to.have.length(0);
	});

	describe('Filtering', () => {
		it('should filter tasks with due date before', () => {
			const task1 = create_task({
				id: 'task-1',
				due_date: '2026-12-12T00:00:00.000Z',
			});

			const task2 = create_task({
				id: 'task-2',
				due_date: '2027-01-01T00:00:00.000Z',
			});

			Task.insert([task1, task2]);

			expect(Task.filter()).to.have.length(2);
			const tasks = Task.filter({
				due_date_before: '2026-12-31T00:00:00.000Z'
			});

			expect(tasks).to.have.length(1);
			expect(tasks[0].id).to.be.eql('task-1');

			const tasks_2027 = Task.filter({
				due_date_before: '2027-01-01T00:00:00.000Z'
			});

			// This works because .filter() orders by due_date ASC
			expect(tasks_2027).to.have.length(2);
			expect(tasks_2027[0].id).to.be.eql('task-1');
			expect(tasks_2027[1].id).to.be.eql('task-2');
		});

		it('should filter tasks with due date after', () => {
			const task1 = create_task({
				id: 'task-1',
				due_date: '2026-12-12T00:00:00.000Z',
			});

			const task2 = create_task({
				id: 'task-2',
				due_date: '2027-01-01T00:00:00.000Z',
			});

			Task.insert([task1, task2]);

			expect(Task.filter()).to.have.length(2);
			const tasks = Task.filter({
				due_date_after: '2026-12-12T00:00:00.000Z'
			});

			expect(tasks).to.have.length(2);
			expect(tasks[0].id).to.be.eql('task-1');
			expect(tasks[1].id).to.be.eql('task-2');

			const tasks_2027 = Task.filter({
				due_date_after: '2026-12-12T00:00:00.001Z'
			});

			expect(tasks_2027).to.have.length(1);
			expect(tasks_2027[0].id).to.be.eql('task-2');
		});

		it('should filter tasks with due date between', () => {
			const task1 = create_task({
				id: 'task-1',
				due_date: '2026-12-12T00:00:00.000Z',
			});

			Task.insert([task1]);

			const tasks = Task.filter({
				due_date_after: '2026-12-01T00:00:00.000Z',
				due_date_before: '2027-01-01T00:00:00.000Z',
			});

			expect(tasks).to.have.length(1);
			expect(tasks[0].id).to.be.eql('task-1');
		});

		it('should filter tasks with deadline before', () => {
			const task1 = create_task({
				id: 'task-1',
				deadline: '2026-12-12T00:00:00.000Z',
			});

			const task2 = create_task({
				id: 'task-2',
				deadline: '2027-01-01T00:00:00.000Z',
			});

			Task.insert([task1, task2]);

			expect(Task.filter()).to.have.length(2);
			const tasks = Task.filter({
				deadline_before: '2026-12-12T00:00:00.000Z'
			});

			expect(tasks).to.have.length(1);
			expect(tasks[0].id).to.be.eql('task-1');

			const tasks_2027 = Task.filter({
				deadline_before: '2028-12-12T00:00:00.001Z'
			});

			expect(tasks_2027).to.have.length(2);
			expect(tasks_2027[0].id).to.be.eql('task-1');
			expect(tasks_2027[1].id).to.be.eql('task-2');
		});

		it('should filter tasks with deadline after', () => {
			const task1 = create_task({
				id: 'task-1',
				deadline: '2026-12-12T00:00:00.000Z',
			});

			const task2 = create_task({
				id: 'task-2',
				deadline: '2027-01-01T00:00:00.000Z',
			});

			Task.insert([task1, task2]);

			expect(Task.filter()).to.have.length(2);
			const tasks = Task.filter({
				deadline_after: '2026-12-12T00:00:00.000Z'
			});

			expect(tasks).to.have.length(2);
			expect(tasks[0].id).to.be.eql('task-1');
			expect(tasks[1].id).to.be.eql('task-2');

			const tasks_2027 = Task.filter({
				deadline_after: '2026-12-12T00:00:00.001Z'
			});

			expect(tasks_2027).to.have.length(1);
			expect(tasks_2027[0].id).to.be.eql('task-2');
		});

		it('should filter tasks and include deleted', () => {
			const task1 = create_task({
				id: 'task-1',
				deleted_at: '2025-12-12T00:00:00.000Z'
			});

			const task2 = create_task({
				id: 'task-2',
			});

			Task.insert([task1, task2]);

			const tasks_base = Task.filter();
			expect(tasks_base).to.have.length(1);

			const tasks = Task.filter({
				include_deleted: true
			});

			expect(tasks).to.have.length(2);
			expect(tasks[0].id).to.be.eql('task-1');
			expect(tasks[1].id).to.be.eql('task-2');
		});

		it('should filter tasks with given statuses', () => {
			const status_tasks = ['backlogged', 'to-do', 'in-progress', 'done', 'done'].map((status, i) => {
				return create_task({
					id: `task-${i}`,
					status
				});
			});
			
			Task.insert(status_tasks);

			const todo_tasks = Task.filter({
				status_in: ['to-do']
			});

			expect(todo_tasks).to.have.length(1);
			expect(todo_tasks[0].id).to.be.eql('task-1');

			const backlog_tasks = Task.filter({
				status_in: ['backlogged']
			});

			expect(backlog_tasks).to.have.length(1);
			expect(backlog_tasks[0].id).to.be.eql('task-0');

			const doing_tasks = Task.filter({
				status_in: ['in-progress']
			});

			expect(doing_tasks).to.have.length(1);
			expect(doing_tasks[0].id).to.be.eql('task-2');

			const done_tasks = Task.filter({
				status_in: ['done']
			});

			expect(done_tasks).to.have.length(2);
			expect(done_tasks[0].id).to.be.eql('task-3');
			expect(done_tasks[1].id).to.be.eql('task-4');
		});

		it('should filter tasks by ids', () => {
			const id_tasks = Array(5).fill(0).map((_, i) => {
				return create_task({
					id: `task-${i}`,
				});
			});

			Task.insert(id_tasks);

			const tasks = Task.filter({ task_ids: ['task-0', 'task-2'] });

			expect(tasks).to.have.length(2);
			expect(tasks[0].id).to.be.eql('task-0');
			expect(tasks[1].id).to.be.eql('task-2');
		});

		it('should filter tasks with multiple filters', () => {
			const task1 = create_task({
				id: 'task-1',
				status: 'to-do',
				deleted_at: '2025-12-12T00:00:00.000Z'
			});

			const task2 = create_task({
				id: 'task-2',
				status: 'done'
			});

			const task3 = create_task({
				id: 'task-3',
				status: 'to-do',
				deadline: '2026-12-31T00:00:00.000Z'
			});

			const task4 = create_task({
				id: 'task-4',
				status: 'to-do',
				deadline: '2027-01-01T00:00:00.000Z'
			});

			Task.insert([task1, task2, task3, task4]);

			// deleted_at is auto-filtered
			const tasks = Task.filter({
				task_ids: ['task-1', 'task-2', 'task-3'],
				status_in: ['to-do'],
				deadline_after: '2025-01-01T00:00:00.000Z'
			});

			expect(tasks).to.have.length(1);
			expect(tasks[0].id).to.be.eql('task-3');
		});

		it('should filter tasks by tags', () => {
			const task1 = create_task({
				id: `task-1`,
				tags: ['tag-1', 'tag-2']
			});

			const task2 = create_task({
				id: `task-2`,
				tags: ['tag-1', 'tag-3']
			});

			Task.insert([task1, task2]);

			const tasks_tag_1 = Task.filter({ tags_in: ['tag-1'] });

			expect(tasks_tag_1).to.have.length(2);
			expect(tasks_tag_1[0].id).to.be.eql('task-1');
			expect(tasks_tag_1[1].id).to.be.eql('task-2');

			const tasks_tag_2 = Task.filter({ tags_in: ['tag-2'] });

			expect(tasks_tag_2).to.have.length(1);
			expect(tasks_tag_2[0].id).to.be.eql('task-1');
		});
	});
});
