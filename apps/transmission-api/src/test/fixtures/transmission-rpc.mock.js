const Crypto = require('node:crypto');
const assert = require('node:assert');

const fastify = require('fastify');

class TransmissionRPCMockError extends Error {
	constructor(message, { method, params, ...options}) {
		super(message, options);
		this.method = method;
		this.params = params;
	}
}

class TransmissionRPCPendingRequestsError extends Error {
	constructor(message, { requests, params, ...options}) {
		super(message, options);
		this.requests = requests;
	}
}

/**
 * @example
 * mockServer.expect('torrent_get', { fields: ['id'] })
 * 	.matches((expectation, body) => return body.fields.includes('id'))
 * 	.reply({ok: true}, 200, { 'Header-One': "OK" })
 */
class TransmissionRPCMockExpectation {
	constructor(method, params) {
		this.id = Crypto.randomBytes(4).toString('hex');
		this.method = method;
		this.params = params;

		this.reply_data = null;
	}

	/**
	 * Check if a request matches the expectation
	 * @param {function(TransmissionRPCMockExpectation):boolean, Object} - Function to check the match of the request
	 */
	matches({ method, params }) {
		if(this.method !== method) {
			return false;
		}

		if(params) {
			// Compare params
			try {
				assert.deepStrictEqual(params, this.params);
			} catch {
				return false;
			}
		}

		return true;
	}

	/**
	 * Setup the reply
	 */
	reply(body, status, headers) {
		this.reply_data = {
			body,
			status,
			headers
		};
	}

	get_reply(id) {
		return {
			id,
			jsonrpc: '2.0',
			result: this.reply_data?.body ?? null
		};
	}
}

class TransmissionRPCMock {
	constructor({ port=9091, url='/transmission/rpc' }={}) {
		this.port = port;
		this.url = url;
		this.sessions = new Set();

		this.server = fastify();

		// [method]: { [exp_id]: Exp, [exp2_id]: Exp }
		this.expectation_method_tree = {};

		this.setup();
	}

	setup() {
		this.server.setErrorHandler((error) => {
			console.error(error);
			throw error;
		});

		this.server.post(this.url, (req, reply) => {
			const { jsonrpc, id, method, params } = req.body;
			const headers = new Headers(req.headers);

			if(!id) {
				return this.rpc_error({
					message: 'missing jsonrpc field: ID'
				});
			}

			if(jsonrpc !== '2.0') {
				return this.rpc_error({
					message: 'missing jsonrpc field: jsonrpc'
				});
			}

			const session_id = headers.get('X-Transmission-Session-Id');
			if(!this.sessions.has(session_id)) {
				// create session and return error
				const session = Crypto.randomUUID();
				this.sessions.add(session);
				return reply.status(409).headers({
					'X-Transmission-Session-Id': session
				}).send();
			}

			// Check expectations and throw if none found
			// Consumes the assertion on success
			const expectations = this.expectation_method_tree[method];

			if(!expectations) {
				throw new TransmissionRPCMockError('No expectations pending for method', {
					method,
				});
			}

			const matching = Object.values(expectations).find(expectation => expectation.matches({ method, params }));
			if(!matching) {
				throw new TransmissionRPCMockError(`No expectations matching method and params`, {
					method,
					params
				});
			}

			const rpc_reply = matching.get_reply(id);

			// Cleanup tree
			delete this.expectation_method_tree[method][matching.id];
			if(!Object.keys(this.expectation_method_tree[method]).length) {
				delete this.expectation_method_tree[method];
			}

			return rpc_reply;
		});
	}

	rpc_error(id, error={}) {
		return {
			id,
			jsonrpc: '2.0',
			error
		};
	}

	/**
	 * Checks if anything has been left dangling in the tests
	 */
	cleanup() {
		if(Object.keys(this.expectation_method_tree).length) {
			throw new TransmissionRPCPendingRequestsError('Unhandled mock RPC requests', {
				requests: Object.values(this.expectation_method_tree)
			});
		}
	}

	expect(method, params) {
		const expectation = new TransmissionRPCMockExpectation(method, params);

		this.expectation_method_tree[method] = this.expectation_method_tree[method] || {};
		this.expectation_method_tree[method][expectation.id] = expectation;

		return expectation;
	}

	start() {
		return this.server.listen({
			port: this.port
		});
	}

	close() {
		return this.server.close()
	}
}

module.exports = {
	TransmissionRPCMock
};
