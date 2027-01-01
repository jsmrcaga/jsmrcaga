const { expect } = require('chai');
const { create_test_mcp_server, format_client_json_rpc_message } = require('../fixtures/mcp.server');
const { Task } = require('../../../../src/mcp/tools/task-list');
const { create_task } = require('../fixtures/tasks');

describe('MCP - Tasks - Tools', () => {
	let mcp;

	before(() => {
		mcp = create_test_mcp_server();
	});

	describe('Add tasks', () => {
		it('should allow 0 tasks but warn the agent', () => {
			const add_task_message = format_client_json_rpc_message({
				method: 'tools/call',
				params: {
					name: 'jo/add-tasks',
					arguments: {
						tasks: []
					}
				}
			});

			return mcp.handle(add_task_message).then(response => {
				expect(response.result.content[0]).to.be.eql({
					annotations: {
						audience: ['assistant']
					},
					text: 'No tasks sent to insert. Nothing added',
					type: 'text'
				});
			});
		});

		it('should create a simple task', () => {
			const add_task_message = format_client_json_rpc_message({
				method: 'tools/call',
				params: {
					name: 'jo/add-tasks',
					arguments: {
						tasks: [{
							id: '1234',
							name: 'Todo One',
							status: 'to-do',
							deadline: '2027-01-01T00:00:00.000Z',
							links: ['https://l.jocolina.com/yt'],
							tags: ['type:project', 'tenancy:personal']
						}]
					}
				}
			});

			return mcp.handle(add_task_message).then(response => {
				expect(response.result.content[0].type).to.eql('text');
				expect(response.result.content[0].annotations).to.eql({
					audience: ['assistant']
				});
				expect(JSON.parse(response.result.content[0].text)).to.eql(response.result.structuredContent);

				const tasks = Task.all();
				expect(tasks).to.have.length(1);
				expect(tasks[0].id).not.to.eql('1234');
				expect(tasks[0]).to.deep.include({
					name: 'Todo One',
					status: 'to-do',
					tags: ['type:project', 'tenancy:personal'],
					deleted_at: null,
					deadline: new Date('2027-01-01T00:00:00.000Z')
				});
			});
		});
	});

	describe('Update tasks', () => {
		it('should mark task as done', () => {
			const task1 = create_task({
				id: 'task-1',
				status: 'to-do'
			});

			Task.insert(task1);

			const update_task_message = format_client_json_rpc_message({
				method: 'tools/call',
				params: {
					name: 'jo/update-tasks',
					arguments: {
						tasks: [{
							id: 'task-1',
							status: 'done'
						}]
					}
				}
			});

			return mcp.handle(update_task_message).then(response => {
				expect(response.result.structuredContent.nb_updated_tasks).to.eql(1);
				expect(response.result.structuredContent.failed_to_update).to.eql([]);
				expect(response.result.content[0].type).to.eql('text');
				expect(response.result.content[0].annotations).to.eql({
					audience: ['assistant']
				});
				expect(JSON.parse(response.result.content[0].text)).to.eql(response.result.structuredContent);

				const tasks = Task.all();
				// makes sure we did not create anything
				expect(tasks).to.have.length(1);
				expect(tasks[0].id).to.eql('task-1');
				expect(tasks[0].status).to.eql('done');
				// side-effect from DB trigger
				expect(tasks[0].completed_at).not.to.be.null;
			});
		});

		it('should replace links to a task and mark parent', () => {
			const task1 = create_task({
				id: 'task-1',
				status: 'to-do',
				links: ['https://youtube.com']
			});

			const task2 = create_task({
				id: 'task-2',
				status: 'to-do'
			});

			Task.insert([task1, task2]);

			const update_task_message = format_client_json_rpc_message({
				method: 'tools/call',
				params: {
					name: 'jo/update-tasks',
					arguments: {
						tasks: [{
							id: 'task-1',
							links: ['https://google.com', 'https://facebook.com'],
							parent_task_id: 'task-2'
						}]
					}
				}
			});

			return mcp.handle(update_task_message).then(response => {
				expect(response.result.structuredContent.nb_updated_tasks).to.eql(1);
				expect(response.result.structuredContent.failed_to_update).to.eql([]);
				expect(response.result.content[0].type).to.eql('text');
				expect(response.result.content[0].annotations).to.eql({
					audience: ['assistant']
				});
				expect(JSON.parse(response.result.content[0].text)).to.eql(response.result.structuredContent);

				const tasks = Task.all();
				// makes sure we did not create anything
				expect(tasks).to.have.length(2);

				const task1 = Task.get('task-1');
				expect(task1.id).to.eql('task-1');
				expect(task1.status).to.eql('to-do');
				expect(task1.links).to.eql(['https://google.com', 'https://facebook.com']);
				expect(task1.parent_task_id).to.eql('task-2');
			});
		});
	});

	describe('List tasks', () => {
		it('should get all tasks except deleted and children', () => {
			const task1 = create_task({
				id: 'task-1',
				status: 'to-do',
				links: ['https://youtube.com']
			});

			const task2 = create_task({
				id: 'task-2',
				status: 'to-do'
			});

			const task3 = create_task({
				id: 'task-3',
				deleted_at: '2026-12-12T00:00:00.000Z'
			});

			const task4 = create_task({
				id: 'task-4',
				parent_task_id: 'task-1'

			});

			Task.insert([task1, task2, task3, task4]);

			const lits_tasks_message = format_client_json_rpc_message({
				method: 'tools/call',
				params: {
					name: 'jo/list-tasks',
					// no args = all tasks
					arguments: {}
				}
			});

			return mcp.handle(lits_tasks_message).then(response => {
				expect(response.result.structuredContent).to.have.property('tasks');
				expect(response.result.structuredContent.tasks).to.have.length(2);
				expect(response.result.content[0].type).to.eql('text');
				expect(response.result.content[0].annotations).to.eql({
					audience: ['assistant']
				});
				expect(JSON.parse(response.result.content[0].text)).to.eql(JSON.parse(JSON.stringify(response.result.structuredContent)));
				const task_ids = response.result.structuredContent.tasks.map(t => t.id).sort();
				expect(task_ids).to.eql(['task-1', 'task-2']);
			});
		});

		it('should get all tasks including deleted and children', () => {
			const task1 = create_task({
				id: 'task-1',
				status: 'to-do',
				links: ['https://youtube.com']
			});

			const task2 = create_task({
				id: 'task-2',
				status: 'to-do'
			});

			const task3 = create_task({
				id: 'task-3',
				deleted_at: '2026-12-12T00:00:00.000Z'
			});

			const task4 = create_task({
				id: 'task-4',
				parent_task_id: 'task-1'

			});

			Task.insert([task1, task2, task3, task4]);

			const lits_tasks_message = format_client_json_rpc_message({
				method: 'tools/call',
				params: {
					name: 'jo/list-tasks',
					// no args = all tasks
					arguments: {
						filters: {
							include_deleted: true,
							include_if_has_parent: true
						}
					}
				}
			});

			return mcp.handle(lits_tasks_message).then(response => {
				expect(response.result.structuredContent).to.have.property('tasks');
				expect(response.result.structuredContent.tasks).to.have.length(4);
				expect(response.result.content[0].type).to.eql('text');
				expect(response.result.content[0].annotations).to.eql({
					audience: ['assistant']
				});
				expect(JSON.parse(response.result.content[0].text)).to.eql(JSON.parse(JSON.stringify(response.result.structuredContent)));
				const task_ids = response.result.structuredContent.tasks.map(t => t.id).sort();
				expect(task_ids).to.eql(['task-1', 'task-2', 'task-3', 'task-4']);
			});
		});

		it('should find tasks by id', () => {
			const task1 = create_task({
				id: 'task-1',
				status: 'to-do',
				links: ['https://youtube.com']
			});

			const task2 = create_task({
				id: 'task-2',
				status: 'to-do'
			});

			Task.insert([task1, task2]);

			const lits_tasks_message = format_client_json_rpc_message({
				method: 'tools/call',
				params: {
					name: 'jo/list-tasks',
					arguments: {
						filters: {
							task_ids: ['task-1']
						}
					}
				}
			});

			return mcp.handle(lits_tasks_message).then(response => {
				expect(response.result.structuredContent).to.have.property('tasks');
				expect(response.result.structuredContent.tasks).to.have.length(1);
				expect(response.result.content[0].type).to.eql('text');
				expect(response.result.content[0].annotations).to.eql({
					audience: ['assistant']
				});
				expect(JSON.parse(response.result.content[0].text)).to.eql(JSON.parse(JSON.stringify(response.result.structuredContent)));
				const task_ids = response.result.structuredContent.tasks.map(t => t.id).sort();
				expect(task_ids).to.eql(['task-1']);
			});
		});
	});
});
