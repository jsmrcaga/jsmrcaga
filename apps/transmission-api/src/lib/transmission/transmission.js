const X_TRANSMISSION_SESSION_ID = 'X-Transmission-Session-Id';

/**
 * @class
 */
class RequestError extends Error {
	constructor(message, { status, headers, body, ...options }) {
		super(message, options);
		this.status = status;
		this.headers = headers;
		this.body = body;
	}
}

/**
 * @class
 */
class TransmissionRPCError extends Error {
	constructor(message, { code, data, ...options}) {
		super(message, options);
		this.code = code;
		this.data = data;
	}
}

const TRANSMISSION_STATUSES = {
	0: 'STOPPED',
	1: 'QUEUED_TO_VERIFY',
	2: 'VERIFYING_LOCAL',
	3: 'QUEUED_TO_DOWNLOAD',
	4: 'DOWNLOADING',
	5: 'QUEUED_TO_SEED',
	6: 'SEEDING'
};

/**
 * Tiny 0-dep transmission client
 * @class
 */
class Transmission {
	/**
	 * @param {string} rpc_url - The URL of the transmission RPC
	 */
	constructor({
		rpc_url='http://localhost:9091/transmission/rpc',
		session_id=null
	}={}) {
		this.rpc_url = rpc_url;

		// Start with a null session_id. Transmission will fail
		// the first request and send a new one
		this.session_id = session_id;
	}

	/**
	 * Performs a transmission HTTP JSONRPC request
	 * @returns {Promise<Object>}
	 */
	rpc_request(method, params, rpc_request_id=null, retries=0) {
		const request_id =
			rpc_request_id ??
			Math.floor(Math.random() * 0x10000000000).toString(16).slice(0,6);

		if(retries > 2) {
			const error = new Error('Retried too many times');
			error.method = method;
			error.params = params;
			error.retries = retries;
			throw error;
		}

		const headers = {
			[X_TRANSMISSION_SESSION_ID]: this.session_id,
			'Content-Type': 'application/json'
		};

		return fetch(this.rpc_url, {
			method: 'POST',
			body: JSON.stringify({
				jsonrpc: '2.0',
				id: request_id,
				method,
				params
			}),
			headers
		}).then(res => {
			if(!res.ok) {
				const headers = new Headers(res.headers);

				if(res.status === 409) {
					// store session id and retry request
					this.session_id = headers.get(X_TRANSMISSION_SESSION_ID);
					return this.rpc_request(method, params, request_id, retries + 1);
				}

				return res.text().then(text => {
					throw new RequestError('Bad Transmission request', {
						status: res.status,
						headers: headers,
						body: text,
					});
				});
			}

			return res.json();
		}).then(json => {
			const { error } = json;
			if(error?.code) {
				throw new TransmissionRPCError(error.message, {
					code: error.code,
					data: error.data
				});
			}

			return json;
		});
	}

	/**
	 * Adds a torrent to Transmission
	 */
	add_torrent({ download_dir, magnet_link }) {
		return this.rpc_request('torrent_add', {
			download_dir,
			filename: magnet_link, // URL
		}).then(({ result }) => {
			return result;
		});
	}

	/**
	 * Gets a specific torrent from transmission, with extra data
	 * @param {string|number} torrent_id
	 */
	get_torrent(torrent_id) {
		return this.rpc_request('torrent_get', {
			ids: [torrent_id],
			fields: [
				'id',
				'date_created',
				'done_date',
				'download_dir',
				'error',
				'eta',
				'file_count',
				'is_finished',
				'magnet_link',
				'name',
				'peers_sending_to_us',
				'percent_complete',
				'percent_done',
				'rate_download',
				'seconds_downloading',
				'size_when_done',
				'start_date',
				'status',
				'total_size',
				'downloaded_ever'
			],
			format: 'objects'
		}).then(({ result: { torrents } }) => {
			const [torrent=null] = torrents;

			return this.#format_torrent(torrent);
		});
	}

	/**
	 * Gets all torrents from transmission, with minimal data
	 */
	get_all() {
		return this.rpc_request('torrent_get', {
			fields: [
				'id',
				'name',
				'is_finished',
				'eta',
				'percent_complete',
				'peers_sending_to_us',
				'status'
			],
			format: 'objects'
		}).then(({ result: { torrents } }) => {
			return this.#format_torrents(torrents);
		});
	}

	/**
	 * Deletes a torrent from transmission
	 */
	delete_torrent(id) {
		return this.rpc_request('torrent_remove', {
			ids: [id],
			delete_local_data: true
		}).then(({ result }) => {
			return result;
		});
	}

	#format_torrent(torrent) {
		if(!torrent) {
			return null;
		}

		return {
			...torrent,
			api_status: TRANSMISSION_STATUSES[torrent.status] ?? 'UNKNOWN'
		};
	}

	#format_torrents(torrents) {
		return torrents.map(torrent => {
			return this.#format_torrent(torrent);
		});
	}
}

module.exports = {
	Transmission
};
