/**
 * Represents a queryable item on MCP servers.
 * Realistically, Tools and Resources
 * 
 * Add more methods here to reply with text etc
 * 
 * @category MCP/Application
 * @class Query
 */
class Query {
	/**
	 * @param {boolean} is_error - If the reply is an error
	 * @returns {MCPToolCallResult}
	 */
	reply({ content, structured_content, is_error=false }) {
		return {
			resultType: 'complete',
			isError: is_error,
			content,
			structuredContent: structured_content
		};
	}

	/**
	 * @param {Record<string, InputRequest>} input_requests
	 * @param {string} state - The request state, will be sent back by the client
	 */
	ask_input(input_requests, state) {
		return {
			resultType: 'input_required',
			inputRequests: input_requests,
			requestState: state,
			// Raycast requires a content block for all tool requests
			// So adding it here in case any other clients that don't
			// support elicitation end up in the same scenario
			content: []
		}
	}
}

module.exports = { Query };
