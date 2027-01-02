const Crypto = require('node:crypto');
const assert = require('node:assert');
const { describe, it, before, after, afterEach } = require('node:test');

const { Transmission } = require('../../lib/transmission');

const { TransmissionRPCMock } = require('../fixtures/transmission-rpc.mock');

describe('Transmission Client', () => {
	let mock_rpc;

	before(() => {
		mock_rpc = new TransmissionRPCMock();
		return mock_rpc.start();
	});

	afterEach(() => {
		return mock_rpc.cleanup();
	});

	after(() => {
		return mock_rpc.close();
	});

	describe('Sessions', () => {
		it('should get a session token from the rpc server', () => {
			mock_rpc.expect('test_method').reply({});
			const transmission = new Transmission();

			return transmission.rpc_request('test_method').then(() => {
				assert.ok(transmission.session_id);
				assert.ok(mock_rpc.sessions.has(transmission.session_id));
			});
		});
	});

	describe('Torrents', () => {
		it('should get a list of torrents with limited fields', () => {
			// setup
			mock_rpc.expect('torrent_get', {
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
			}).reply({
				torrents: [{
					id: 'torrent-1',
					name: 'Torrent 1',
					is_finished: false,
					eta: 123,
					percent_complete: 0.45,
					peers_sending_to_us: 2,
					status: 0,
				}, {
					id: 'torrent-2',
					name: 'Torrent 2',
					is_finished: true,
					eta: 0,
					percent_complete: 1,
					peers_sending_to_us: 0,
					status: 5,
				}]
			});

			const transmission = new Transmission();

			return transmission.get_all().then(response => {
				assert.deepStrictEqual([{
					id: 'torrent-1',
					name: 'Torrent 1',
					is_finished: false,
					eta: 123,
					percent_complete: 0.45,
					peers_sending_to_us: 2,
					status: 0,
					api_status: 'STOPPED'
				}, {
					id: 'torrent-2',
					name: 'Torrent 2',
					is_finished: true,
					eta: 0,
					percent_complete: 1,
					peers_sending_to_us: 0,
					status: 5,
					api_status: 'QUEUED_TO_SEED'
				}], response);
			});
		});

		it('should get a single torrent with a lot of fields', () => {
			const torrent_id = 1234;
			// setup
			mock_rpc.expect('torrent_get', {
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
			}).reply({
				torrents: [{
					id: torrent_id,
					date_created: '2025-06-06T00:00:00.000Z',
					done_date: null,
					download_dir: './plep',
					error: '',
					eta: 234,
					file_count: 12,
					is_finished: false,
					magnet_link: 'magnet://plep',
					name: 'my-super torrent 123.mp4',
					peers_sending_to_us: 2,
					percent_complete: 0.67,
					percent_done: 0.88,
					rate_download: 123123,
					seconds_downloading: 666,
					size_when_done: 999999,
					start_date: '2025-06-06T12:00:00.000Z',
					status: 5,
					total_size: 999999,
					downloaded_ever: 880000
				}]
			});

			const transmission = new Transmission();

			return transmission.get_torrent(torrent_id).then(response => {
				assert.deepStrictEqual({
					id: torrent_id,
					date_created: '2025-06-06T00:00:00.000Z',
					done_date: null,
					download_dir: './plep',
					error: '',
					eta: 234,
					file_count: 12,
					is_finished: false,
					magnet_link: 'magnet://plep',
					name: 'my-super torrent 123.mp4',
					peers_sending_to_us: 2,
					percent_complete: 0.67,
					percent_done: 0.88,
					rate_download: 123123,
					seconds_downloading: 666,
					size_when_done: 999999,
					start_date: '2025-06-06T12:00:00.000Z',
					status: 5,
					api_status: 'QUEUED_TO_SEED',
					total_size: 999999,
					downloaded_ever: 880000
				}, response);
			});
		});

		it('should insert a new torrent to the queue', () => {
			const magnet_link = 'magnet:?xt=urn:btih:d984f67af9917b214cd8b6048ab5624c7df6a07a';

			mock_rpc.expect('torrent_add', {
				download_dir: './my-downloads',
				filename: magnet_link
			}).reply({
				torrent_added: {
					hash_string: "47b4dca3903f8be6c71ea436b0e463554831d41c",
					id: 1,
					name: "47b4dca3903f8be6c71ea436b0e463554831d41c"
				}
			});

			const transmission = new Transmission();

			return transmission.add_torrent({
				download_dir: './my-downloads',
				magnet_link
			}).then(response => {
				assert.deepStrictEqual({
					torrent_added: {
						hash_string: "47b4dca3903f8be6c71ea436b0e463554831d41c",
						id: 1,
						name: "47b4dca3903f8be6c71ea436b0e463554831d41c"
					}
				}, response);
			});
		});

		it('should delete a torrent from the server', () => {
			const torrent_id = Crypto.randomBytes(4).toString('hex');

			const expectation = mock_rpc.expect('torrent_remove', {
				ids: [torrent_id],
				delete_local_data: true
			});
			expectation.reply({
				torrent_deleted: {
					id: torrent_id,
				}
			});

			const transmission = new Transmission();

			return transmission.delete_torrent(torrent_id).then(response => {
				assert.deepStrictEqual({
					torrent_deleted: {
						id: torrent_id,
					}
				}, response);
			});
		})
	});
});
