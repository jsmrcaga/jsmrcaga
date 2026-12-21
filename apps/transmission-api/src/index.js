const { Transmission } = require('./lib/transmission');
const { create_server } = require('./server');

const transmission = new Transmission();

const server = create_server(transmission);

return server.listen({
	port: process.env.TRANSMISSION_API_PORT || 3000,
	host: process.env.TRANSMISSION_API_HOST || '0.0.0.0'
});
